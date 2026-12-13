import {
  numericRef,
  validateNumericMapping,
  validateNumericDimension,
} from "./numeric-dimension";
import { getUdcLimits, UdcError, assertBound, assertId } from "./limits";
import type {
  ConstantTemporalDimensionMapping,
  DimensionFieldMapping,
  SourceMemberRef,
  TemporalGranularity,
  TemporalMapping,
  TemporalMemberRef,
} from "./types";
import { codedRef } from "./coordinate";

/** A trusted, synchronous host adapter. Fields must represent Gregorian calendar
 * values, not a date silently normalized by the parser. Return null on failure. */
export interface CalendarFields {
  year: number;
  month?: number;
  day?: number;
  quarter?: number;
}
export type TemporalParser = (
  value: string,
  mapping: Readonly<TemporalMapping>,
) => CalendarFields | null;
export interface TemporalOptions {
  temporalParser?: TemporalParser;
}
const fail = (message: string): never => {
  throw new UdcError("INVALID", message);
};
const hasControl = (value: string): boolean =>
  Array.from(value).some((char) => char.charCodeAt(0) < 32);

export const temporalGranularities: readonly TemporalGranularity[] = [
  "year",
  "quarter",
  "month",
  "day",
];
export function validateTemporalMapping(mapping: TemporalMapping): void {
  if (
    !mapping ||
    !temporalGranularities.includes(mapping.granularity) ||
    (mapping.version !== undefined && mapping.version !== 1) ||
    typeof mapping.format !== "string" ||
    !mapping.format.length ||
    mapping.format.length > 128 ||
    hasControl(mapping.format)
  ) {
    fail("Invalid temporal mapping");
  }
  if (
    mapping.locale !== undefined &&
    (typeof mapping.locale !== "string" ||
      !/^[A-Za-z0-9-]{1,64}$/.test(mapping.locale))
  )
    fail("Invalid temporal locale");
  const directives: string[] = [];
  for (let i = 0; i < mapping.format.length; i++) {
    if (mapping.format[i] !== "%") continue;
    const token = mapping.format[++i];
    if (!token || !"YqmbBd%".includes(token))
      fail("Unsupported temporal directive");
    if (token !== "%") directives.push("mbB".includes(token) ? "m" : token);
  }
  const expected = { year: "Y", quarter: "Yq", month: "Ym", day: "Ydm" }[
    mapping.granularity
  ];
  if (directives.sort().join("") !== expected)
    fail("Format does not match temporal granularity");
}
const integer = (
  n: number | undefined,
  min: number,
  max: number,
): n is number =>
  typeof n === "number" && Number.isInteger(n) && n >= min && n <= max;
const pad = (n: number, width = 2) => String(n).padStart(width, "0");
export function canonicalPeriod(
  grain: TemporalGranularity,
  fields: CalendarFields,
): string {
  if (!fields || !integer(fields.year, 1, 9999))
    return fail("Invalid temporal year");
  const y = pad(fields.year, 4);
  if (grain === "year") return "year:" + y;
  if (grain === "quarter") {
    if (!integer(fields.quarter, 1, 4)) return fail("Invalid temporal quarter");
    return "quarter:" + y + "-Q" + fields.quarter;
  }
  if (!integer(fields.month, 1, 12)) return fail("Invalid temporal month");
  const m = pad(fields.month);
  if (grain === "month") return "month:" + y + "-" + m;
  if (grain !== "day") return fail("Invalid temporal granularity");
  const leap =
    fields.year % 4 === 0 &&
    (fields.year % 100 !== 0 || fields.year % 400 === 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  if (!integer(fields.day, 1, days[fields.month - 1]))
    return fail("Invalid temporal day");
  return "day:" + y + "-" + m + "-" + pad(fields.day);
}
/** Check canonical IDs independently of any injected parser. */
export function validatePeriod(id: string, grain: TemporalGranularity): void {
  const match =
    /^(year|quarter|month|day):(\d{4})(?:-(?:Q([1-4])|(\d{2})(?:-(\d{2}))?))?$/.exec(
      id,
    );
  if (
    !match ||
    match[1] !== grain ||
    canonicalPeriod(grain, {
      year: Number(match[2]),
      quarter: Number(match[3]),
      month: Number(match[4]),
      day: Number(match[5]),
    }) !== id
  )
    fail("Invalid canonical temporal period");
}
/** Validate the source's numeric tokens against adapter output. Month-name
 * recognition is the trusted adapter's locale-specific responsibility. */
function validateInput(
  value: string,
  mapping: TemporalMapping,
  fields: CalendarFields,
): void {
  const captures: string[] = [];
  let pattern = "^";
  for (let i = 0; i < mapping.format.length; i++) {
    const ch = mapping.format[i];
    if (ch !== "%") {
      pattern += ".*+?^$(){}|[]\\".includes(ch) ? "\\" + ch : ch;
      continue;
    }
    const token = mapping.format[++i];
    if (token === "%") {
      pattern += "%";
      continue;
    }
    captures.push(token);
    pattern +=
      token === "Y"
        ? "(\\d{4})"
        : token === "q"
          ? "([1-4])"
          : token === "b" || token === "B"
            ? "(.+?)"
            : "(\\d{1,2})";
  }
  const match = new RegExp(pattern + "$", "u").exec(value);
  if (!match) fail("Temporal value does not match format");
  const field = { Y: "year", q: "quarter", m: "month", d: "day" } as const;
  for (let i = 0; i < captures.length; i++) {
    const token = captures[i];
    if (token === "b" || token === "B") continue;
    const name = field[token as keyof typeof field];
    if (Number(match![i + 1]) !== fields[name])
      fail("Temporal parser normalized source value");
  }
}
export function temporalRef(
  dimensionId: string,
  value: string,
  mapping: TemporalMapping,
  parser?: TemporalParser,
): TemporalMemberRef {
  assertId(dimensionId, "dimension");
  validateTemporalMapping(mapping);
  if (
    typeof value !== "string" ||
    !value.trim() ||
    value.length > 256 ||
    hasControl(value)
  )
    return fail("Invalid temporal source value");
  if (!parser) return fail("Temporal parser required");
  const fields = parser(value, { ...mapping });
  if (!fields) return fail("Invalid temporal source value");
  validateInput(value, mapping, fields);
  return {
    kind: "temporal",
    dimensionId,
    code: value,
    period: canonicalPeriod(mapping.granularity, fields),
    temporal: { ...mapping },
  };
}
export function validateDimensionRepresentation(
  mapping: DimensionFieldMapping,
): void {
  if (
    Number(!!mapping.codelist) +
      Number(!!mapping.temporal) +
      Number(!!mapping.numeric) !==
    1
  )
    fail("Choose exactly one dimension representation");
  validateNumericDimension(mapping.dimension);
  if (mapping.numeric) {
    validateNumericMapping(mapping.numeric);
    if (
      mapping.dimension.temporalGranularity !== undefined ||
      (mapping.dimension.numericUnit !== undefined &&
        mapping.dimension.numericUnit !== mapping.numeric.unit)
    )
      fail("Conflicting numeric dimension declaration");
    return;
  }
  if (mapping.dimension.numericUnit !== undefined)
    fail("Numeric unit requires numeric mapping");
  if (mapping.temporal) {
    validateTemporalMapping(mapping.temporal);
    if (
      mapping.dimension.temporalGranularity !== undefined &&
      mapping.dimension.temporalGranularity !== mapping.temporal.granularity
    )
      fail("Conflicting temporal granularity");
  } else {
    if (mapping.dimension.temporalGranularity !== undefined)
      fail("Categorical mapping has temporal grain");
    assertId(mapping.codelist!.id, "codelist");
    assertId(mapping.codelist!.revision, "codelist revision");
  }
}
export function sourceMember(
  mapping: DimensionFieldMapping,
  value: string,
  options: TemporalOptions,
): SourceMemberRef {
  if (mapping.numeric)
    return numericRef(mapping.dimension.id, value, mapping.numeric);
  if (mapping.temporal)
    return temporalRef(
      mapping.dimension.id,
      value,
      mapping.temporal,
      options.temporalParser,
    );
  return codedRef(
    mapping.dimension.id,
    mapping.codelist.id,
    mapping.codelist.revision,
    value,
  );
}

const canonicalFormats: Record<TemporalGranularity, string> = {
  year: "%Y",
  quarter: "%Y-Q%q",
  month: "%Y-%m",
  day: "%Y-%m-%d",
};

/** Compile schema-owned values once, independently of the row parser. */
export function compileConstantTemporalDimensions(
  constants: readonly ConstantTemporalDimensionMapping[] | undefined,
  physical: readonly DimensionFieldMapping[],
) {
  if (constants === undefined) return [];
  if (!Array.isArray(constants))
    return fail("Invalid constant temporal dimensions");
  assertBound(
    physical.length + constants.length,
    getUdcLimits().columns,
    "mapped dimensions",
  );
  const ids = new Set(physical.map((m) => m.dimension.id));
  return Array.from(
    constants as readonly ConstantTemporalDimensionMapping[],
    (entry) => {
      if (
        !entry ||
        typeof entry !== "object" ||
        Object.keys(entry).some(
          (k) => k !== "dimension" && k !== "granularity" && k !== "period",
        ) ||
        !entry.dimension ||
        typeof entry.dimension.name !== "string" ||
        !entry.dimension.name.trim() ||
        !temporalGranularities.includes(entry.granularity)
      )
        return fail("Invalid constant temporal dimension");
      const { dimension, granularity, period } = entry;
      assertId(dimension.id, "dimension");
      if (ids.has(dimension.id))
        throw new UdcError("DUPLICATE", "Duplicate dimension");
      ids.add(dimension.id);
      if (typeof period !== "string" || period.length > 32)
        return fail("Invalid constant temporal period");
      validatePeriod(period, granularity);
      const temporal = { granularity, format: canonicalFormats[granularity] };
      validateDimensionRepresentation({
        dimension,
        field: "validation",
        temporal,
      });
      const member: TemporalMemberRef = {
        kind: "temporal",
        dimensionId: dimension.id,
        code: period.slice(granularity.length + 1),
        period,
        temporal,
      };
      return {
        dimension: { ...dimension, temporalGranularity: granularity },
        temporal,
        member,
      };
    },
  );
}
