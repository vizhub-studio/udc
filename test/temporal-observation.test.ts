import { describe, expect, it } from "vitest";
import { utcParse } from "d3-time-format";
import {
  aggregateCube,
  canonicalMember,
  canonicalizeCube,
  codedRef,
  coarsenPeriod,
  createCube,
  createInMemoryProvider,
  describeQuerySource,
  executeQuery,
  normalizeInstant,
  periodInterval,
  planQuery,
  planSourcePushdown,
  resolveConcordance,
  rollupTemporalCube,
  validateQuery,
  validateSemanticSchema,
  type AxisAggregation,
  type CanonicalCube,
  type MeasureDefinition,
  type ObservationTimeMapping,
  type QuerySpec,
  type SemanticSchema,
  type TemporalGranularity,
  type TemporalParser,
} from "../src";

const parser: TemporalParser = (value, mapping) => {
  const date = utcParse(mapping.format)(value);
  if (!date) return null;
  const month = date.getUTCMonth() + 1;
  return {
    year: date.getUTCFullYear(),
    month,
    day: date.getUTCDate(),
    quarter: Math.ceil(month / 3),
  };
};
const space = { id: "space", name: "Space" };
const time = { id: "time", name: "Time" };
const iso = { id: "iso3", revision: "v1" };
const concordance = resolveConcordance(
  ["USA", "CAN"].map((code) => ({
    source: codedRef(space.id, iso.id, iso.revision, code),
    canonical: canonicalMember(space.id, code),
    relationship: "exact" as const,
    verified: true,
    revision: "m1",
    provenance: "Synthetic fixture",
  })),
  { revision: "c1" },
);
const format = {
  year: "%Y",
  quarter: "%Y-Q%q",
  month: "%Y-%m",
  day: "%Y-%m-%d",
};
const stock = (op: AxisAggregation = "lastNonEmpty"): MeasureDefinition => ({
  id: "population",
  name: "Population",
  unit: "people",
  aggregation: "sum",
  temporalObservation: "stock",
  aggregationByDimension: { time: op },
});
const flow: MeasureDefinition = {
  id: "births",
  name: "Births",
  unit: "people",
  aggregation: "sum",
  temporalObservation: "intervalTotal",
  aggregationByDimension: { time: "sum" },
};
function schema(
  measure: MeasureDefinition,
  grain: TemporalGranularity = "year",
  geographic = false,
  observationTime?: ObservationTimeMapping,
): SemanticSchema {
  return {
    id: "schema",
    revision: "v1",
    dimensions: [
      ...(geographic
        ? [{ field: "country", dimension: space, codelist: iso }]
        : []),
      {
        field: "date",
        dimension: time,
        temporal: { granularity: grain, format: format[grain] },
      },
    ],
    measures: [
      {
        field: "value",
        measure,
        scale: 1,
        ...(observationTime ? { observationTime } : {}),
      },
    ],
  };
}
function build(
  rows: Record<string, string>[],
  measure: MeasureDefinition,
  grain: TemporalGranularity = "year",
  geographic = false,
  timing?: ObservationTimeMapping,
): CanonicalCube {
  return canonicalizeCube(
    createCube(
      rows,
      schema(measure, grain, geographic, timing),
      { datasetId: "fixture", revision: "v1" },
      { temporalParser: parser },
    ),
    geographic ? concordance : undefined,
  );
}
function series(
  values: string[],
  measure: MeasureDefinition = stock(),
): CanonicalCube {
  return build(
    values.map((value, i) => ({ date: String(2022 + i), value })),
    measure,
  );
}
function mixed(): CanonicalCube {
  return build(
    [
      {
        country: "USA",
        date: "2023",
        value: "100",
        at: "2023-07-01T00:00:00Z",
      },
      { country: "CAN", date: "2023", value: "20", at: "2023-07-01T00:00:00Z" },
      {
        country: "USA",
        date: "2024",
        value: "110",
        at: "2024-07-01T00:00:00Z",
      },
      { country: "CAN", date: "2024", value: "", at: "2024-07-01T00:00:00Z" },
    ],
    stock(),
    "year",
    true,
    { kind: "instant", field: "at" },
  );
}
async function query(cube: CanonicalCube, q: QuerySpec) {
  const provider = createInMemoryProvider([cube]);
  const plan = planQuery(q, { sources: provider.sources });
  return executeQuery(plan, { provider });
}

describe("OWL-Time inspired observation timing", () => {
  it.each([
    ["2024-07-01T12:00:00Z", "2024-07-01T12:00:00.000Z"],
    ["2024-02-29T00:00:00.1Z", "2024-02-29T00:00:00.100Z"],
    ["0001-01-01T00:00:00Z", "0001-01-01T00:00:00.000Z"],
  ])("normalizes instant %s", (raw, expected) =>
    expect(normalizeInstant(raw)).toBe(expected),
  );
  it.each([
    "2023-02-29T00:00:00Z",
    "2024-04-31T00:00:00Z",
    "2024-01-01",
    "2024-01-01T24:00:00Z",
    "2024-01-01T00:00:60Z",
    "2024-01-01T00:00:00+02:00",
    "0000-01-01T00:00:00Z",
    "2024-01-01T00:00:00.1234Z",
  ])("rejects invalid instant %s", (raw) => {
    expect(() => normalizeInstant(raw)).toThrow();
  });
  it.each([
    ["year:2024", "year", "2024-01-01", "2025-01-01"],
    ["quarter:2024-Q4", "quarter", "2024-10-01", "2025-01-01"],
    ["month:2024-02", "month", "2024-02-01", "2024-03-01"],
    ["day:2024-02-29", "day", "2024-02-29", "2024-03-01"],
    ["day:2023-02-28", "day", "2023-02-28", "2023-03-01"],
  ] as const)(
    "uses half-open Gregorian bounds for %s",
    (id, grain, start, end) => {
      expect(periodInterval(id, grain)).toEqual({
        kind: "interval",
        start: start + "T00:00:00.000Z",
        end: end + "T00:00:00.000Z",
        referenceSystem: "gregorian-utc",
      });
    },
  );
  it.each([
    ["day:2024-02-29", "day", "month", "month:2024-02"],
    ["month:2024-12", "month", "quarter", "quarter:2024-Q4"],
    ["quarter:2024-Q4", "quarter", "year", "year:2024"],
  ] as const)("coarsens %s explicitly", (id, from, to, expected) => {
    expect(coarsenPeriod(id, from, to)).toBe(expected);
  });
  it("rejects refinement and same grain", () => {
    expect(() => coarsenPeriod("year:2024", "year", "month")).toThrow();
    expect(() => coarsenPeriod("year:2024", "year", "year")).toThrow();
  });
  it("keeps annual member independent of July snapshot time", () => {
    const cube = mixed();
    const row = cube.observations.find(
      (r) => r.values.population.value === 110,
    )!;
    expect(
      row.coordinate.members.find((m) => m.dimensionId === "time")?.id,
    ).toBe("year:2024");
    expect(row.values.population.provenance.observationTime).toEqual({
      kind: "instant",
      at: "2024-07-01T00:00:00.000Z",
      referenceSystem: "gregorian-utc",
    });
    expect(
      row.values.population.provenance.sourceCoordinate.members.find(
        (m) => m.dimensionId === "time",
      )?.code,
    ).toBe("2024");
  });
  it("maps arbitrary intervals separately from calendar membership", () => {
    const cube = build(
      [
        {
          date: "2024",
          value: "2",
          start: "2024-03-01T00:00:00Z",
          end: "2024-04-01T00:00:00Z",
        },
      ],
      flow,
      "year",
      false,
      { kind: "interval", startField: "start", endField: "end" },
    );
    expect(
      cube.observations[0].values.births.provenance.observationTime,
    ).toMatchObject({
      kind: "interval",
      start: "2024-03-01T00:00:00.000Z",
      end: "2024-04-01T00:00:00.000Z",
    });
  });
  it.each(["2024-01-01T00:00:00Z", "2023-01-01T00:00:00Z"])(
    "rejects nonpositive interval ending %s",
    (end) => {
      expect(() =>
        build(
          [{ date: "2024", value: "2", start: "2024-01-01T00:00:00Z", end }],
          flow,
          "year",
          false,
          { kind: "interval", startField: "start", endField: "end" },
        ),
      ).toThrow();
    },
  );
  it("rejects timing mappings inconsistent with stock and interval semantics", () => {
    expect(() =>
      validateSemanticSchema(
        schema(stock(), "year", false, {
          kind: "calendarPeriod",
          dimensionId: "time",
        }),
      ),
    ).toThrow();
    expect(() =>
      validateSemanticSchema(
        schema(flow, "year", false, { kind: "instant", field: "at" }),
      ),
    ).toThrow();
    expect(() =>
      validateSemanticSchema(
        schema(flow, "year", false, {
          kind: "calendarPeriod",
          dimensionId: "missing",
        }),
      ),
    ).toThrow();
  });
  it("rejects a missing instant column", () => {
    expect(() =>
      build([{ date: "2024", value: "1" }], stock(), "year", false, {
        kind: "instant",
        field: "at",
      }),
    ).toThrow();
  });
});

describe("semi-additive reduction", () => {
  it.each([
    ["first", null],
    ["last", null],
    ["firstNonEmpty", 10],
    ["lastNonEmpty", 20],
    ["min", 10],
    ["max", 20],
    ["average", 15],
  ] as const)("implements %s with explicit null semantics", (op, expected) => {
    const cube = series(["", "10", "20", ""], stock(op));
    expect(
      aggregateCube(cube, []).observations[0].values.population.value,
    ).toBe(expected);
  });
  it.each(["firstNonEmpty", "lastNonEmpty"] as const)(
    "returns null for all-null %s",
    (op) => {
      const v = aggregateCube(series(["", ""], stock(op)), []).observations[0]
        .values.population;
      expect(v.value).toBeNull();
      expect(v.contributors).toHaveLength(2);
    },
  );
  it("retains only selected contributor for snapshot choice", () => {
    const v = aggregateCube(series(["1", "2", ""]), []).observations[0].values
      .population;
    expect(v.value).toBe(2);
    expect(v.state.selectedPeriod).toBe("year:2023");
    expect(v.contributors.map((p) => p.sourceRow)).toEqual([2]);
  });
  it("protects stocks without temporal policy and rejects explicit time sum", () => {
    const implicit = { ...stock(), aggregationByDimension: undefined };
    expect(() => aggregateCube(series(["1", "2"], implicit), [])).toThrow();
    expect(() => series(["1", "2"], stock("sum"))).toThrow();
  });
  it("rejects ordered aggregation on unordered space", () => {
    expect(() =>
      validateSemanticSchema(
        schema(
          { ...stock(), aggregationByDimension: { space: "last" } },
          "year",
          true,
        ),
      ),
    ).toThrow();
  });
  it("rejects invalid policy dimension and count combination", () => {
    expect(() =>
      series(["1"], { ...stock(), aggregationByDimension: { unknown: "sum" } }),
    ).toThrow();
    expect(() => series(["1"], { ...stock(), aggregation: "count" })).toThrow();
  });
  it("sums across countries at a common time", () => {
    const result = aggregateCube(mixed(), ["time"]);
    expect(result.observations.map((r) => r.values.population.value)).toEqual([
      120, 110,
    ]);
  });
  it("requires explicit order when axes do not commute", () => {
    const cube = mixed();
    expect(() => aggregateCube(cube, [])).toThrow("explicit reduction order");
    expect(
      aggregateCube(cube, [], ["space", "time"]).observations[0].values
        .population.value,
    ).toBe(110);
    expect(
      aggregateCube(cube, [], ["time", "space"]).observations[0].values
        .population.value,
    ).toBe(130);
    expect(() => aggregateCube(cube, [], ["time", "time"])).toThrow();
    expect(() => aggregateCube(cube, [], ["time"])).toThrow();
  });
  it("preserves selected observation timing across spatial then temporal aggregation", () => {
    const v = aggregateCube(mixed(), [], ["space", "time"]).observations[0]
      .values.population;
    expect(v.contributors).toHaveLength(2);
    expect(
      v.contributors.every(
        (p) =>
          p.observationTime?.kind === "instant" &&
          p.observationTime.at === "2024-07-01T00:00:00.000Z",
      ),
    ).toBe(true);
  });
  it("sums interval totals for adjacent but not overlapping intervals", () => {
    const adjacent = build(
      [
        { date: "2023", value: "2" },
        { date: "2024", value: "3" },
      ],
      flow,
      "year",
      false,
      { kind: "calendarPeriod", dimensionId: "time" },
    );
    expect(
      aggregateCube(adjacent, []).observations[0].values.births.value,
    ).toBe(5);
    const overlap = build(
      [
        {
          date: "2023",
          value: "2",
          start: "2023-01-01T00:00:00Z",
          end: "2024-06-01T00:00:00Z",
        },
        {
          date: "2024",
          value: "3",
          start: "2024-01-01T00:00:00Z",
          end: "2025-01-01T00:00:00Z",
        },
      ],
      flow,
      "year",
      false,
      { kind: "interval", startField: "start", endField: "end" },
    );
    expect(() => aggregateCube(overlap, [])).toThrow(
      "Overlapping interval totals",
    );
    expect(() => aggregateCube(series(["2", "3"], flow), [])).toThrow(
      "interval provenance",
    );
  });
  it("represents elapsed duration as numeric measure with explicit unit", () => {
    const duration: MeasureDefinition = {
      id: "elapsed",
      name: "Elapsed",
      unit: "seconds",
      aggregation: "sum",
      temporalObservation: "duration",
      aggregationByDimension: { time: "sum" },
    };
    const result = aggregateCube(series(["45", "12"], duration), []);
    expect(result.measures[0].unit).toBe("seconds");
    expect(result.observations[0].values.elapsed.value).toBe(57);
  });
  it("coarsens months to quarters then year using interval totals", () => {
    const cube = build(
      [
        { date: "2024-01", value: "2" },
        { date: "2024-02", value: "3" },
        { date: "2024-04", value: "4" },
      ],
      flow,
      "month",
      false,
      { kind: "calendarPeriod", dimensionId: "time" },
    );
    const quarter = rollupTemporalCube(cube, "time", "quarter");
    expect(quarter.dimensions[0].temporalGranularity).toBe("quarter");
    expect(quarter.observations.map((r) => r.values.births.value)).toEqual([
      5, 4,
    ]);
    const annual = rollupTemporalCube(quarter, "time", "year");
    expect(annual.observations[0].values.births.value).toBe(9);
    expect(annual.observations[0].values.births.contributors).toHaveLength(3);
  });
  it("preserves legacy reducer output without axis metadata", () => {
    const measure: MeasureDefinition = {
      id: "legacy",
      name: "Legacy",
      unit: "people",
      aggregation: "sum",
    };
    const result = aggregateCube(series(["1", "2"], measure), []);
    expect(result.observations[0].values.legacy.state).toEqual({
      sum: 3,
      count: 2,
    });
  });
});

describe("query planner and execution", () => {
  it("uses reduction order end to end", async () => {
    const cube = mixed();
    const base: QuerySpec = {
      version: 1,
      dimensions: [],
      measures: ["population"],
    };
    await expect(query(cube, base)).rejects.toThrow("explicit reduction order");
    const a = await query(cube, { ...base, reductionOrder: ["space", "time"] });
    const b = await query(cube, { ...base, reductionOrder: ["time", "space"] });
    expect(a.observations[0].values.population?.value).toBe(110);
    expect(b.observations[0].values.population?.value).toBe(130);
  });
  it("plans calendar rollup and preserves original timing", async () => {
    const cube = build(
      [
        { date: "2024-01", value: "3" },
        { date: "2024-02", value: "4" },
      ],
      flow,
      "month",
      false,
      { kind: "calendarPeriod", dimensionId: "time" },
    );
    const q: QuerySpec = {
      version: 1,
      dimensions: ["time"],
      measures: ["births"],
      temporalRollups: [{ dimensionId: "time", to: "year" }],
    };
    const plan = planQuery(q, { sources: [describeQuerySource(cube)] });
    expect(plan.steps).toContain("temporal-rollup");
    expect(
      planSourcePushdown(plan, plan.sources[0], {
        aggregate: true,
        filter: true,
        project: true,
      }),
    ).toBeUndefined();
    const result = await query(cube, q);
    expect(result.dimensions[0].temporalGranularity).toBe("year");
    expect(result.observations[0].coordinate.members[0].id).toBe("year:2024");
    expect(result.observations[0].values.births?.value).toBe(7);
    const value = result.observations[0].values.births;
    expect(
      value && "contributors" in value
        ? value.contributors.map((p) => p.observationTime?.kind)
        : [],
    ).toEqual(["interval", "interval"]);
  });
  it("rejects unknown or invalid rollup and global override", async () => {
    const cube = mixed();
    const base: QuerySpec = {
      version: 1,
      dimensions: ["time"],
      measures: ["population"],
    };
    await expect(
      query(cube, {
        ...base,
        temporalRollups: [{ dimensionId: "time", to: "day" }],
      }),
    ).rejects.toThrow();
    await expect(
      query(cube, {
        ...base,
        aggregationOverrides: [{ measureId: "population", operator: "sum" }],
      }),
    ).rejects.toThrow();
    expect(() =>
      validateQuery({ ...base, reductionOrder: ["space", "space"] }),
    ).toThrow();
    expect(() =>
      validateQuery({
        ...base,
        temporalRollups: [{ dimensionId: "time", to: "week" }],
      }),
    ).toThrow();
    expect(() =>
      validateQuery({
        ...base,
        temporalRollups: [
          { dimensionId: "time", to: "year" },
          { dimensionId: "time", to: "month" },
        ],
      }),
    ).toThrow();
  });
  it("rejects stale provider axis policies before data loading", async () => {
    const cube = mixed();
    const provider = createInMemoryProvider([cube]);
    const plan = planQuery(
      { version: 1, dimensions: ["space", "time"], measures: ["population"] },
      { sources: provider.sources },
    );
    const altered = { ...cube, measures: [stock("first")] };
    await expect(
      executeQuery(plan, { provider: createInMemoryProvider([altered]) }),
    ).rejects.toThrow();
  });
});
