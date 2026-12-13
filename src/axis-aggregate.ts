import { guardNumericReduction } from "./numeric-dimension";
import type {
  AggregatedCube,
  AggregatedMeasureValue,
  AggregatedObservation,
  CanonicalCube,
  Coordinate,
  Dimension,
  MeasureDefinition,
  MeasureProvenance,
  Member,
} from "./types";
import { assertBound, getUdcLimits, UdcError } from "./limits";
import { getCellKey } from "./coordinate";
import {
  axisOperator,
  coarsenPeriod,
  isOrderedOperator,
  normalizeInstant,
  validateMeasureSemantics,
} from "./observation-time";
import { validatePeriod } from "./temporal";
import type { TemporalGranularity } from "./types";

type Input = CanonicalCube | AggregatedCube;
type Row = Input["observations"][number];
const fail = (message: string): never => {
  throw new UdcError("INCOMPATIBLE", message);
};
const cmp = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
export function hasAxisSemantics(
  measures: readonly MeasureDefinition[],
): boolean {
  return measures.some(
    (m) =>
      m.aggregationByDimension !== undefined ||
      m.temporalObservation !== undefined,
  );
}
/** Resolve a complete permutation of dropped axes; order matters even if one
 * particular dataset happens to yield equal results. Legacy homogeneous
 * reductions continue to use the original reducer. */
export function validateReductionOrder(
  dimensions: readonly Dimension[],
  measures: readonly MeasureDefinition[],
  retained: readonly string[],
  requested?: readonly string[],
): string[] {
  const ids = dimensions.map((d) => d.id);
  if (
    new Set(ids).size !== ids.length ||
    new Set(retained).size !== retained.length ||
    retained.some((id) => !ids.includes(id))
  )
    return fail("Invalid reduction dimensions");
  const dropped = dimensions.filter((d) => !retained.includes(d.id));
  for (const m of measures) validateMeasureSemantics(m, dimensions);
  if (requested !== undefined) {
    if (
      requested.length !== dropped.length ||
      new Set(requested).size !== requested.length ||
      requested.some((id) => !dropped.some((d) => d.id === id))
    )
      return fail("Reduction order must list each dropped axis exactly once");
    return [...requested];
  }
  if (
    dropped.length > 1 &&
    measures.some((m) => {
      const ops = dropped.map((d) => axisOperator(m, d));
      return new Set(ops).size > 1 || ops.some(isOrderedOperator);
    })
  )
    return fail("Mixed axis aggregation requires explicit reduction order");
  return dropped.map((d) => d.id).sort(cmp);
}
function provenance(
  input: Row["values"][string],
): readonly MeasureProvenance[] {
  return "contributors" in input ? input.contributors : [input.provenance];
}
function checkIntervals(
  rows: readonly Row[],
  id: string,
  axis: Dimension,
): void {
  // Called for one reduced series at a time. Other coordinates remain fixed.
  const intervals = rows
    .flatMap((row) => {
      const value = row.values[id];
      if (!value) return fail("Missing measure value");
      if (value.value === null) return [];
      const entries = provenance(value).map((p) => {
        const t = p.observationTime;
        if (!t || t.kind !== "interval")
          return fail("Interval total needs interval provenance");
        const start = normalizeInstant(t.start),
          end = normalizeInstant(t.end);
        if (start >= end) return fail("Invalid observation interval");
        // Other axes may already have been reduced. Identical temporal intervals
        // are allowed within that prior spatial reduction, not across time cells.
        return {
          start,
          end,
          row: row.coordinate.members.find((m) => m.dimensionId === axis.id)!
            .id,
        };
      });
      return [...new Map(entries.map((e) => [JSON.stringify(e), e])).values()];
    })
    .sort((a, b) => cmp(a.start, b.start) || cmp(a.end, b.end));
  for (let i = 1; i < intervals.length; i++) {
    if (intervals[i].start < intervals[i - 1].end)
      fail("Overlapping interval totals cannot be summed");
  }
}
function reduceValue(
  rows: readonly Row[],
  m: MeasureDefinition,
  axis: Dimension,
): AggregatedMeasureValue {
  const operator = axisOperator(m, axis);
  if (operator === "count")
    return fail("Count is not supported in staged axis reductions");
  if (
    axis.temporalGranularity &&
    operator === "sum" &&
    m.temporalObservation === "intervalTotal"
  )
    checkIntervals(rows, m.id, axis);
  if (operator === "none" && rows.length > 1)
    return fail("Non-additive measure cannot roll up");
  const entries = rows.map((row) => {
    const input = row.values[m.id];
    if (!input || (input.value !== null && !Number.isFinite(input.value)))
      return fail("Invalid measure value");
    const member = row.coordinate.members.find(
      (member) => member.dimensionId === axis.id,
    );
    if (!member) return fail("Missing reduction axis");
    if (axis.temporalGranularity)
      validatePeriod(member.id, axis.temporalGranularity);
    return { input, period: member.id };
  });
  let selectedPeriod: string | undefined;
  if (isOrderedOperator(operator)) {
    const eligible = entries.filter(
      (e) => !operator.endsWith("NonEmpty") || e.input.value !== null,
    );
    eligible.sort((a, b) => cmp(a.period, b.period));
    const pick = operator.startsWith("first") ? eligible[0] : eligible.at(-1);
    const value = pick?.input.value ?? null;
    selectedPeriod = pick?.period;
    const contributors = pick
      ? [...provenance(pick.input)]
      : entries.flatMap((e) => provenance(e.input));
    assertBound(contributors.length, getUdcLimits().rows, "aggregate lineage");
    return {
      value,
      state: {
        sum: value ?? 0,
        count: value === null ? 0 : 1,
        operator,
        ...(selectedPeriod ? { selectedPeriod } : {}),
      },
      contributors,
    };
  }
  let sum = 0,
    count = 0,
    extremum: number | null = null;
  const isExtremum = operator === "min" || operator === "max";
  const contributors: MeasureProvenance[] = [];
  for (const { input } of entries) {
    contributors.push(...provenance(input));
    const prior =
      "state" in input && input.state.operator === operator
        ? input.state
        : undefined;
    if (input.value === null) continue;
    const n = prior?.count ?? 1;
    const amount = prior?.sum ?? input.value;
    if (!Number.isSafeInteger(n) || n < 1 || !Number.isFinite(amount))
      return fail("Invalid aggregate state");
    count += n;
    if (isExtremum)
      extremum =
        extremum === null
          ? input.value
          : operator === "min"
            ? Math.min(extremum, input.value)
            : Math.max(extremum, input.value);
    else sum += amount;
  }
  assertBound(contributors.length, getUdcLimits().rows, "aggregate lineage");
  if (!Number.isFinite(sum) || !Number.isSafeInteger(count))
    throw new UdcError("LIMIT", "Aggregate overflow");
  const value =
    count === 0
      ? null
      : isExtremum
        ? extremum
        : operator === "average"
          ? sum / count
          : sum;
  return {
    value,
    state: {
      sum: isExtremum ? 0 : sum,
      count,
      operator,
      ...(isExtremum ? { extremum } : {}),
    },
    contributors,
  };
}
function reduceAxis(
  cube: Input,
  axis: Dimension,
  to?: TemporalGranularity,
): AggregatedCube {
  assertBound(
    cube.observations.length,
    getUdcLimits().rows,
    "input observations",
  );
  const groups = new Map<
    string,
    { coordinate: Coordinate<Member>; rows: Row[] }
  >();
  const seen = new Set<string>();
  for (const row of [...cube.observations].sort((a, b) =>
    cmp(a.cellKey, b.cellKey),
  )) {
    if (getCellKey(row.coordinate) !== row.cellKey || seen.has(row.cellKey))
      return fail("Invalid or duplicate coordinate");
    seen.add(row.cellKey);
    if (
      row.coordinate.members.length !== cube.dimensions.length ||
      cube.dimensions.some(
        (d) => !row.coordinate.members.some((m) => m.dimensionId === d.id),
      )
    )
      return fail("Input grain mismatch");
    const coordinate = {
      members: row.coordinate.members.flatMap((m) =>
        m.dimensionId !== axis.id
          ? [m]
          : to
            ? [{ ...m, id: coarsenPeriod(m.id, axis.temporalGranularity!, to) }]
            : [],
      ),
    };
    const key = getCellKey(coordinate);
    if (!groups.has(key)) groups.set(key, { coordinate, rows: [] });
    groups.get(key)!.rows.push(row);
  }
  const observations: AggregatedObservation[] = [];
  for (const [cellKey, group] of groups) {
    observations.push({
      cellKey,
      coordinate: group.coordinate,
      values: Object.fromEntries(
        cube.measures.map((m) => [m.id, reduceValue(group.rows, m, axis)]),
      ),
    });
  }
  assertBound(
    observations.length,
    getUdcLimits().outputObservations,
    "aggregated observations",
  );
  const measures = cube.measures.map((m) => {
    if (to || !m.aggregationByDimension) return m;
    const policies = Object.fromEntries(
      Object.entries(m.aggregationByDimension).filter(([id]) => id !== axis.id),
    );
    return { ...m, aggregationByDimension: policies };
  });
  return {
    ...cube,
    stage: "aggregated",
    measures,
    dimensions: cube.dimensions.flatMap((d) =>
      d.id !== axis.id ? [d] : to ? [{ ...d, temporalGranularity: to }] : [],
    ),
    observations: observations.sort((a, b) => cmp(a.cellKey, b.cellKey)),
  };
}
export function aggregateByAxes(
  cube: Input,
  retained: readonly string[],
  order?: readonly string[],
): AggregatedCube {
  if (!cube || (cube.stage !== "canonical" && cube.stage !== "aggregated"))
    return fail("Expected dense canonical input");
  guardNumericReduction(cube, retained);
  const axes = validateReductionOrder(
    cube.dimensions,
    cube.measures,
    retained,
    order,
  );
  if (!axes.length) {
    if (cube.stage === "aggregated") return cube;
    return {
      ...cube,
      stage: "aggregated",
      observations: cube.observations.map((r) => ({
        ...r,
        values: Object.fromEntries(
          cube.measures.map((m) => {
            const input = r.values[m.id],
              value = input.value;
            return [
              m.id,
              {
                value,
                state: { sum: value ?? 0, count: value === null ? 0 : 1 },
                contributors: [input.provenance],
              },
            ];
          }),
        ),
      })),
    };
  }
  let result: Input = cube;
  for (const id of axes)
    result = reduceAxis(
      result,
      result.dimensions.find((d) => d.id === id)!,
    );
  return result as AggregatedCube;
}
/** Explicit calendar-aligned coarsening; never interpolates or changes the source observation timing. */
export function rollupTemporalCube(
  cube: Input,
  dimensionId: string,
  to: TemporalGranularity,
): AggregatedCube {
  if (!cube || (cube.stage !== "canonical" && cube.stage !== "aggregated"))
    return fail("Expected dense canonical input");
  const axis = cube.dimensions.find((d) => d.id === dimensionId);
  if (!axis?.temporalGranularity)
    return fail("Calendar rollup requires native temporal dimension");
  for (const m of cube.measures) {
    validateMeasureSemantics(m, cube.dimensions);
    if (!m.aggregationByDimension?.[dimensionId])
      return fail("Calendar rollup requires explicit axis policy");
    if (axisOperator(m, axis) === "count")
      return fail("Count is not supported in calendar rollup");
  }
  // Validate the requested transition even for an empty input.
  const sample = {
    year: "year:2024",
    quarter: "quarter:2024-Q1",
    month: "month:2024-01",
    day: "day:2024-01-01",
  }[axis.temporalGranularity];
  coarsenPeriod(sample, axis.temporalGranularity, to);
  return reduceAxis(cube, axis, to);
}
