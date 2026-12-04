import { describe, expect, it } from "vitest";
import {
  aggregateCube,
  assertId,
  assertUnit,
  canonicalMember,
  canonicalizeCube,
  codedRef,
  createCube,
  createInMemoryProvider,
  describeQuerySource,
  executeQuery,
  planQuery,
  resolveConcordance,
  validateQuery,
  validateSemanticSchema,
  type QuerySpec,
  type SemanticSchema,
} from "../src";

const space = { id: "space", name: "Space" };
const fips = { id: "fips", revision: "v1" };
const codes = ["01001", "01003"];
const educationHeader =
  "Percent of adults with a bachelor's degree or higher, 2018-22";

function schema(
  id: string,
  codeField: string,
  valueField: string,
  unit = "%",
): SemanticSchema {
  return {
    id: id + "-schema",
    revision: "v1",
    dimensions: [{ field: codeField, dimension: space, codelist: fips }],
    measures: [
      {
        field: valueField,
        measure: { id, name: id, unit, aggregation: "none" },
        scale: 1,
      },
    ],
  };
}

const concordance = resolveConcordance(
  codes.map((code) => ({
    source: codedRef(space.id, fips.id, fips.revision, code),
    canonical: canonicalMember(space.id, code),
    relationship: "exact",
    verified: true,
    revision: "fixture-v1",
    provenance: "Synthetic reviewed FIPS fixture",
  })),
  { revision: "fixture-v1" },
);

// Synthetic numeric values, actual production column names and unit.
function sources(unit = "%") {
  return [
    canonicalizeCube(
      createCube(
        [
          { "FIPS Code": "01001", [educationHeader]: "29.5" },
          { "FIPS Code": "01003", [educationHeader]: "35" },
        ],
        schema("education", "FIPS Code", educationHeader, unit),
        { datasetId: "education", revision: "v1" },
      ),
      concordance,
    ),
    canonicalizeCube(
      createCube(
        [
          { id: "01001", rate: "5.2" },
          { id: "01003", rate: "4.1" },
        ],
        schema("unemployment", "id", "rate", unit),
        { datasetId: "unemployment", revision: "v1" },
      ),
      concordance,
    ),
  ];
}

async function run(query: QuerySpec) {
  const cubes = sources();
  const plan = planQuery(JSON.parse(JSON.stringify(query)), {
    sources: cubes.map(describeQuerySource),
  });
  const selected = new Set(
    plan.sources.map(({ source }) => source.snapshot.datasetId),
  );
  return executeQuery(plan, {
    provider: createInMemoryProvider(
      cubes.filter((cube) => selected.has(cube.snapshots[0].datasetId)),
    ),
  });
}

const base: QuerySpec = {
  version: 1,
  dimensions: ["space"],
  measures: ["education"],
  limit: 5,
};

describe("canonical measure unit labels", () => {
  it.each(["%", "°C", "kg/m²", "$", "USD/person", "percentage points"])(
    "accepts %s without weakening identifiers",
    (unit) => {
      expect(() => assertUnit(unit)).not.toThrow();
      expect(sources(unit)[0].measures[0].unit).toBe(unit);
    },
  );

  it("does not accept symbols in IDs", () => {
    expect(() => assertId("%")).toThrow("Invalid identifier");
    expect(() => validateQuery({ ...base, measures: ["%"] })).toThrow();
  });

  it.each([
    "",
    " ",
    " %",
    "% ",
    "a\nb",
    "a\tb",
    "a\u007fb",
    "x".repeat(129),
    null,
    42,
  ])("rejects malformed unit %j in the validator and schema", (unit) => {
    expect(() => assertUnit(unit)).toThrow("Invalid unit");
    expect(() =>
      validateSemanticSchema(
        schema("education", "FIPS Code", educationHeader, unit as string),
      ),
    ).toThrow("Invalid unit");
  });

  it.each([
    ["education", [29.5, 35]],
    ["unemployment", [5.2, 4.1]],
  ] as const)("queries %s at source grain", async (measure, expected) => {
    const result = await run({ ...base, measures: [measure] });
    expect(result.measures[0].unit).toBe("%");
    expect(
      result.observations.map((row) => row.values[measure]?.value),
    ).toEqual(expected);
  });

  it("joins education and unemployment on reviewed FIPS codes", async () => {
    const result = await run({
      ...base,
      measures: ["education", "unemployment"],
    });
    expect(result.measures.map((measure) => measure.unit)).toEqual(["%", "%"]);
    expect(
      result.observations.map((row) => [
        row.coordinate.members[0].id,
        row.values.education?.value,
        row.values.unemployment?.value,
      ]),
    ).toEqual([
      ["01001", 29.5, 5.2],
      ["01003", 35, 4.1],
    ]);
    expect(result.snapshots).toHaveLength(2);
  });

  it("accepts symbolic units in calculated measures and query JSON", async () => {
    const result = await run({
      ...base,
      measures: ["difference"],
      calculatedMeasures: [
        {
          id: "difference",
          name: "Difference",
          unit: "%",
          expression: {
            kind: "binary",
            operator: "-",
            left: { kind: "measure", measureId: "education" },
            right: { kind: "measure", measureId: "unemployment" },
          },
        },
      ],
    });
    expect(result.measures[0].unit).toBe("%");
    expect(result.observations[0].values.difference?.value).toBeCloseTo(24.3);
  });

  it("does not bypass unit validation in aggregation", () => {
    const cube = sources()[0];
    expect(() => aggregateCube(cube, ["space"])).not.toThrow();
    expect(() =>
      aggregateCube(
        { ...cube, measures: [{ ...cube.measures[0], unit: "" }] },
        ["space"],
      ),
    ).toThrow("Invalid measure unit");
  });
});
