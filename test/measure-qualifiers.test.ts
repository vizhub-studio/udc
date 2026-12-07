import { describe, expect, it } from "vitest";
import {
  aggregateCube,
  canonicalMember,
  canonicalizeCube,
  codedRef,
  createCube,
  createInMemoryProvider,
  executeQuery,
  integrateCubes,
  planQuery,
  resolveConcordance,
  sliceCube,
  validateSemanticSchema,
  UDC_LIMITS,
  type ConstantDimensionQualifier,
  type MeasureDefinition,
  type MeasureFieldMapping,
  type SemanticSchema,
  type QuerySpec,
} from "../src/index";

const space = { id: "space", name: "Space" };
const sex = { id: "sex", name: "Sex" };
const age = { id: "age", name: "Age group" };
const list = { id: "wpp-location", revision: "2022" };
const qualifier = (
  code: string,
  dimension = sex,
): ConstantDimensionQualifier => ({
  dimension,
  codelist: { id: dimension.id + "-codes", revision: "v1" },
  code,
});
const population: MeasureDefinition = {
  id: "population",
  name: "Population",
  unit: "persons",
  aggregation: "sum",
};
const field = (
  name: string,
  code: string,
  measure = population,
): MeasureFieldMapping => ({
  field: name,
  measure,
  scale: 1000,
  qualifiers: [qualifier(code)],
});
const schema: SemanticSchema = {
  id: "wpp",
  revision: "v1",
  dimensions: [{ field: "location", dimension: space, codelist: list }],
  measures: [field("male", "M"), field("female", "F"), field("total", "T")],
};
const snapshot = { datasetId: "wpp", revision: "v1" };
const rows = [
  { location: "900", male: "3", female: "4", total: "7" },
  { location: "901", male: "0", female: "", total: "2" },
];
const mappings = [
  ...["900", "901"].map((code) =>
    codedRef(space.id, list.id, list.revision, code),
  ),
  ...["M", "F", "T"].map((code) => codedRef(sex.id, "sex-codes", "v1", code)),
  ...["all", "0-4"].map((code) => codedRef(age.id, "age-codes", "v1", code)),
].map((source) => ({
  source,
  canonical: canonicalMember(source.dimensionId, source.code),
  relationship: "exact" as const,
  verified: true,
  revision: "m1",
  provenance: "fixture",
}));
const concordance = resolveConcordance(mappings, { revision: "c1" });
const build = (s = schema, r: readonly Record<string, string>[] = rows) =>
  createCube(r, s, snapshot);
const canonical = () => canonicalizeCube(build(), concordance);
const key = (o: ReturnType<typeof build>["observations"][number]) =>
  o.coordinate.members.map((m) => m.code).join("/");
const query = (q: QuerySpec) => {
  const provider = createInMemoryProvider([canonical()]);
  return executeQuery(planQuery(q, { sources: provider.sources }), {
    provider,
  });
};
const error = (fn: () => unknown, code: string) =>
  expect(fn).toThrowError(expect.objectContaining({ code }));

describe("constant measure qualifiers", () => {
  it("normalizes three physical columns into six observations of one measure", () => {
    const cube = build();
    expect(cube.dimensions.map((d) => d.id)).toEqual(["space", "sex"]);
    expect(cube.measures).toEqual([
      { ...population, aggregationByDimension: { sex: "none" } },
    ]);
    expect(cube.observations).toHaveLength(6);
    const values = Object.fromEntries(
      cube.observations.map((o) => [key(o), o.values.population.value]),
    );
    expect(values).toEqual({
      "900/M": 3000,
      "900/F": 4000,
      "900/T": 7000,
      "901/M": 0,
      "901/F": null,
      "901/T": 2000,
    });
    const male = cube.observations.find((o) => key(o) === "900/M")!;
    expect(male.values.population.provenance).toMatchObject({
      sourceField: "male",
      sourceRow: 1,
      sourceCoordinate: male.coordinate,
      snapshot,
      schemaRevision: "v1",
      measureId: "population",
      unit: "persons",
    });
    expect(
      cube.observations.find((o) => key(o) === "901/F")!.values.population
        .provenance.sourceRow,
    ).toBe(2);
    expect(schema.measures[0].measure.aggregationByDimension).toBeUndefined();
  });
  it("uses column-specific scale and observation time while retaining the shared measure", () => {
    const s: SemanticSchema = {
      ...schema,
      measures: schema.measures.map((m, i) => ({
        ...m,
        scale: i === 0 ? 1 : 1000,
        measure: { ...population, temporalObservation: "stock" },
        observationTime: { kind: "instant", field: "asOf" },
      })),
    };
    const cube = build(s, [{ ...rows[0], asOf: "2024-07-01T00:00:00Z" }]);
    const male = cube.observations.find((o) => key(o) === "900/M")!;
    expect(male.values.population.value).toBe(3);
    expect(male.values.population.provenance.observationTime).toMatchObject({
      kind: "instant",
      at: "2024-07-01T00:00:00.000Z",
    });
  });
  it("supports multiple qualifiers and merges distinct measures at the same tuple", () => {
    const births = { ...population, id: "births", name: "Births" };
    const s: SemanticSchema = {
      ...schema,
      measures: [
        {
          ...field("male", "M"),
          qualifiers: [qualifier("M"), qualifier("0-4", age)],
        },
        {
          ...field("births", "M", births),
          qualifiers: [qualifier("0-4", age), qualifier("M")],
        },
        {
          ...field("female", "F"),
          qualifiers: [qualifier("F"), qualifier("0-4", age)],
        },
        {
          ...field("births_f", "F", births),
          qualifiers: [qualifier("F"), qualifier("0-4", age)],
        },
      ],
    };
    const row = { ...rows[0], births: "1", births_f: "2" };
    const cube = build(s, [row]);
    expect(cube.dimensions.map((d) => d.id)).toEqual(["space", "age", "sex"]);
    expect(cube.observations).toHaveLength(2);
    expect(
      cube.observations.every((o) => Object.keys(o.values).length === 2),
    ).toBe(true);
    const shuffled = build(
      {
        ...s,
        measures: [...s.measures]
          .reverse()
          .map((m) => ({ ...m, qualifiers: [...m.qualifiers!].reverse() })),
      },
      [row],
    );
    expect(shuffled.observations.map((o) => o.cellKey)).toEqual(
      cube.observations.map((o) => o.cellKey),
    );
    expect(shuffled.observations.map((o) => o.values)).toEqual(
      cube.observations.map((o) => o.values),
    );
  });
  it("supports explicitly qualified scalar rows and empty tables with declared headers", () => {
    const s = { ...schema, dimensions: [] };
    expect(
      build(s, [{ male: "1", female: "2", total: "3" }]).observations,
    ).toHaveLength(3);
    const empty = Object.assign([] as Record<string, string>[], {
      columns: ["location", "male", "female", "total"],
    });
    const cube = build(schema, empty);
    expect(cube.observations).toEqual([]);
    expect(cube.dimensions.map((d) => d.id)).toEqual(["space", "sex"]);
    expect(cube.measures).toHaveLength(1);
  });
  it("rejects duplicate row coordinates and duplicate measure/tuple assignments", () => {
    error(() => build(schema, [rows[0], rows[0]]), "DUPLICATE");
    error(
      () =>
        validateSemanticSchema({
          ...schema,
          measures: [...schema.measures, field("duplicate", "M")],
        }),
      "DUPLICATE",
    );
    error(
      () =>
        validateSemanticSchema({
          ...schema,
          measures: [
            {
              ...field("male", "M"),
              qualifiers: [qualifier("M"), qualifier("F")],
            },
          ],
        }),
      "DUPLICATE",
    );
  });
  it("rejects a constant qualifier that overlaps a physical dimension", () => {
    error(
      () =>
        validateSemanticSchema({
          ...schema,
          measures: [
            { ...field("male", "M"), qualifiers: [qualifier("900", space)] },
          ],
        }),
      "DUPLICATE",
    );
  });
  it.each([
    { ...field("male", "M"), qualifiers: [] },
    {
      ...field("male", "M"),
      qualifiers: [qualifier("M"), qualifier("all", age)],
    },
    { ...field("male", "M"), qualifiers: undefined },
    { ...field("male", "M"), measure: { ...population, unit: "kg" } },
    {
      ...field("male", "M"),
      measure: { ...population, aggregation: "average" as const },
    },
    {
      ...field("male", "M"),
      measure: { ...population, temporalObservation: "stock" as const },
    },
    {
      ...field("male", "M"),
      qualifiers: [
        { ...qualifier("M"), codelist: { id: "sex-codes", revision: "v2" } },
      ],
    },
    {
      ...field("male", "M"),
      qualifiers: [
        { ...qualifier("M"), dimension: { ...sex, name: "different" } },
      ],
    },
    {
      ...field("male", "M"),
      measure: {
        ...population,
        aggregationByDimension: { sex: "sum" as const },
      },
    },
  ])("rejects inconsistent qualifier schema %#", (bad) => {
    error(
      () =>
        validateSemanticSchema({
          ...schema,
          measures: [bad, ...schema.measures.slice(1)],
        }),
      "INCOMPATIBLE",
    );
  });
  it("does not synthesize missing values for a missing field/tuple combination", () => {
    const other = { ...population, id: "births", name: "Births" };
    error(
      () =>
        validateSemanticSchema({
          ...schema,
          measures: [...schema.measures, field("births", "M", other)],
        }),
      "INCOMPATIBLE",
    );
    error(
      () => build(schema, [{ location: "900", male: "1", female: "2" }]),
      "INVALID",
    );
    error(() => build(schema, [{ ...rows[0], male: "Infinity" }]), "INVALID");
  });
  it.each(["", "   ", "\n", "a".repeat(257)])(
    "rejects invalid qualifier code %j",
    (code) => {
      error(
        () =>
          validateSemanticSchema({
            ...schema,
            measures: [field("male", code)],
          }),
        "INVALID",
      );
    },
  );
  it("enforces normalization expansion bounds before allocating observations", () => {
    const n = Math.floor(UDC_LIMITS.outputObservations / 3) + 1;
    const large = Array.from({ length: n }, (_, i) => ({
      ...rows[0],
      location: String(i),
    }));
    error(() => build(schema, large), "LIMIT");
  });
  it("keeps legacy schema semantics, including rejection of repeated unqualified measures", () => {
    const legacy: SemanticSchema = {
      ...schema,
      measures: [{ field: "total", measure: population, scale: 1000 }],
    };
    const cube = build(legacy);
    expect(cube.measures).toEqual([population]);
    expect(cube.dimensions).toEqual([space]);
    expect(cube.observations).toHaveLength(2);
    expect(
      cube.observations[0].values.population.provenance,
    ).not.toHaveProperty("sourceField");
    error(
      () =>
        validateSemanticSchema({
          ...legacy,
          measures: [
            ...legacy.measures,
            { ...legacy.measures[0], field: "male" },
          ],
        }),
      "DUPLICATE",
    );
  });
});

describe("normalized observations in the existing analytical engine", () => {
  it("uses reviewed concordances, never invents qualifier identities", () => {
    const source = build();
    error(
      () =>
        canonicalizeCube(
          source,
          resolveConcordance(
            mappings.filter((m) => m.source.dimensionId !== "sex"),
            { revision: "partial" },
          ),
        ),
      "UNRESOLVED",
    );
    const cube = canonical();
    expect(cube.observations).toHaveLength(6);
    expect(cube.observations[0].values.population.provenance).toMatchObject({
      concordanceRevision: "c1",
      mappingRevisions: ["m1"],
    });
    const collision = {
      revision: "collision",
      resolve(ref: Parameters<typeof concordance.resolve>[0]) {
        return ref.dimensionId === "sex"
          ? {
              status: "resolved" as const,
              member: canonicalMember("sex", "same"),
              mappingRevisions: ["bad"],
            }
          : concordance.resolve(ref);
      },
    };
    error(() => canonicalizeCube(source, collision), "CONFLICT");
  });
  it("supports slicing and aggregation across a non-qualifier axis", () => {
    const cube = canonical();
    const bySex = aggregateCube(cube, ["sex"]);
    expect(
      bySex.observations.find((o) => o.coordinate.members[0].id === "T")!.values
        .population.value,
    ).toBe(9000);
    const selected = sliceCube(cube, canonicalMember("sex", "T"));
    expect(selected.observations).toHaveLength(2);
    expect(
      aggregateCube(selected, []).observations[0].values.population.value,
    ).toBe(9000);
    expect(
      selected.observations[0].values.population.provenance.sourceCoordinate
        .members,
    ).toHaveLength(2);
  });
  it("rejects double counting by dropping an overlapping qualifier axis", () => {
    error(() => aggregateCube(canonical(), ["space"]), "INCOMPATIBLE");
  });
  it("supports filtering to total before projecting the qualifier axis", async () => {
    const q: QuerySpec = {
      version: 1,
      dimensions: ["space"],
      measures: ["population"],
      filters: [{ dimensionId: "sex", memberIds: ["T"] }],
    };
    const result = await query(q);
    expect(result.observations.map((o) => o.values.population?.value)).toEqual([
      7000, 2000,
    ]);
    await expect(query({ ...q, filters: [] })).rejects.toMatchObject({
      code: "INCOMPATIBLE",
    });
  });
  it("integrates against another qualified measure at matching canonical coordinates", () => {
    const births = { ...population, id: "births", name: "Births" };
    const other = canonicalizeCube(
      createCube(
        rows,
        {
          ...schema,
          measures: schema.measures.map((m) => ({ ...m, measure: births })),
        },
        { datasetId: "births", revision: "v1" },
      ),
      concordance,
    );
    const joined = integrateCubes(canonical(), other, { join: "inner" });
    expect(joined.observations).toHaveLength(6);
    expect(joined.measures.map((m) => m.id)).toEqual(["population", "births"]);
    expect(
      joined.observations.every(
        (o) => o.values.births.value === o.values.population.value,
      ),
    ).toBe(true);
  });
});
