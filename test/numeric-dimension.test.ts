import { describe, expect, it } from "vitest";
import {
  aggregateCube,
  canonicalizeCube,
  canonicalMember,
  codedRef,
  createCube,
  createCodedCoverageSource,
  createInMemoryProvider,
  describeCodedCoverageSource,
  describeQuerySource,
  executeCoverageQuery,
  executeQuery,
  getCellKey,
  integrateCubes,
  integrateManyCubes,
  numericMemberId,
  numericRef,
  numericValueFromId,
  parseNumericCoordinate,
  planCoverageQuery,
  planQuery,
  resolveConcordance,
  resolveCoverageMembers,
  validateSemanticSchema,
  projectDatasetCoverage,
  countDatasetCoverage,
  validateQuery,
  planSourcePushdown,
  type SemanticSchema,
  type QuerySpec,
  type DimensionFieldMapping,
} from "../src";

const age = { id: "age", name: "Age" };
const snapshot = { datasetId: "population", revision: "v1" };
const mapping: DimensionFieldMapping = {
  field: "age",
  dimension: age,
  numeric: { unit: "years" },
};
const schema = (id = "population", unit = "years"): SemanticSchema => ({
  id: "ages",
  revision: "v1",
  dimensions: [{ field: "age", dimension: age, numeric: { unit } }],
  measures: [
    {
      field: "value",
      scale: 1000,
      measure: { id, name: id, unit: "people", aggregation: "sum" },
    },
  ],
});
const raw = (ages: string[], id = "population", unit = "years") =>
  createCube(
    ages.map((age, i) => ({ age, value: String(i + 1) })),
    schema(id, unit),
    { datasetId: id, revision: "v1" },
  );
const cube = (ages: string[], id = "population", unit = "years") =>
  canonicalizeCube(raw(ages, id, unit));
const query: QuerySpec = {
  version: 1,
  dimensions: ["age"],
  measures: ["population"],
};
const run = async (q: QuerySpec, ages = ["10", "-2", "2", "0", "0.5"]) => {
  const provider = createInMemoryProvider([cube(ages)]);
  return executeQuery(planQuery(q, { sources: provider.sources }), {
    provider,
  });
};
const ascending = [
  { kind: "dimension", dimensionId: "age", direction: "asc" },
] as const;
const ids = (r: Awaited<ReturnType<typeof run>>) =>
  r.observations.map((o) => o.coordinate.members[0].id);

describe("native numeric identity and validation", () => {
  it.each([
    ["0", 0],
    ["-0", 0],
    ["+01.00", 1],
    [" 1e1 ", 10],
    ["-.25", -0.25],
    ["1e-7", 1e-7],
    ["9007199254740991", 9007199254740991],
  ] as const)("normalizes %s", (code, value) => {
    expect(parseNumericCoordinate(code)).toBe(value);
    expect(numericValueFromId(numericMemberId(value))).toBe(value);
    expect(numericRef("age", code, { unit: "years" })).toMatchObject({
      code,
      value,
      numeric: { unit: "years" },
    });
  });
  it.each([
    "",
    " ",
    "NaN",
    "Infinity",
    "-Infinity",
    "0x10",
    "1,000",
    "1 years",
    "1-4",
    "100+",
    "1\n",
    "1e999",
    "1e-999",
    "9007199254740993",
    "0".repeat(257),
  ])("rejects invalid coordinate %j", (code) => {
    expect(() => parseNumericCoordinate(code)).toThrow();
    expect(() => raw([code])).toThrow();
  });
  it.each([
    "number:01",
    "number:-0",
    "number:1.0",
    "number:1e+0",
    "number:NaN",
    "2",
    "year:2024",
  ])("rejects noncanonical ID %s", (id) =>
    expect(() => numericValueFromId(id)).toThrow(),
  );
  it("normalizes equivalent physical spellings without changing other coordinate keys", () => {
    const key = (code: string, unit = "years") =>
      getCellKey({ members: [numericRef("age", code, { unit })] });
    expect(key("01")).toBe(key("1.0"));
    expect(key("-0")).toBe(key("0"));
    expect(key("1", "years")).not.toBe(key("1", "months"));
    expect(key("1")).not.toBe(
      getCellKey({ members: [codedRef("age", "list", "v1", "1")] }),
    );
    expect(() => raw(["1", "1.0"])).toThrow();
    expect(() => raw(["-0", "0"])).toThrow();
  });
  it("rejects forged references, incompatible representations, and bad units", () => {
    const ref = numericRef("age", "1", { unit: "years" });
    expect(() => getCellKey({ members: [{ ...ref, value: 2 }] })).toThrow();
    for (const unit of ["", " years", "a\nb"])
      expect(() =>
        validateSemanticSchema(schema("population", unit)),
      ).toThrow();
    for (const bad of [
      { ...mapping, codelist: { id: "ages", revision: "v1" } },
      { ...mapping, temporal: { granularity: "year", format: "%Y" } },
      { ...mapping, dimension: { ...age, numericUnit: "months" } },
      { ...mapping, dimension: { ...age, temporalGranularity: "year" } },
    ])
      expect(() =>
        validateSemanticSchema({
          ...schema(),
          dimensions: [bad as DimensionFieldMapping],
        }),
      ).toThrow();
    expect(() =>
      validateSemanticSchema({
        ...schema(),
        dimensions: [mapping, { ...mapping, field: "other" }],
      }),
    ).toThrow();
  });
  it("retains units, source spelling, row lineage, and scale", () => {
    const c = cube(["01.00", "2"]);
    expect(c.dimensions).toEqual([{ ...age, numericUnit: "years" }]);
    expect(c.concordanceRevisions).toEqual([]);
    const row = c.observations[0];
    expect(row.coordinate.members[0].id).toBe("number:1");
    expect(row.values.population.value).toBe(1000);
    expect(row.values.population.provenance).toMatchObject({
      sourceRow: 1,
      snapshot,
      sourceCoordinate: {
        members: [
          {
            kind: "numeric",
            code: "01.00",
            value: 1,
            numeric: { unit: "years" },
          },
        ],
      },
    });
    expect(() =>
      canonicalizeCube({
        ...raw(["1"]),
        dimensions: [{ ...age, numericUnit: "months" }],
      }),
    ).toThrow();
  });
  it("coexists with coded and calendar dimensions and still requires reviewed categorical evidence", () => {
    const sex = { id: "sex", name: "Sex" },
      time = { id: "time", name: "Time" };
    const s: SemanticSchema = {
      ...schema(),
      dimensions: [
        mapping,
        {
          field: "sex",
          dimension: sex,
          codelist: { id: "sex", revision: "v1" },
        },
        {
          field: "year",
          dimension: time,
          temporal: { granularity: "year", format: "%Y" },
        },
      ],
    };
    const source = createCube(
      [{ age: "2", sex: "F", year: "2024", value: "1" }],
      s,
      snapshot,
      { temporalParser: (value) => ({ year: Number(value) }) },
    );
    expect(() => canonicalizeCube(source)).toThrow();
    const concordance = resolveConcordance(
      [
        {
          source: codedRef("sex", "sex", "v1", "F"),
          canonical: canonicalMember("sex", "F"),
          relationship: "exact",
          verified: true,
          revision: "v1",
          provenance: "fixture",
        },
      ],
      { revision: "v1" },
    );
    expect(
      canonicalizeCube(
        source,
        concordance,
      ).observations[0].coordinate.members.map((m) => m.id),
    ).toEqual(["number:2", "F", "year:2024"]);
  });
});

describe("numeric analytical query semantics", () => {
  it("joins matching coordinates, rejects cross-unit and cross-representation joins", () => {
    const a = cube(["1", "2"]),
      b = cube(["01.0", "3"], "births"),
      c = cube(["1"], "deaths");
    expect(integrateCubes(a, b).observations).toHaveLength(1);
    expect(integrateCubes(a, b, { join: "full" }).observations).toHaveLength(3);
    expect(
      integrateManyCubes([a, b, c], { join: "inner" }).observations,
    ).toHaveLength(1);
    const months = cube(["1"], "births", "months");
    expect(() => integrateCubes(a, months)).toThrow();
    expect(() =>
      integrateManyCubes([a, c, months], { join: "inner" }),
    ).toThrow();
    expect(() =>
      planQuery(
        { ...query, measures: ["population", "births"] },
        { sources: [a, months].map(describeQuerySource) },
      ),
    ).toThrow();
    const categorical = { ...b, dimensions: [age] };
    expect(() => integrateCubes(a, categorical)).toThrow();
  });
  it("sorts signed and decimal coordinates numerically in both directions", async () => {
    expect(ids(await run({ ...query, orderBy: ascending }))).toEqual([
      "number:-2",
      "number:0",
      "number:0.5",
      "number:2",
      "number:10",
    ]);
    expect(
      ids(
        await run({
          ...query,
          orderBy: [{ ...ascending[0], direction: "desc" }],
          limit: 2,
        }),
      ),
    ).toEqual(["number:10", "number:2"]);
  });
  it.each([
    [{ start: 0, end: 2 }, ["number:0", "number:0.5", "number:2"]],
    [
      { start: 0, end: 2, includeStart: false, includeEnd: false },
      ["number:0.5"],
    ],
    [{ end: 0 }, ["number:-2", "number:0"]],
    [{ start: 10 }, ["number:10"]],
    [{ start: 100 }, []],
    [{ start: 2, end: 2 }, ["number:2"]],
    [{ start: 2, end: 2, includeEnd: false }, []],
  ] as const)("applies range %#", async (bounds, expected) => {
    expect(
      ids(
        await run({
          ...query,
          orderBy: ascending,
          numericRanges: [{ dimensionId: "age", ...bounds }],
        }),
      ),
    ).toEqual(expected);
  });
  it("composes exact filters and ranges, and refuses unsafe dropped axes", async () => {
    const filters = [{ dimensionId: "age", memberIds: ["number:2"] }];
    expect(
      ids(
        await run({
          ...query,
          filters,
          numericRanges: [{ dimensionId: "age", start: 1 }],
        }),
      ),
    ).toEqual(["number:2"]);
    expect(
      (await run({ ...query, dimensions: [], filters })).observations[0].values
        .population?.value,
    ).toBe(3000);
    await expect(run({ ...query, dimensions: [] })).rejects.toThrow();
    await expect(
      run({
        ...query,
        dimensions: [],
        filters: [{ dimensionId: "age", memberIds: ["number:2", "number:10"] }],
      }),
    ).rejects.toThrow();
    expect(() => aggregateCube(cube(["1", "2"]), [])).toThrow();
    expect(
      aggregateCube(cube(["1"]), []).observations[0].values.population.value,
    ).toBe(1000);
  });
  it("validates numeric query input, catalog units, and pinned metadata", () => {
    const source = describeQuerySource(cube(["1"]));
    expect(source.numericUnits).toEqual({ age: "years" });
    for (const range of [
      { dimensionId: "age" },
      { dimensionId: "age", start: Infinity },
      { dimensionId: "age", start: "1" },
      { dimensionId: "age", end: 2, includeStart: false },
    ])
      expect(() =>
        validateQuery({ ...query, numericRanges: [range] }),
      ).toThrow();
    for (const range of [
      { dimensionId: "age", start: 2, end: 1 },
      { dimensionId: "unknown", start: 1 },
    ])
      expect(() =>
        planQuery({ ...query, numericRanges: [range] }, { sources: [source] }),
      ).toThrow();
    expect(() =>
      planQuery(
        {
          ...query,
          filters: [{ dimensionId: "age", memberIds: ["number:01"] }],
        },
        { sources: [source] },
      ),
    ).toThrow();
    expect(() =>
      planQuery(query, { sources: [{ ...source, numericUnits: { age: "" } }] }),
    ).toThrow();
    expect(() =>
      planQuery(query, {
        sources: [{ ...source, temporalGranularities: { age: "year" } }],
      }),
    ).toThrow();
    const plan = planQuery(query, { sources: [source] });
    expect(
      planSourcePushdown(plan, plan.sources[0], {
        filter: true,
        project: true,
        aggregate: true,
      }),
    ).toBeUndefined();
  });
});

describe("numeric coverage queries", () => {
  const source = () =>
    createCodedCoverageSource(
      ["10", "2", "2.0", "-1", "0"].map((age) => ({ age })),
      { id: "ages", revision: "v1", dimensions: [mapping] },
      snapshot,
    );
  it("deduplicates numeric spellings and sorts before applying limit", () => {
    const s = source(),
      catalog = { sources: [describeCodedCoverageSource(s)] };
    const plan = planCoverageQuery(
      { version: 1, source: "population", dimensions: ["age"], limit: 3 },
      catalog,
    );
    const r = executeCoverageQuery(plan, [s]);
    expect(r.totalMembers).toBe(4);
    expect(r.truncated).toBe(true);
    expect(r.members.map((m) => m.sourceCoordinateCount)).toEqual([1, 1, 2]);
    expect(resolveCoverageMembers(r, "age").members.map((m) => m.id)).toEqual([
      "number:-1",
      "number:0",
      "number:2",
    ]);
    expect(resolveCoverageMembers(r, "age").complete).toBe(false);
    const all = executeCoverageQuery(
      planCoverageQuery(
        { version: 1, source: "population", dimensions: ["age"] },
        catalog,
      ),
      [s],
    );
    expect(resolveCoverageMembers(all, "age").members.map((m) => m.id)).toEqual(
      ["number:-1", "number:0", "number:2", "number:10"],
    );
    expect(resolveCoverageMembers(all, "age").complete).toBe(true);
  });
  it("rejects mismatched units or fabricated values from a coverage source", () => {
    const s = source(),
      plan = planCoverageQuery(
        { version: 1, source: "population", dimensions: ["age"] },
        { sources: [describeCodedCoverageSource(s)] },
      );
    const bad = {
      ...s,
      coordinates: [{ members: [numericRef("age", "10", { unit: "months" })] }],
    };
    expect(() => executeCoverageQuery(plan, [bad])).toThrow();
    const forged = {
      ...s,
      coordinates: [
        {
          members: [
            { ...numericRef("age", "10", { unit: "years" }), value: 11 },
          ],
        },
      ],
    };
    expect(() => executeCoverageQuery(plan, [forged])).toThrow();
  });
});

it("prevents canonical coverage from combining incompatible numeric units", () => {
  const a = cube(["1", "2"]),
    b = cube(["1", "3"], "births", "months");
  const left = projectDatasetCoverage(a, ["age"]),
    right = projectDatasetCoverage(b, ["age"]);
  expect(() => countDatasetCoverage([left, right], a.dimensions)).toThrow();
  const matching = projectDatasetCoverage(cube(["1", "3"], "births"), ["age"]);
  expect(
    countDatasetCoverage([left, matching], a.dimensions)
      .observations.map((o) => o.datasetCount)
      .sort(),
  ).toEqual([1, 1, 2]);
});
