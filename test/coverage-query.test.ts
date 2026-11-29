import { describe, expect, it } from "vitest";
import {
  UDC_LIMITS,
  UdcError,
  associateGeographicMembers,
  canonicalMember,
  canonicalizeCube,
  canonicalizeGeographicDataset,
  codedRef,
  createCodedCoverageSource,
  createCube,
  createInMemoryProvider,
  describeCodedCoverageSource,
  describeQuerySource,
  executeCoverageQuery,
  executeQuery,
  planCoverageQuery,
  planQuery,
  resolveConcordance,
  resolveCoverageMembers,
  validateCoverageQuery,
  type CodeMapping,
  type CodedCoverageSchema,
  type CodedCoverageSource,
  type CoverageQueryResult,
  type CoverageQuerySpec,
  type GeographicDatasetSchema,
  type QuerySpec,
  type SemanticSchema,
} from "../src/index";

const country = { id: "country", name: "Country" };
const year = { id: "year", name: "Year" };
const alpha3 = { id: "alpha3", revision: "v1" };
const numeric = { id: "numeric", revision: "v1" };
const yearCodes = { id: "year", revision: "v1" };

// ISO 3166-1 alpha-3 code, numeric code and a stable canonical identifier.
const g7 = [
  ["CAN", "124", "canada"],
  ["FRA", "250", "france"],
  ["DEU", "276", "germany"],
  ["ITA", "380", "italy"],
  ["JPN", "392", "japan"],
  ["GBR", "826", "united-kingdom"],
  ["USA", "840", "united-states"],
];
const others = [
  ["AUS", "036", "australia"],
  ["NZL", "554", "new-zealand"],
];
const exact = (codelist: string, code: string, id: string): CodeMapping => ({
  source: codedRef("country", codelist, "v1", code),
  canonical: canonicalMember("country", id),
  relationship: "exact",
  verified: true,
  revision: "mapping-v1",
  provenance: "synthetic fixture",
});
const concordance = resolveConcordance(
  [...g7, ...others].flatMap(([a3, num, id]) => [
    exact("alpha3", a3, id),
    exact("numeric", num, id),
  ]),
  { revision: "concordance-v1" },
);

const snapshot = { datasetId: "g7-members", revision: "2026-11" };
const g7Schema: CodedCoverageSchema = {
  id: "g7-schema",
  revision: "v1",
  dimensions: [{ field: "iso3", dimension: country, codelist: alpha3 }],
};
// A one-column membership list; the extra column is ignored.
const g7Rows = g7.map(([iso3, , id]) => ({ iso3, name: id }));
const g7Query: CoverageQuerySpec = {
  version: 1,
  source: "g7-members",
  dimensions: ["country"],
};

const populationSchema: CodedCoverageSchema = {
  id: "population-schema",
  revision: "v1",
  dimensions: [
    { field: "country", dimension: country, codelist: alpha3 },
    { field: "year", dimension: year, codelist: yearCodes },
  ],
};
const populationRows = [
  { country: "USA", year: "2020", value: "331" },
  { country: "USA", year: "2021", value: "332" },
  { country: "CAN", year: "2020", value: "38" },
];

function g7Source(
  rows: readonly Record<string, string>[] = g7Rows,
  revision = "2026-11",
) {
  return createCodedCoverageSource(rows, g7Schema, {
    datasetId: "g7-members",
    revision,
  });
}
function run(spec: CoverageQuerySpec, sources: readonly CodedCoverageSource[]) {
  const plan = planCoverageQuery(spec, {
    sources: sources.map(describeCodedCoverageSource),
  });
  return { plan, result: executeCoverageQuery(plan, sources) };
}
const codes = (result: CoverageQueryResult) =>
  result.members.map((m) => m.coordinate.members.map((ref) => ref.code));
function fail(fn: () => unknown, expected: UdcError["code"]) {
  let thrown: unknown;
  try {
    fn();
  } catch (error) {
    thrown = error;
  }
  expect(thrown).toBeInstanceOf(UdcError);
  expect((thrown as UdcError).code).toBe(expected);
}

describe("coded dataset coverage queries", () => {
  it("accepts empty schema-mapped input", () => {
    const { result } = run(g7Query, [g7Source([])]);
    expect(result.members).toEqual([]);
    expect(result.totalMembers).toBe(0);
    expect(result.truncated).toBe(false);
  });

  it("retains incomplete coverage after canonical resolution", () => {
    const { result } = run({ ...g7Query, limit: 1 }, [g7Source()]);
    expect(
      resolveCoverageMembers(result, "country", concordance).complete,
    ).toBe(false);
  });
  it("lists the coded members of a dimension-only dataset", () => {
    const { result } = run(g7Query, [g7Source()]);
    expect(result.stage).toBe("coverage-query-result");
    expect(result.snapshot).toEqual(snapshot);
    expect(result.dimensions).toEqual([
      { dimension: country, codelist: alpha3 },
    ]);
    expect(codes(result).flat()).toEqual([
      "CAN",
      "DEU",
      "FRA",
      "GBR",
      "ITA",
      "JPN",
      "USA",
    ]);
    expect(
      result.members.every(
        (m) =>
          m.sourceCoordinateCount === 1 &&
          m.coordinate.members[0].codelistId === "alpha3",
      ),
    ).toBe(true);
    expect(result.totalMembers).toBe(7);
    expect(result.truncated).toBe(false);
    // Coverage is existence: no measures and no values are manufactured.
    expect("measures" in result).toBe(false);
    expect("values" in result.members[0]).toBe(false);
  });

  it("counts repeated source rows without repeating members", () => {
    const rows = [{ iso3: "CAN" }, { iso3: "CAN" }, { iso3: "USA" }];
    const { result } = run(g7Query, [g7Source(rows)]);
    expect(codes(result).flat()).toEqual(["CAN", "USA"]);
    expect(result.members.map((m) => m.sourceCoordinateCount)).toEqual([2, 1]);
  });

  it("projects multi-dimension datasets onto the retained dimensions", () => {
    const population = createCodedCoverageSource(
      populationRows,
      populationSchema,
      { datasetId: "population", revision: "v1" },
    );
    const byCountry = run(
      { version: 1, source: "population", dimensions: ["country"] },
      [population],
    ).result;
    expect(codes(byCountry).flat()).toEqual(["CAN", "USA"]);
    expect(byCountry.members.map((m) => m.sourceCoordinateCount)).toEqual([
      1, 2,
    ]);
    const both = run(
      { version: 1, source: "population", dimensions: ["country", "year"] },
      [population],
    ).result;
    expect(codes(both)).toEqual([
      ["CAN", "2020"],
      ["USA", "2020"],
      ["USA", "2021"],
    ]);
    expect(both.dimensions).toEqual([
      { dimension: country, codelist: alpha3 },
      { dimension: year, codelist: yearCodes },
    ]);
    const reordered = run(
      { version: 1, source: "population", dimensions: ["year", "country"] },
      [population],
    ).result;
    expect(reordered.members).toEqual(both.members);
  });

  it("applies the limit after ordering and reports truncation", () => {
    const source = g7Source();
    const three = run({ ...g7Query, limit: 3 }, [source]).result;
    expect(codes(three).flat()).toEqual(["CAN", "DEU", "FRA"]);
    expect(three.totalMembers).toBe(7);
    expect(three.truncated).toBe(true);
    const all = run({ ...g7Query, limit: 7 }, [source]).result;
    expect(all.members).toHaveLength(7);
    expect(all.truncated).toBe(false);
    const none = run({ ...g7Query, limit: 0 }, [source]).result;
    expect(none.members).toEqual([]);
    expect(none.truncated).toBe(true);
  });

  it("requires an explicit, uniquely resolved source and known dimensions", () => {
    const population = createCodedCoverageSource(
      populationRows,
      populationSchema,
      { datasetId: "population", revision: "v1" },
    );
    const sources = [g7Source(), population];
    // Both datasets have a country dimension; the named source decides.
    expect(codes(run(g7Query, sources).result).flat()).toHaveLength(7);
    fail(() => run({ ...g7Query, source: "unknown" }, sources), "UNRESOLVED");
    fail(
      () => run({ ...g7Query, dimensions: ["year"] }, sources),
      "INCOMPATIBLE",
    );
    fail(
      () =>
        planCoverageQuery(g7Query, {
          sources: [
            describeCodedCoverageSource(g7Source()),
            describeCodedCoverageSource(g7Source(g7Rows, "2026-12")),
          ],
        }),
      "CONFLICT",
    );
  });

  it("rejects invalid query specifications", () => {
    const base = { version: 1, source: "g7-members", dimensions: ["country"] };
    expect(() => validateCoverageQuery({ ...base, limit: 3 })).not.toThrow();
    fail(() => validateCoverageQuery(null), "INVALID");
    fail(() => validateCoverageQuery({ ...base, version: 2 }), "INVALID");
    fail(() => validateCoverageQuery({ ...base, extra: true }), "INVALID");
    fail(() => validateCoverageQuery({ ...base, source: "" }), "INVALID");
    fail(() => validateCoverageQuery({ ...base, dimensions: [] }), "INVALID");
    fail(
      () =>
        validateCoverageQuery({ ...base, dimensions: ["country", "country"] }),
      "DUPLICATE",
    );
    fail(() => validateCoverageQuery({ ...base, limit: -1 }), "INVALID");
    fail(() => validateCoverageQuery({ ...base, limit: 1.5 }), "INVALID");
    fail(
      () =>
        validateCoverageQuery({
          ...base,
          limit: UDC_LIMITS.outputObservations + 1,
        }),
      "LIMIT",
    );
  });

  it("rejects stale and tampered plans", () => {
    const source = g7Source();
    const { plan } = run(g7Query, [source]);
    fail(
      () => executeCoverageQuery(plan, [g7Source(g7Rows, "2026-12")]),
      "CONFLICT",
    );
    fail(
      () => executeCoverageQuery({ ...plan, steps: ["project"] }, [source]),
      "CONFLICT",
    );
    fail(() => executeCoverageQuery(plan, []), "UNRESOLVED");
  });

  it("requires every dimension to name a code list and every row a code", () => {
    const create =
      (rows: readonly Record<string, string>[], schema: CodedCoverageSchema) =>
      () =>
        createCodedCoverageSource(rows, schema, snapshot);
    const withoutCodeList = {
      ...g7Schema,
      dimensions: [{ field: "iso3", dimension: country }],
    } as unknown as CodedCoverageSchema;
    fail(create(g7Rows, withoutCodeList), "INVALID");
    fail(create([{ iso3: " ", name: "x" }], g7Schema), "INVALID");
    fail(
      create(g7Rows, {
        ...g7Schema,
        dimensions: [
          { field: "missing", dimension: country, codelist: alpha3 },
        ],
      }),
      "INVALID",
    );
    fail(create(g7Rows, { ...g7Schema, dimensions: [] }), "INVALID");
    fail(
      create(g7Rows, {
        ...g7Schema,
        dimensions: [g7Schema.dimensions[0], g7Schema.dimensions[0]],
      }),
      "DUPLICATE",
    );
    fail(
      create(Array(UDC_LIMITS.rows + 1).fill({ iso3: "CAN" }), g7Schema),
      "LIMIT",
    );
    fail(
      () =>
        createCodedCoverageSource(g7Rows, g7Schema, {
          datasetId: "g7",
        } as never),
      "INVALID",
    );
  });

  it("does not mutate its inputs", () => {
    const source = g7Source();
    const before = JSON.stringify(source);
    run(g7Query, [source]);
    expect(JSON.stringify(source)).toBe(before);
  });
});

describe("optional canonical resolution", () => {
  it("resolves coded members through a reviewed concordance", () => {
    const { result } = run(g7Query, [g7Source()]);
    const resolved = resolveCoverageMembers(result, "country", concordance);
    expect(resolved.members.map((m) => m.id)).toEqual([
      "canada",
      "france",
      "germany",
      "italy",
      "japan",
      "united-kingdom",
      "united-states",
    ]);
    expect(resolved.diagnostics).toEqual([]);
    expect(resolved.concordanceRevision).toBe("concordance-v1");
    fail(
      () => resolveCoverageMembers(result, "year", concordance),
      "INCOMPATIBLE",
    );
  });

  it("reports unmapped codes instead of inventing members", () => {
    const rows = [{ iso3: "CAN" }, { iso3: "ZZZ" }];
    const { result } = run(g7Query, [g7Source(rows)]);
    const resolved = resolveCoverageMembers(result, "country", concordance);
    expect(resolved.members.map((m) => m.id)).toEqual(["canada"]);
    expect(resolved.diagnostics).toMatchObject([
      { code: "ZZZ", kind: "unmapped" },
    ]);
  });

  it("feeds resolved members into a regular value query", async () => {
    const gdpSchema: SemanticSchema = {
      id: "gdp-schema",
      revision: "v1",
      dimensions: [{ field: "country", dimension: country, codelist: numeric }],
      measures: [
        {
          field: "gdp",
          measure: {
            id: "gdp-usd",
            name: "GDP",
            unit: "USD",
            aggregation: "sum",
          },
          scale: 1,
        },
      ],
    };
    const gdpRows = [
      ["124", "2000"],
      ["036", "1500"],
      ["840", "25000"],
      ["554", "250"],
    ].map(([code, value]) => ({ country: code, gdp: value }));
    const cube = canonicalizeCube(
      createCube(gdpRows, gdpSchema, { datasetId: "gdp", revision: "v1" }),
      concordance,
    );
    const { result } = run(g7Query, [g7Source()]);
    const resolved = resolveCoverageMembers(result, "country", concordance);
    const spec: QuerySpec = {
      version: 1,
      dimensions: ["country"],
      measures: ["gdp-usd"],
      filters: [
        {
          dimensionId: "country",
          memberIds: resolved.members.map((m) => m.id),
        },
      ],
    };
    const output = await executeQuery(
      planQuery(spec, { sources: [describeQuerySource(cube)] }),
      { provider: createInMemoryProvider([cube]) },
    );
    // Australia and New Zealand are not in the G7 coverage.
    expect(output.observations.map((o) => o.values["gdp-usd"]?.value)).toEqual([
      2000, 25000,
    ]);
  });
});

describe("G7 on a map", () => {
  const geographySchema: GeographicDatasetSchema = {
    id: "geography-schema",
    revision: "v1",
    format: "geojson",
    collections: [
      {
        collection: "features",
        dimension: country,
        codelist: numeric,
        identifier: { kind: "id" },
      },
    ],
  };
  // Small synthetic rectangles, not authoritative country boundaries.
  const feature = (id: string) => ({
    type: "Feature",
    id,
    geometry: {
      type: "Polygon",
      coordinates: [
        [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
          [0, 0],
        ],
      ],
    },
    properties: {},
  });
  const geography = canonicalizeGeographicDataset(
    {
      type: "FeatureCollection",
      features: [...g7, ...others].map(([, num]) => feature(num)),
    },
    geographySchema,
    { datasetId: "boundaries", revision: "2020" },
    concordance,
  );

  it("matches alpha-3 coverage to numeric-coded geometry and reports the rest", () => {
    const { result } = run(g7Query, [g7Source()]);
    const resolved = resolveCoverageMembers(result, "country", concordance);
    const association = associateGeographicMembers(
      resolved,
      geography,
      "features",
    );
    expect(association.complete).toBe(true);
    const partial = resolveCoverageMembers(
      run({ ...g7Query, limit: 1 }, [g7Source()]).result,
      "country",
      concordance,
    );
    expect(
      associateGeographicMembers(partial, geography, "features").complete,
    ).toBe(false);
    expect(geography.diagnostics).toEqual([]);
    expect(association.members).toHaveLength(7);
    expect(
      association.members.every((row) => row.geometries.length === 1),
    ).toBe(true);
    // Grey these out: they have geometry but are not in the dataset.
    expect(association.unmatchedGeometries.map((g) => g.member.id)).toEqual([
      "australia",
      "new-zealand",
    ]);
  });

  it("preserves members without geometry and rejects mismatched input", () => {
    const atlantis = canonicalMember("country", "atlantis");
    const association = associateGeographicMembers(
      [atlantis],
      geography,
      "features",
    );
    expect(association.members[0].geometries).toEqual([]);
    expect(association.unmatchedGeometries).toHaveLength(9);
    fail(() => associateGeographicMembers([], geography, "missing"), "INVALID");
    fail(
      () =>
        associateGeographicMembers(
          [canonicalMember("year", "2020")],
          geography,
          "features",
        ),
      "INCOMPATIBLE",
    );
  });
});
