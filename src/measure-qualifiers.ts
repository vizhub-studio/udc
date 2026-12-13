import type {
  CodedMemberRef,
  Dimension,
  MeasureDefinition,
  MeasureFieldMapping,
  SemanticSchema,
} from "./types";
import { codedRef, getCellKey } from "./coordinate";
import { assertBound, getUdcLimits, UdcError } from "./limits";

interface Tuple {
  members: CodedMemberRef[];
  fields: MeasureFieldMapping[];
}
const compare = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
const fail = (
  code: "INVALID" | "DUPLICATE" | "INCOMPATIBLE",
  message: string,
): never => {
  throw new UdcError(code, message);
};

/** Compare reviewed measure definitions independent of policy key order. */
function signature(m: MeasureDefinition): string {
  return JSON.stringify([
    m.id,
    m.name,
    m.unit,
    m.aggregation,
    m.temporalObservation ?? null,
    Object.entries(m.aggregationByDimension ?? {}).sort(([a], [b]) =>
      compare(a, b),
    ),
  ]);
}

/**
 * Build a rectangular set of explicitly mapped qualifier tuples. All tuples
 * must carry the same measures; absence is not silently converted into null.
 * All qualifier axes are non-additive until the caller selects one member.
 */
export function compileMeasureQualifiers(schema: SemanticSchema): {
  qualified: boolean;
  dimensions: Dimension[];
  measures: MeasureDefinition[];
  tuples: Tuple[];
} {
  const physicalIds = new Set(schema.dimensions.map((d) => d.dimension.id));
  const baseIds = new Set([
    ...physicalIds,
    ...(schema.constantTemporalDimensions ?? []).map((d) => d.dimension.id),
  ]);
  const axes = new Map<string, { dimension: Dimension; vocabulary: string }>();
  const tuples = new Map<string, Tuple>();
  const definitions = new Map<string, MeasureDefinition>();
  const qualified = schema.measures.some((m) => m.qualifiers !== undefined);
  for (const mapping of schema.measures) {
    const qualifiers = mapping.qualifiers ?? [];
    if (mapping.qualifiers !== undefined && !Array.isArray(mapping.qualifiers))
      fail("INVALID", "Invalid measure qualifiers");
    assertBound(
      qualifiers.length,
      getUdcLimits().columns,
      "measure qualifiers",
    );
    if (qualified && !qualifiers.length)
      fail(
        "INCOMPATIBLE",
        "Every qualified measure field needs a complete tuple",
      );
    const members: CodedMemberRef[] = [];
    for (const q of qualifiers) {
      if (
        !q ||
        !q.dimension ||
        !q.codelist ||
        typeof q.dimension.name !== "string" ||
        !q.dimension.name.trim() ||
        q.dimension.temporalGranularity !== undefined ||
        q.dimension.numericUnit !== undefined ||
        typeof q.code !== "string" ||
        !q.code.trim()
      )
        fail("INVALID", "Invalid coded qualifier");
      if (baseIds.has(q.dimension.id))
        fail(
          "DUPLICATE",
          physicalIds.has(q.dimension.id)
            ? "Qualifier overlaps a physical dimension"
            : "Qualifier overlaps a fixed dimension",
        );
      const member = codedRef(
        q.dimension.id,
        q.codelist.id,
        q.codelist.revision,
        q.code,
      );
      const vocabulary = JSON.stringify([q.codelist.id, q.codelist.revision]);
      const previous = axes.get(q.dimension.id);
      if (
        previous &&
        (previous.vocabulary !== vocabulary ||
          previous.dimension.name !== q.dimension.name)
      )
        fail("INCOMPATIBLE", "Conflicting qualifier dimension or vocabulary");
      axes.set(q.dimension.id, { dimension: { ...q.dimension }, vocabulary });
      members.push(member);
    }
    members.sort((a, b) => compare(a.dimensionId, b.dimensionId));
    const key = getCellKey({ members });
    let tuple = tuples.get(key);
    if (!tuple) {
      tuple = { members, fields: [] };
      tuples.set(key, tuple);
    }
    if (tuple.fields.some((m) => m.measure.id === mapping.measure.id))
      fail("DUPLICATE", "Duplicate measure at qualifier tuple");
    tuple.fields.push(mapping);
  }
  const dimensions = [...axes.values()]
    .map((a) => a.dimension)
    .sort((a, b) => compare(a.id, b.id));
  assertBound(
    baseIds.size + dimensions.length,
    getUdcLimits().columns,
    "cube dimensions",
  );
  for (const tuple of tuples.values()) {
    if (tuple.members.length !== dimensions.length)
      fail("INCOMPATIBLE", "Inconsistent qualifier axes");
    for (const mapping of tuple.fields) {
      let measure = mapping.measure;
      if (qualified) {
        if (measure.aggregation === "count")
          fail("INCOMPATIBLE", "Count is unsupported for qualified measures");
        const policies = { ...measure.aggregationByDimension };
        for (const d of dimensions) {
          if (Object.hasOwn(policies, d.id) && policies[d.id] !== "none")
            fail("INCOMPATIBLE", "Qualifier axes require non-additive policy");
          Object.defineProperty(policies, d.id, {
            value: "none",
            enumerable: true,
            configurable: true,
            writable: true,
          });
        }
        measure = { ...measure, aggregationByDimension: policies };
      }
      const previous = definitions.get(measure.id);
      if (previous && signature(previous) !== signature(measure))
        fail("INCOMPATIBLE", "Conflicting definitions for qualified measure");
      if (!previous) definitions.set(measure.id, measure);
    }
  }
  for (const tuple of tuples.values()) {
    if (tuple.fields.length !== definitions.size)
      fail("INCOMPATIBLE", "Incomplete measure set at qualifier tuple");
  }
  return {
    qualified,
    dimensions,
    measures: [...definitions.values()],
    tuples: qualified
      ? [...tuples.entries()]
          .sort(([a], [b]) => compare(a, b))
          .map(([, t]) => t)
      : [...tuples.values()],
  };
}
