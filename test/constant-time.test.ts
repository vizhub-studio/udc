import { csvParse } from "d3-dsv";
import { utcParse } from "d3-time-format";
import { describe, expect, it } from "vitest";
import {
  assertId,
  assertMemberId,
  canonicalizeCube,
  canonicalMember,
  codedRef,
  createCube,
  createCodedCoverageSource,
  createInMemoryProvider,
  describeCodedCoverageSource,
  executeCoverageQuery,
  executeQuery,
  planCoverageQuery,
  planQuery,
  resolveConcordance,
  resolveCoverageMembers,
  type SemanticSchema,
  type TemporalOptions,
} from "../src";

const raw =
  "Ward_English,Ward_Japanese,Population_2020\nAdachi,足立区,695043\nArakawa,荒川区,217475\nBunkyo,文京区,240069\nChiyoda,千代田区,66680\nChuo,中央区,169179\nEdogawa,江戸川区,697932\nItabashi,板橋区,584483\nKatsushika,葛飾区,453093\nKita,北区,355213\nKoto,江東区,524310\nMeguro,目黒区,288088\nMinato,港区,260486\nNakano,中野区,344880\nNerima,練馬区,752608\nOta,大田区,748081\nSetagaya,世田谷区,943664\nShibuya,渋谷区,243883\nShinagawa,品川区,422488\nShinjuku,新宿区,349385\nSuginami,杉並区,591108\nSumida,墨田区,272085\nTaito,台東区,211444\nToshima,豊島区,301599\n";
const rows = csvParse(raw);
const space = { id: "space", name: "Space" };
const time = { id: "time", name: "Time" };
const snapshot = { datasetId: "tokyo-wards", revision: "v1" };
const day = "day:2020-10-01";
const codelist = { id: "tokyo-ward-names", revision: "v1" };
const fixed = { dimension: time, granularity: "day", period: day } as const;
const schema: SemanticSchema = {
  id: "tokyo-census",
  revision: "v1",
  dimensions: [{ field: "Ward_Japanese", dimension: space, codelist }],
  constantTemporalDimensions: [fixed],
  measures: [
    {
      field: "Population_2020",
      measure: {
        id: "population",
        name: "Census population",
        unit: "people",
        aggregation: "sum",
        temporalObservation: "stock",
        aggregationByDimension: { time: "none" },
      },
      scale: 1,
    },
  ],
};
const concordance = resolveConcordance(
  rows.map(({ Ward_Japanese: code }) => ({
    source: codedRef(space.id, codelist.id, codelist.revision, code),
    canonical: canonicalMember(space.id, code),
    relationship: "exact" as const,
    verified: true,
    revision: "wards-v1",
    provenance: "2020 census fixture",
  })),
  { revision: "wards-v1" },
);
const dateColumn = {
  dimension: time,
  field: "date",
  temporal: { granularity: "day", format: "%Y-%m-%d" },
} as const;
const options: TemporalOptions = {
  temporalParser(value, mapping) {
    const date = utcParse(mapping.format)(value);
    return (
      date && {
        year: date.getUTCFullYear(),
        month: date.getUTCMonth() + 1,
        day: date.getUTCDate(),
      }
    );
  },
};

describe("constant temporal dimensions", () => {
  it("queries the 23 unchanged ward rows at the one census day", async () => {
    const source = createCube(rows, schema, snapshot);
    const provider = createInMemoryProvider([
      canonicalizeCube(source, concordance),
    ]);
    const query = (member: string, ward?: string) =>
      executeQuery(
        planQuery(
          {
            version: 1,
            dimensions: ["space", "time"],
            measures: ["population"],
            filters: [
              { dimensionId: "time", memberIds: [member] },
              ...(ward ? [{ dimensionId: "space", memberIds: [ward] }] : []),
            ],
          },
          { sources: provider.sources },
        ),
        { provider },
      );
    const matching = await query(day);
    expect(matching.observations).toHaveLength(23);
    expect(
      matching.observations.reduce(
        (sum, o) => sum + (o.values.population?.value ?? 0),
        0,
      ),
    ).toBe(9733276);
    expect((await query("day:2020-10-02")).observations).toHaveLength(0);
    const ward = await query(day, "足立区");
    expect(ward.observations).toHaveLength(1);
    expect(ward.observations[0].values.population?.value).toBe(695043);
    expect(ward.observations[0].coordinate.members).toContainEqual(
      canonicalMember(space.id, "足立区"),
    );
    expect(source.observations[0].values.population?.provenance).toMatchObject({
      schemaRevision: "v1",
      sourceRow: 1,
      snapshot,
    });
    expect(
      source.observations[0].values.population?.provenance.observationTime,
    ).toBeUndefined();
  });

  it("has the same coordinates as a physical date column without modifying rows", () => {
    const literal = createCube(rows, schema, snapshot);
    const physical = createCube(
      rows.map((r) => ({ ...r, date: "2020-10-01" })),
      {
        ...schema,
        dimensions: [...schema.dimensions, dateColumn],
        constantTemporalDimensions: undefined,
      },
      snapshot,
      options,
    );
    expect(literal.dimensions).toEqual(physical.dimensions);
    expect(literal.observations.map((o) => [o.cellKey, o.coordinate])).toEqual(
      physical.observations.map((o) => [o.cellKey, o.coordinate]),
    );
    expect(rows.columns).toEqual([
      "Ward_English",
      "Ward_Japanese",
      "Population_2020",
    ]);
  });

  it("reports one observed date in coverage without resolving a code list", () => {
    const source = createCodedCoverageSource(rows, schema, snapshot);
    const result = executeCoverageQuery(
      planCoverageQuery(
        {
          version: 1,
          source: snapshot.datasetId,
          dimensions: ["time"],
        },
        { sources: [describeCodedCoverageSource(source)] },
      ),
      [source],
    );
    expect(result.totalMembers).toBe(1);
    expect(result.members[0].sourceCoordinateCount).toBe(23);
    expect(
      resolveCoverageMembers(result, "time").members.map((m) => m.id),
    ).toEqual([day]);
  });

  it("does not invent an observed row when the coverage input is empty", () => {
    const source = createCodedCoverageSource(
      [],
      { ...schema, dimensions: [] },
      snapshot,
    );
    expect(source.coordinates).toEqual([]);
    expect(source.dimensions[0].dimension.temporalGranularity).toBe("day");
  });

  it.each([
    "day:2021-02-29",
    "year:2020",
    "2020-10-01",
    "day:2020-10-01T00:00:00Z",
  ])("rejects invalid or incompatible fixed periods: %s", (period) => {
    const invalid = {
      ...schema,
      constantTemporalDimensions: [{ ...fixed, period }],
    };
    expect(() => createCube(rows, invalid, snapshot)).toThrow();
    expect(() => createCodedCoverageSource(rows, invalid, snapshot)).toThrow();
  });

  it("rejects duplicate axes, including both physical and fixed or two fixed bindings", () => {
    const duplicate = { ...schema, constantTemporalDimensions: [fixed, fixed] };
    const both = { ...schema, dimensions: [...schema.dimensions, dateColumn] };
    const dated = rows.map((r) => ({ ...r, date: "2020-10-01" }));
    for (const invalid of [duplicate, both]) {
      expect(() => createCube(dated, invalid, snapshot, options)).toThrow(
        /Duplicate dimension/,
      );
      expect(() =>
        createCodedCoverageSource(dated, invalid, snapshot, options),
      ).toThrow(/Duplicate dimension/);
    }
  });

  it("preserves Unicode canonical IDs without changing resource IDs", () => {
    for (const id of [
      "足立区",
      "東京:新宿区",
      "Éire",
      "e\u0301",
      "العربية",
      "𠮷野",
    ]) {
      expect(() => assertMemberId(id)).not.toThrow();
      expect(canonicalMember("space", id).id).toBe(id);
    }
    expect(canonicalMember("space", "é")).not.toEqual(
      canonicalMember("space", "e\u0301"),
    );
    expect(() => assertId("足立区")).toThrow();
    for (const id of [
      "",
      " 足立区",
      "足立区\n",
      "a\u202e",
      "a\u200b",
      "a\ud800",
      "区".repeat(129),
    ]) {
      expect(() => assertMemberId(id)).toThrow();
    }
  });

  it("rejects an axis shared with a measure qualifier", () => {
    const invalid: SemanticSchema = {
      ...schema,
      measures: schema.measures.map((m) => ({
        ...m,
        qualifiers: [{ dimension: time, codelist, code: "2020" }],
      })),
    };
    expect(() => createCube(rows, invalid, snapshot)).toThrow(
      /Duplicate dimension|Qualifier overlaps/,
    );
  });

  it.each([
    ["year", "year:2020"],
    ["quarter", "quarter:2020-Q4"],
    ["month", "month:2020-10"],
    ["day", "day:2020-10-01"],
  ] as const)(
    "accepts a fixed %s without invoking a parser",
    (granularity, period) => {
      const fixedOnly: SemanticSchema = {
        ...schema,
        dimensions: [],
        constantTemporalDimensions: [{ dimension: time, granularity, period }],
      };
      const options: TemporalOptions = {
        temporalParser: () => {
          throw new Error("Parser must not run");
        },
      };
      const source = createCube(rows.slice(0, 1), fixedOnly, snapshot, options);
      expect(
        canonicalizeCube(source).observations[0].coordinate.members[0].id,
      ).toBe(period);
      const coverage = createCodedCoverageSource(
        rows,
        fixedOnly,
        snapshot,
        options,
      );
      const result = executeCoverageQuery(
        planCoverageQuery(
          {
            version: 1,
            source: snapshot.datasetId,
            dimensions: ["time"],
          },
          { sources: [describeCodedCoverageSource(coverage)] },
        ),
        [coverage],
      );
      expect(result.totalMembers).toBe(1);
      expect(result.members[0].sourceCoordinateCount).toBe(23);
      expect(resolveCoverageMembers(result, "time").members[0].id).toBe(period);
    },
  );

  it("allows fixed Time as the only dimension and still rejects duplicate observations", () => {
    const fixedOnly = { ...schema, dimensions: [] };
    expect(
      createCube(rows.slice(0, 1), fixedOnly, snapshot).dimensions,
    ).toHaveLength(1);
    expect(() => createCube(rows.slice(0, 2), fixedOnly, snapshot)).toThrow(
      /Duplicate source coordinate/,
    );
  });
});
