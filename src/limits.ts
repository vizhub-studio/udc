export const UDC_LIMITS = {
  // At least one selected measure per source; the column budget also applies.
  cubes: 100,
  integrationInputRows: 100_000,
  integrationInputValues: 1_000_000,
  rows: 10_000,
  columns: 100,
  outputObservations: 10_000,
  calculatedMeasures: 100,
  calculationExpressionNodes: 1_000,
  calculationWork: 10_000_000,
  calculationContributors: 1_000_000,
  coverageDatasets: 1_000,
  coverageContributions: 100_000,
  coverageOutputCoordinates: 20_000,
} as const;
export type UdcErrorCode =
  | "INVALID"
  | "LIMIT"
  | "DUPLICATE"
  | "UNRESOLVED"
  | "CONFLICT"
  | "INCOMPATIBLE";
export class UdcError extends Error {
  constructor(
    readonly code: UdcErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "UdcError";
  }
}
/** Resource budgets, named like the default `UDC_LIMITS`. */
export type UdcLimits = { readonly [K in keyof typeof UDC_LIMITS]: number };
let activeLimits: UdcLimits = UDC_LIMITS;
/** The budgets in force right now: `UDC_LIMITS` unless a scope overrides them. */
export function getUdcLimits(): UdcLimits {
  return activeLimits;
}
/**
 * Validate budget overrides and merge them over the budgets in force.
 * Each value must be a positive safe integer or positive infinity;
 * unknown names are rejected. Infinity disables the corresponding ceiling.
 * Raising a budget is a host decision about its own memory and time.
 */
export function resolveUdcLimits(
  overrides: Partial<UdcLimits> | undefined,
): UdcLimits {
  if (overrides === undefined) return activeLimits;
  if (!overrides || typeof overrides !== "object" || Array.isArray(overrides))
    throw new UdcError("INVALID", "Invalid limits");
  const resolved: Record<string, number> = { ...activeLimits };
  for (const [key, value] of Object.entries(overrides)) {
    if (!Object.hasOwn(UDC_LIMITS, key))
      throw new UdcError("INVALID", "Unknown limit: " + key);
    if (value === undefined) continue;
    if (value !== Infinity && (!Number.isSafeInteger(value) || value < 1))
      throw new UdcError("INVALID", "Invalid limit: " + key);
    resolved[key] = value;
  }
  return Object.freeze(resolved) as UdcLimits;
}
/**
 * Run synchronous work under overridden budgets, then restore the previous
 * ones, even on error. JavaScript cannot interleave other work inside a
 * synchronous call, so concurrent requests with different budgets stay
 * isolated. The callback must not return a promise: work after its first
 * `await` would run outside the scope. For queries, pass
 * `QueryInputs.limits` to `executeQuery` instead.
 */
export function withUdcLimits<T>(
  overrides: Partial<UdcLimits> | undefined,
  fn: () => T,
): T {
  const previous = activeLimits;
  activeLimits = resolveUdcLimits(overrides);
  let result: T;
  try {
    result = fn();
  } finally {
    activeLimits = previous;
  }
  if (
    result &&
    (typeof result === "object" || typeof result === "function") &&
    typeof (result as { then?: unknown }).then === "function"
  )
    throw new UdcError(
      "INVALID",
      "withUdcLimits requires a synchronous callback; use QueryInputs.limits for executeQuery",
    );
  return result;
}
export function assertId(value: string, label = "identifier"): void {
  if (
    typeof value !== "string" ||
    !/^[A-Za-z0-9][A-Za-z0-9:._/-]{0,127}$/.test(value)
  ) {
    throw new UdcError("INVALID", "Invalid " + label);
  }
}
/**
 * Canonical member IDs accept Unicode letters, numbers and combining marks.
 * Keep the existing ASCII separators and 128 UTF-16 code-unit budget.
 * Preserve exact identity: no transliteration, case folding or normalization.
 * Resource, dimension, measure and revision IDs still use assertId.
 */
export function assertMemberId(
  value: unknown,
  label = "member",
): asserts value is string {
  if (
    typeof value !== "string" ||
    value.length > 128 ||
    !/^[\p{L}\p{N}]/u.test(value) ||
    /[^\p{L}\p{N}\p{M}:._/-]/u.test(value)
  )
    throw new UdcError("INVALID", "Invalid " + label);
}
/**
 * Units are bounded, case-sensitive labels, not semantic identifiers.
 * Preserve the exact spelling (no normalization or implicit conversion).
 */
export function assertUnit(
  value: unknown,
  label = "unit",
): asserts value is string {
  if (
    typeof value !== "string" ||
    !value.trim() ||
    value.trim() !== value ||
    value.length > 128 ||
    [...value].some((char) => {
      const code = char.charCodeAt(0);
      return code < 32 || (code >= 127 && code <= 159);
    })
  )
    throw new UdcError("INVALID", "Invalid " + label);
}
/** Longest accepted physical column header, in UTF-16 code units. */
const MAX_FIELD_NAME_LENGTH = 512;
/**
 * A mapped `field` is a physical column header exactly as the data publisher
 * wrote it, not an identifier: "FIPS Code" and "Percent of adults, 2018-22"
 * are ordinary headers. Require only what keeps rows safe to key by header: a
 * non-blank string of bounded length without control characters, and not the
 * prototype accessor `__proto__`. Identifiers keep the stricter assertId.
 */
export function assertFieldName(value: string, label = "field"): void {
  if (
    typeof value !== "string" ||
    !value.trim() ||
    value.length > MAX_FIELD_NAME_LENGTH ||
    value === "__proto__" ||
    [...value].some((char) => {
      const code = char.charCodeAt(0);
      return code < 32 || code === 127;
    })
  )
    throw new UdcError("INVALID", "Invalid " + label);
}
export function assertBound(value: number, max: number, label: string): void {
  if (!Number.isSafeInteger(value) || value < 0)
    throw new UdcError("INVALID", "Invalid " + label);
  if (value > max) throw new UdcError("LIMIT", label + " limit exceeded");
}
