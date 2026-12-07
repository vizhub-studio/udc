import { assertId, assertUnit, UdcError } from "./limits";
import type {
  Dimension,
  NumericMapping,
  NumericMemberRef,
  Member,
} from "./types";

const fail = (message: string): never => {
  throw new UdcError("INVALID", message);
};
const decimal = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;

export function validateNumericMapping(mapping: NumericMapping): void {
  if (!mapping || typeof mapping !== "object") fail("Invalid numeric mapping");
  assertUnit(mapping.unit, "numeric coordinate unit");
}
export function parseNumericCoordinate(code: string): number {
  if (
    typeof code !== "string" ||
    code.length > 256 ||
    Array.from(code).some(
      (char) => char.charCodeAt(0) < 32 || char.charCodeAt(0) === 127,
    ) ||
    !decimal.test(code.trim())
  )
    return fail("Invalid numeric coordinate");
  const value = Number(code.trim());
  if (
    !Number.isFinite(value) ||
    (Number.isInteger(value) && !Number.isSafeInteger(value))
  )
    return fail("Numeric coordinate outside supported precision");
  if (value === 0 && /[1-9]/.test(code.trim().split(/[eE]/)[0]))
    return fail("Numeric coordinate underflow");
  return value === 0 ? 0 : value;
}
/** Stable finite binary64 identity; exponent plus signs are removed for assertId. */
export function numericMemberId(value: number): string {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    (Number.isInteger(value) && !Number.isSafeInteger(value))
  )
    return fail("Invalid numeric coordinate value");
  return "number:" + String(value === 0 ? 0 : value).replace("+", "");
}
export function numericValueFromId(id: string): number {
  if (typeof id !== "string" || !id.startsWith("number:"))
    return fail("Invalid canonical numeric member");
  const value = parseNumericCoordinate(id.slice(7));
  if (numericMemberId(value) !== id) return fail("Noncanonical numeric member");
  return value;
}
export function numericRef(
  dimensionId: string,
  code: string,
  mapping: NumericMapping,
): NumericMemberRef {
  assertId(dimensionId, "dimension");
  validateNumericMapping(mapping);
  return {
    kind: "numeric",
    dimensionId,
    code,
    value: parseNumericCoordinate(code),
    numeric: { unit: mapping.unit },
  };
}
export function validateNumericRef(ref: NumericMemberRef): void {
  validateNumericMapping(ref.numeric);
  if (parseNumericCoordinate(ref.code) !== ref.value)
    fail("Numeric source value does not match parsed coordinate");
  numericMemberId(ref.value);
}
export function validateNumericDimension(dimension: Dimension): void {
  if (dimension.numericUnit !== undefined) {
    assertUnit(dimension.numericUnit, "numeric coordinate unit");
    if (dimension.temporalGranularity !== undefined)
      fail("Numeric and temporal representations are exclusive");
  }
}
export function compareNumericIds(a: string, b: string): number {
  const left = numericValueFromId(a),
    right = numericValueFromId(b);
  return left < right ? -1 : left > right ? 1 : 0;
}
/** First release permits dropping a numeric axis only after selecting one value.
 * This is intentionally stricter than a general quantitative roll-up policy. */
export function guardNumericReduction(
  cube: {
    dimensions: readonly Dimension[];
    observations: readonly { coordinate: { members: readonly Member[] } }[];
  },
  retained: readonly string[],
): void {
  for (const axis of cube.dimensions) {
    validateNumericDimension(axis);
    if (axis.numericUnit === undefined) continue;
    const values = new Set<string>();
    for (const row of cube.observations) {
      const member = row.coordinate.members.find(
        (m) => m.dimensionId === axis.id,
      );
      if (!member) return fail("Missing numeric axis");
      numericValueFromId(member.id);
      values.add(member.id);
    }
    if (!retained.includes(axis.id) && values.size > 1)
      throw new UdcError(
        "INCOMPATIBLE",
        "Numeric axis reduction requires selecting one coordinate",
      );
  }
}
