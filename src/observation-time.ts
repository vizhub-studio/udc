import type {
  AxisAggregation,
  Dimension,
  MeasureDefinition,
  ObservationTime,
  ObservationTimeMapping,
  SourceMemberRef,
  TemporalGranularity,
} from "./types";
import { assertFieldName, assertId, UdcError } from "./limits";
import { canonicalPeriod, validatePeriod } from "./temporal";

const fail = (message: string): never => {
  throw new UdcError("INVALID", message);
};
const incompatible = (message: string): never => {
  throw new UdcError("INCOMPATIBLE", message);
};
const kinds = [
  "stock",
  "intervalTotal",
  "intervalAverage",
  "duration",
  "ratio",
];
export const axisOperators: readonly AxisAggregation[] = [
  "sum",
  "average",
  "min",
  "max",
  "none",
  "first",
  "last",
  "firstNonEmpty",
  "lastNonEmpty",
];
export function isOrderedOperator(op: string): boolean {
  return ["first", "last", "firstNonEmpty", "lastNonEmpty"].includes(op);
}
export function validateMeasureSemantics(
  measure: MeasureDefinition,
  dimensions: readonly Dimension[],
): void {
  if (
    measure.temporalObservation !== undefined &&
    !kinds.includes(measure.temporalObservation)
  )
    fail("Invalid temporal observation kind");
  if (measure.aggregationByDimension === undefined) return;
  const policies = measure.aggregationByDimension;
  if (
    !policies ||
    typeof policies !== "object" ||
    Array.isArray(policies) ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(policies))
  )
    fail("Invalid axis aggregation policies");
  if (measure.aggregation === "count")
    fail("Count cannot have axis aggregation policies");
  for (const [axis, operator] of Object.entries(policies)) {
    assertId(axis, "aggregation dimension");
    const dimension = dimensions.find((d) => d.id === axis);
    if (!dimension || !axisOperators.includes(operator))
      fail("Invalid axis aggregation policy");
    if (isOrderedOperator(operator) && !dimension?.temporalGranularity)
      fail("Ordered aggregation requires native temporal dimension");
    if (
      dimension?.temporalGranularity &&
      operator === "sum" &&
      ["stock", "intervalAverage", "ratio"].includes(
        measure.temporalObservation ?? "",
      )
    )
      fail("Temporal observation is not additive over time");
  }
}
/** Strict canonical UTC instant, millisecond precision. Date-only is not an instant. */
export function normalizeInstant(value: string): string {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(value)
  )
    return fail("Expected UTC ISO instant");
  const parts = value.replace(/Z$/, "").split(".");
  const expected = parts[0] + "." + (parts[1] ?? "").padEnd(3, "0") + "Z";
  const date = new Date(value);
  if (
    !Number.isFinite(date.valueOf()) ||
    date.toISOString() !== expected ||
    value.startsWith("0000")
  )
    return fail("Invalid UTC instant");
  return expected;
}
function startDate(year: number, month: number, day: number): Date {
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(0, 0, 0, 0);
  return date;
}
/** Calendar period is a half-open Gregorian UTC interval, not an instant. */
export function periodInterval(
  period: string,
  grain: TemporalGranularity,
): ObservationTime & { kind: "interval" } {
  validatePeriod(period, grain);
  const token = period.split(":")[1];
  const year = Number(token.slice(0, 4));
  const month =
    grain === "quarter"
      ? (Number(token.slice(-1)) - 1) * 3 + 1
      : grain === "month" || grain === "day"
        ? Number(token.slice(5, 7))
        : 1;
  const day = grain === "day" ? Number(token.slice(8, 10)) : 1;
  const start = startDate(year, month, day);
  const end =
    grain === "year"
      ? startDate(year + 1, 1, 1)
      : grain === "quarter"
        ? startDate(year, month + 3, 1)
        : grain === "month"
          ? startDate(year, month + 1, 1)
          : startDate(year, month, day + 1);
  return {
    kind: "interval",
    start: normalizeInstant(start.toISOString()),
    end: normalizeInstant(end.toISOString()),
    referenceSystem: "gregorian-utc",
  };
}
const grains: readonly TemporalGranularity[] = [
  "day",
  "month",
  "quarter",
  "year",
];
export function coarsenPeriod(
  period: string,
  from: TemporalGranularity,
  to: TemporalGranularity,
): string {
  if (
    grains.indexOf(to) <= grains.indexOf(from) ||
    !grains.includes(from) ||
    !grains.includes(to)
  )
    return incompatible("Temporal rollup must coarsen a calendar grain");
  const interval = periodInterval(period, from);
  const date = new Date(interval.start),
    month = date.getUTCMonth() + 1;
  return canonicalPeriod(to, {
    year: date.getUTCFullYear(),
    month,
    day: date.getUTCDate(),
    quarter: Math.ceil(month / 3),
  });
}
/** Validate the month/day in a leap year; validate the actual year at resolution. */
function validateCalendarInstantDate(month: number, day: number): void {
  canonicalPeriod("day", { year: 2000, month, day });
}
export function observationTimeFields(
  mapping: ObservationTimeMapping,
  dimensions: readonly Dimension[],
): string[] {
  if (!mapping || typeof mapping !== "object")
    return fail("Invalid observation time mapping");
  if (mapping.kind === "calendarInstant") {
    assertId(mapping.dimensionId, "observation dimension");
    if (
      !dimensions.some(
        (d) => d.id === mapping.dimensionId && d.temporalGranularity === "year",
      )
    )
      fail("Calendar instant requires native annual dimension");
    validateCalendarInstantDate(mapping.month, mapping.day);
    return [];
  }
  if (mapping.kind === "calendarPeriod") {
    if (
      !dimensions.some(
        (d) => d.id === mapping.dimensionId && d.temporalGranularity,
      )
    )
      fail("Observation period requires native temporal dimension");
    return [];
  }
  if (mapping.kind === "instant") {
    assertFieldName(mapping.field, "instant field");
    return [mapping.field];
  }
  if (mapping.kind === "interval") {
    assertFieldName(mapping.startField, "interval start field");
    assertFieldName(mapping.endField, "interval end field");
    if (mapping.startField === mapping.endField)
      fail("Interval needs distinct fields");
    return [mapping.startField, mapping.endField];
  }
  return fail("Invalid observation time mapping");
}
export function resolveObservationTime(
  mapping: ObservationTimeMapping,
  row: Record<string, string>,
  members: readonly SourceMemberRef[],
): ObservationTime {
  if (mapping.kind === "calendarInstant") {
    const member = members.find((m) => m.dimensionId === mapping.dimensionId);
    if (
      !member ||
      member.kind !== "temporal" ||
      member.temporal.granularity !== "year"
    )
      return fail("Missing annual observation calendar member");
    validatePeriod(member.period, "year");
    const year = Number(member.period.slice("year:".length));
    const date = canonicalPeriod("day", {
      year,
      month: mapping.month,
      day: mapping.day,
    });
    return {
      kind: "instant",
      at: normalizeInstant(date.slice("day:".length) + "T00:00:00Z"),
      referenceSystem: "gregorian-utc",
    };
  }
  if (mapping.kind === "calendarPeriod") {
    const member = members.find((m) => m.dimensionId === mapping.dimensionId);
    if (!member || member.kind !== "temporal")
      return fail("Missing observation calendar period");
    return periodInterval(member.period, member.temporal.granularity);
  }
  const read = (field: string) => {
    if (!Object.hasOwn(row, field))
      return fail("Missing observation time field");
    return normalizeInstant(row[field]);
  };
  if (mapping.kind === "instant")
    return {
      kind: "instant",
      at: read(mapping.field),
      referenceSystem: "gregorian-utc",
    };
  const start = read(mapping.startField),
    end = read(mapping.endField);
  if (start >= end)
    return fail("Observation interval must have positive extent");
  return { kind: "interval", start, end, referenceSystem: "gregorian-utc" };
}
export function validateObservationMapping(
  measure: MeasureDefinition,
  mapping: ObservationTimeMapping,
): void {
  const instant =
    mapping.kind === "instant" || mapping.kind === "calendarInstant";
  if (measure.temporalObservation === "stock" && !instant)
    fail("Stock observation requires instant timing");
  if (
    (measure.temporalObservation === "intervalTotal" ||
      measure.temporalObservation === "intervalAverage") &&
    instant
  )
    fail("Interval observation requires interval timing");
}

/** Default temporal protection applies even when no explicit policy was declared. */
export function axisOperator(
  measure: MeasureDefinition,
  dimension: Dimension,
): AxisAggregation | "count" {
  const explicit =
    measure.aggregationByDimension &&
    Object.hasOwn(measure.aggregationByDimension, dimension.id)
      ? measure.aggregationByDimension[dimension.id]
      : undefined;
  if (explicit !== undefined) return explicit;
  if (
    dimension.temporalGranularity &&
    measure.temporalObservation !== undefined
  ) {
    if (
      measure.temporalObservation === "stock" ||
      measure.temporalObservation === "intervalAverage" ||
      measure.temporalObservation === "ratio"
    )
      return "none";
  }
  return measure.aggregation;
}
