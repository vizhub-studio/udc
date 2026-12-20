import {
  assertBound,
  assertId,
  assertMemberId,
  assertUnit,
  getUdcLimits,
  UdcError,
} from "./limits";
import { comparabilityCriteria, type QuerySpec } from "./query-types";

type Obj = Record<string, unknown>;
const invalid = (label: string): never => {
  throw new UdcError("INVALID", "Invalid " + label);
};
function obj(value: unknown, keys: readonly string[], label: string): Obj {
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value) ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(value))
  )
    return invalid(label);
  const record = value as Obj;
  if (Object.keys(record).some((key) => !keys.includes(key)))
    return invalid(label + " field");
  return record;
}
function arr(value: unknown, limit: number, label: string): unknown[] {
  if (!Array.isArray(value)) return invalid(label);
  assertBound(value.length, limit, label);
  return value;
}
function id(value: unknown): string {
  if (typeof value !== "string") return invalid("identifier");
  assertId(value);
  return value;
}
function ids(
  value: unknown,
  limit: number,
  label: string,
  unique = true,
  memberIds = false,
): string[] {
  const result = arr(value, limit, label).map((value) => {
    if (!memberIds) return id(value);
    assertMemberId(value);
    return value;
  });
  if (unique && new Set(result).size !== result.length)
    throw new UdcError("DUPLICATE", "Duplicate " + label);
  return result;
}
function oneOf(value: unknown, options: readonly string[]): void {
  if (typeof value !== "string" || !options.includes(value))
    invalid("operator or policy");
}
function finite(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value))
    return invalid("numeric literal");
  return value;
}

/** Validate untrusted JSON before catalog resolution. Also collects semantic dependencies. */
export function validateQuery(value: unknown): asserts value is QuerySpec {
  const q = obj(
    value,
    [
      "version",
      "dimensions",
      "measures",
      "aggregationOverrides",
      "filters",
      "temporalRanges",
      "numericRanges",
      "reductionOrder",
      "temporalRollups",
      "drilldown",
      "rollups",
      "calculatedMeasures",
      "measureFilter",
      "join",
      "joinAnchor",
      "topN",
      "orderBy",
      "limit",
      "comparability",
    ],
    "query",
  );
  if (q.version !== 1) invalid("query version");
  ids(q.dimensions, getUdcLimits().columns, "output dimensions");
  if (!ids(q.measures, getUdcLimits().columns, "output measures").length)
    invalid("empty measures");
  if (q.comparability !== undefined) {
    const comparison = obj(
      q.comparability,
      ["mode", "criteria", "geographyDimensionId"],
      "comparability",
    );
    oneOf(comparison.mode, ["report", "require"]);
    const criteria = arr(
      comparison.criteria,
      comparabilityCriteria.length,
      "comparability criteria",
    );
    if (!criteria.length || new Set(criteria).size !== criteria.length)
      invalid("comparability criteria");
    for (const criterion of criteria)
      oneOf(criterion, comparabilityCriteria);
    if (
      comparison.geographyDimensionId !== undefined ||
      criteria.includes("geographic-grain") ||
      criteria.includes("canonical-members")
    )
      id(comparison.geographyDimensionId);
  }
  if (q.aggregationOverrides !== undefined) {
    const seen = new Set<string>();
    for (const item of arr(
      q.aggregationOverrides,
      getUdcLimits().columns,
      "aggregation overrides",
    )) {
      const override = obj(
        item,
        ["measureId", "operator"],
        "aggregation override",
      );
      const measureId = id(override.measureId);
      oneOf(override.operator, [
        "sum",
        "count",
        "average",
        "none",
        "min",
        "max",
      ]);
      if (seen.has(measureId))
        throw new UdcError("DUPLICATE", "Duplicate aggregation override");
      seen.add(measureId);
    }
  }
  if (q.orderBy !== undefined) {
    const seen = new Set<string>();
    for (const item of arr(
      q.orderBy,
      getUdcLimits().columns,
      "ordering fields",
    )) {
      const order = obj(
        item,
        ["kind", "dimensionId", "measureId", "direction"],
        "ordering field",
      );
      oneOf(order.kind, ["dimension", "measure"]);
      oneOf(order.direction, ["asc", "desc"]);
      const dimension = order.kind === "dimension";
      const field = dimension ? "dimensionId" : "measureId";
      obj(order, ["kind", field, "direction"], "ordering field");
      const key = id(order[field]);
      const identity = order.kind + ":" + key;
      if (seen.has(identity))
        throw new UdcError("DUPLICATE", "Duplicate ordering field");
      seen.add(identity);
    }
  }
  if (q.limit !== undefined) {
    if (typeof q.limit !== "number") invalid("result limit");
    assertBound(
      q.limit as number,
      getUdcLimits().outputObservations,
      "result limit",
    );
  }
  if (q.filters !== undefined) {
    const seen = new Set<string>();
    for (const item of arr(
      q.filters,
      getUdcLimits().columns,
      "dimension filters",
    )) {
      const f = obj(item, ["dimensionId", "memberIds"], "dimension filter");
      const dim = id(f.dimensionId);
      if (seen.has(dim))
        throw new UdcError("DUPLICATE", "Duplicate dimension filter");
      seen.add(dim);
      ids(f.memberIds, getUdcLimits().rows, "members", false, true);
    }
  }
  if (q.reductionOrder !== undefined)
    ids(q.reductionOrder, getUdcLimits().columns, "reduction order");
  if (q.temporalRollups !== undefined) {
    const seen = new Set<string>();
    for (const item of arr(
      q.temporalRollups,
      getUdcLimits().columns,
      "temporal rollups",
    )) {
      const rollup = obj(item, ["dimensionId", "to"], "temporal rollup");
      const axis = id(rollup.dimensionId);
      if (seen.has(axis))
        throw new UdcError("DUPLICATE", "Duplicate temporal rollup");
      seen.add(axis);
      oneOf(rollup.to, ["year", "quarter", "month", "day"]);
    }
  }
  if (q.numericRanges !== undefined) {
    const seen = new Set<string>();
    for (const item of arr(
      q.numericRanges,
      getUdcLimits().columns,
      "numeric ranges",
    )) {
      const range = obj(
        item,
        ["dimensionId", "start", "end", "includeStart", "includeEnd"],
        "numeric range",
      );
      const axis = id(range.dimensionId);
      if (seen.has(axis))
        throw new UdcError("DUPLICATE", "Duplicate numeric range");
      seen.add(axis);
      if (range.start === undefined && range.end === undefined)
        invalid("empty numeric range");
      if (range.start !== undefined) finite(range.start);
      if (range.end !== undefined) finite(range.end);
      for (const [flag, bound] of [
        ["includeStart", "start"],
        ["includeEnd", "end"],
      ])
        if (
          range[flag] !== undefined &&
          (typeof range[flag] !== "boolean" || range[bound] === undefined)
        )
          invalid("numeric range inclusivity");
    }
  }
  if (q.temporalRanges !== undefined) {
    const seen = new Set<string>();
    for (const item of arr(
      q.temporalRanges,
      getUdcLimits().columns,
      "temporal ranges",
    )) {
      const range = obj(
        item,
        ["dimensionId", "start", "end", "includeStart", "includeEnd"],
        "temporal range",
      );
      const axis = id(range.dimensionId);
      if (seen.has(axis))
        throw new UdcError("DUPLICATE", "Duplicate temporal range");
      seen.add(axis);
      if (range.start === undefined && range.end === undefined)
        invalid("empty temporal range");
      if (range.start !== undefined) id(range.start);
      if (range.end !== undefined) id(range.end);
      for (const [flag, bound] of [
        ["includeStart", "start"],
        ["includeEnd", "end"],
      ]) {
        if (
          range[flag] !== undefined &&
          (typeof range[flag] !== "boolean" || range[bound] === undefined)
        )
          invalid("temporal range inclusivity");
      }
    }
  }
  if (q.drilldown !== undefined) {
    const drilldown = obj(
      q.drilldown,
      ["hierarchyKey", "revision", "parentMemberId"],
      "drill-down",
    );
    id(drilldown.hierarchyKey);
    id(drilldown.revision);
    assertMemberId(drilldown.parentMemberId);
  }
  if (q.rollups !== undefined) {
    const seen = new Set<string>();
    for (const item of arr(q.rollups, getUdcLimits().columns, "rollups")) {
      const rollup = obj(
        item,
        ["hierarchyKey", "revision", "targetMembers"],
        "rollup",
      );
      const key = id(rollup.hierarchyKey);
      if (seen.has(key))
        throw new UdcError("DUPLICATE", "Duplicate rollup hierarchy");
      seen.add(key);
      id(rollup.revision);
      if (
        !ids(
          rollup.targetMembers,
          getUdcLimits().rows,
          "rollup targets",
          true,
          true,
        ).length
      )
        invalid("empty rollup targets");
    }
  }
  let nodes = 0;
  function expression(value: unknown, depth: number): void {
    assertBound(depth, 32, "expression depth");
    assertBound(++nodes, 100, "expression nodes");
    const e = obj(
      value,
      ["kind", "operator", "left", "right", "measureId", "value"],
      "expression",
    );
    switch (e.kind) {
      case "measure":
        obj(e, ["kind", "measureId"], "measure reference");
        id(e.measureId);
        break;
      case "constant":
        obj(e, ["kind", "value"], "constant");
        finite(e.value);
        break;
      case "binary":
        obj(e, ["kind", "operator", "left", "right"], "binary expression");
        oneOf(e.operator, ["+", "-", "*", "/"]);
        expression(e.left, depth + 1);
        expression(e.right, depth + 1);
        break;
      default:
        invalid("expression kind");
    }
  }
  if (q.calculatedMeasures !== undefined) {
    const seen = new Set<string>();
    let totalNodes = 0;
    for (const item of arr(
      q.calculatedMeasures,
      getUdcLimits().calculatedMeasures,
      "calculated measures",
    )) {
      const d = obj(
        item,
        ["id", "name", "unit", "expression"],
        "calculated measure",
      );
      const measureId = id(d.id);
      if (seen.has(measureId))
        throw new UdcError("DUPLICATE", "Duplicate calculated measure");
      seen.add(measureId);
      assertUnit(d.unit, "calculated unit");
      if (typeof d.name !== "string" || !d.name.trim() || d.name.length > 256)
        invalid("calculated measure name");
      nodes = 0;
      expression(d.expression, 1);
      totalNodes += nodes;
      assertBound(
        totalNodes,
        getUdcLimits().calculationExpressionNodes,
        "calculation expression nodes",
      );
    }
  }
  nodes = 0;
  function predicate(value: unknown, depth: number): void {
    assertBound(depth, 32, "predicate depth");
    assertBound(++nodes, 100, "predicate nodes");
    const p = obj(
      value,
      [
        "kind",
        "measureId",
        "operator",
        "value",
        "min",
        "max",
        "operand",
        "operands",
      ],
      "predicate",
    );
    switch (p.kind) {
      case "compare":
        obj(p, ["kind", "measureId", "operator", "value"], "comparison");
        id(p.measureId);
        oneOf(p.operator, ["eq", "ne", "lt", "lte", "gt", "gte"]);
        finite(p.value);
        break;
      case "range":
        obj(p, ["kind", "measureId", "min", "max"], "range");
        id(p.measureId);
        if (finite(p.min) > finite(p.max)) invalid("range bounds");
        break;
      case "isNull":
      case "isAbsent":
        obj(p, ["kind", "measureId"], "presence predicate");
        id(p.measureId);
        break;
      case "and":
      case "or": {
        obj(p, ["kind", "operands"], "boolean predicate");
        const children = arr(p.operands, 100, "predicate operands");
        if (!children.length) invalid("empty predicate");
        for (const child of children) predicate(child, depth + 1);
        break;
      }
      case "not":
        obj(p, ["kind", "operand"], "negation");
        predicate(p.operand, depth + 1);
        break;
      default:
        invalid("predicate kind");
    }
  }
  if (q.measureFilter !== undefined) predicate(q.measureFilter, 1);
  if (q.join !== undefined) oneOf(q.join, ["inner", "left", "right", "full"]);
  if (q.join === "left" || q.join === "right") id(q.joinAnchor);
  else if (q.joinAnchor !== undefined)
    invalid("join anchor without directional join");
  if (q.topN !== undefined) {
    const t = obj(
      q.topN,
      ["measureId", "n", "direction", "partitionBy", "method", "ties"],
      "top-N",
    );
    id(t.measureId);
    if (typeof t.n !== "number") invalid("top-N count");
    assertBound(t.n as number, getUdcLimits().rows, "top-N");
    if (t.direction !== undefined) oneOf(t.direction, ["asc", "desc"]);
    if (t.method !== undefined)
      oneOf(t.method, ["ordinal", "competition", "dense"]);
    if (t.ties !== undefined) oneOf(t.ties, ["exact", "include"]);
    if (t.partitionBy !== undefined)
      ids(t.partitionBy, getUdcLimits().columns, "ranking partitions");
  }
}
