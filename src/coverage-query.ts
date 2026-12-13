import {
  numericMemberId,
  validateNumericRef,
  compareNumericIds,
} from "./numeric-dimension";
import {
  compileConstantTemporalDimensions,
  validateDimensionRepresentation,
} from "./temporal";
import type {
  CellKey,
  ConstantTemporalDimensionMapping,
  SourceMemberRef,
  TemporalMapping,
  NumericMapping,
  Codelist,
  Concordance,
  Coordinate,
  DatasetSnapshot,
  Dimension,
  DimensionFieldMapping,
  Member,
} from "./types";
import { canonicalMember, getCellKey } from "./coordinate";
import { sourceMember, validatePeriod, type TemporalOptions } from "./temporal";
import {
  assertBound,
  assertFieldName,
  assertId,
  getUdcLimits,
  UdcError,
} from "./limits";

/**
 * Dataset coverage queries: which members of the requested dimensions appear
 * in one explicitly named dataset. Coverage is existence, never a value, so no
 * measure is required. Members are always returned in their coded form (the
 * raw code plus the code list it belongs to). Resolving them to canonical
 * members is a separate, optional step: see resolveCoverageMembers.
 */

/** A fully mapped dimension: it always names a versioned code list. */
export type CodedCoverageDimension = { dimension: Dimension } & (
  | { codelist: Codelist; temporal?: never; numeric?: never }
  | { temporal: TemporalMapping; codelist?: never; numeric?: never }
  | { numeric: NumericMapping; temporal?: never; codelist?: never }
);

/** Dimension-only schema supporting native and coded coordinates. */
export interface CodedCoverageSchema {
  id: string;
  revision: string;
  dimensions: readonly DimensionFieldMapping[];
  constantTemporalDimensions?: readonly ConstantTemporalDimensionMapping[];
}

/** Coded coordinates of one revision-pinned dataset. No values, no canonical identity. */
export interface CodedCoverageSource {
  stage: "coded-coverage-source";
  snapshot: DatasetSnapshot & { revision: string };
  dimensions: readonly CodedCoverageDimension[];
  schemaRevisions: readonly string[];
  coordinates: readonly Coordinate<SourceMemberRef>[];
}

/** Metadata for planning; carries no coordinates. */
export interface CoverageQuerySource {
  snapshot: DatasetSnapshot & { revision: string };
  dimensions: readonly CodedCoverageDimension[];
  schemaRevisions: readonly string[];
}

export interface CoverageQueryCatalog {
  sources: readonly CoverageQuerySource[];
}

/** A JSON-only coverage request. The source is always named explicitly. */
export interface CoverageQuerySpec {
  version: 1;
  /** Dataset identity. Coverage never selects a source implicitly. */
  source: string;
  /** Retained dimensions; at least one. */
  dimensions: readonly string[];
  /** Cap on returned members, applied after deterministic ordering. */
  limit?: number;
}

export type CoverageQueryStep = "project" | "order" | "limit";

export interface CoverageQueryPlan {
  version: 1;
  query: CoverageQuerySpec;
  source: CoverageQuerySource;
  steps: readonly CoverageQueryStep[];
}

/** One distinct coded coordinate of the retained dimensions. */
export interface CoverageQueryMember {
  coordinate: Coordinate<SourceMemberRef>;
  cellKey: CellKey;
  /** Number of source rows collapsing to this coordinate. */
  sourceCoordinateCount: number;
}

/** Terminal result: no values, no measures, no canonical identity. */
export interface CoverageQueryResult {
  stage: "coverage-query-result";
  snapshot: DatasetSnapshot & { revision: string };
  dimensions: readonly CodedCoverageDimension[];
  members: readonly CoverageQueryMember[];
  /** Distinct members before the limit was applied. */
  totalMembers: number;
  truncated: boolean;
  schemaRevisions: readonly string[];
}

const stable = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
const QUERY_KEYS: readonly string[] = [
  "version",
  "source",
  "dimensions",
  "limit",
];

function validateSnapshot(snapshot: DatasetSnapshot): void {
  if (!snapshot || typeof snapshot !== "object")
    throw new UdcError("INVALID", "Missing dataset snapshot");
  assertId(snapshot.datasetId, "dataset snapshot");
  for (const [field, value] of Object.entries(snapshot)) {
    if (value !== undefined) assertId(value, "snapshot " + field);
  }
  if (snapshot.revision === undefined)
    throw new UdcError("INVALID", "Missing snapshot revision");
}

function normalizeDimensions(
  dimensions: readonly CodedCoverageDimension[],
): CodedCoverageDimension[] {
  if (!Array.isArray(dimensions) || !dimensions.length)
    throw new UdcError("INVALID", "Missing coverage dimensions");
  assertBound(dimensions.length, getUdcLimits().columns, "coverage dimensions");
  const seen = new Set<string>();
  const result = dimensions.map((entry) => {
    if (!entry || !entry.dimension)
      throw new UdcError("INVALID", "Invalid coverage dimension");
    validateDimensionRepresentation({ ...entry, field: "coverage" });
    const { dimension, codelist, temporal, numeric } = entry;
    assertId(dimension.id, "dimension");
    if (typeof dimension.name !== "string" || !dimension.name.trim())
      throw new UdcError("INVALID", "Empty dimension name");
    if (seen.has(dimension.id))
      throw new UdcError("DUPLICATE", "Duplicate dimension");
    seen.add(dimension.id);
    const base = { dimension: { id: dimension.id, name: dimension.name } };
    return numeric
      ? {
          dimension: { ...base.dimension, numericUnit: numeric.unit },
          numeric: { unit: numeric.unit },
        }
      : temporal
        ? {
            dimension: {
              ...base.dimension,
              temporalGranularity: temporal.granularity,
            },
            temporal: { ...temporal },
          }
        : {
            ...base,
            codelist: { id: codelist!.id, revision: codelist!.revision },
          };
  });
  return result.sort((a, b) => stable(a.dimension.id, b.dimension.id));
}

function normalizeSource(source: CoverageQuerySource): CoverageQuerySource {
  if (!source) throw new UdcError("INVALID", "Missing coverage source");
  validateSnapshot(source.snapshot);
  if (!Array.isArray(source.schemaRevisions))
    throw new UdcError("INVALID", "Invalid schema revisions");
  assertBound(
    source.schemaRevisions.length,
    getUdcLimits().columns,
    "revisions",
  );
  const schemaRevisions = [...source.schemaRevisions].sort(stable);
  for (const revision of schemaRevisions) assertId(revision, "schema revision");
  return {
    snapshot: { ...source.snapshot },
    dimensions: normalizeDimensions(source.dimensions),
    schemaRevisions,
  };
}

/**
 * Build a coded coverage source from pre-parsed rows. Unlike createCube this
 * needs no measures, and repeated rows are counted rather than rejected.
 * Dimensions use coded, native temporal or numeric mappings, or fixed periods.
 */
export function createCodedCoverageSource(
  rows: readonly Record<string, string>[],
  schema: CodedCoverageSchema,
  snapshot: DatasetSnapshot & { revision: string },
  options: TemporalOptions = {},
): CodedCoverageSource {
  validateSnapshot(snapshot);
  if (!schema || typeof schema !== "object")
    throw new UdcError("INVALID", "Missing coverage schema");
  assertId(schema.id, "schema");
  assertId(schema.revision, "schema revision");
  if (
    !Array.isArray(schema.dimensions) ||
    (!schema.dimensions.length && !schema.constantTemporalDimensions?.length)
  )
    throw new UdcError("INVALID", "Coverage needs at least one dimension");
  assertBound(
    schema.dimensions.length,
    getUdcLimits().columns,
    "mapped columns",
  );
  assertBound(rows.length, getUdcLimits().rows, "input rows");
  const columns =
    "columns" in rows && Array.isArray(rows.columns)
      ? (rows.columns as string[])
      : Object.keys(rows[0] ?? {});
  const fields = new Set<string>();
  for (const mapping of schema.dimensions) {
    if (!mapping) throw new UdcError("INVALID", "Invalid dimension mapping");
    assertFieldName(mapping.field, "field");
    if (fields.has(mapping.field))
      throw new UdcError("DUPLICATE", "Duplicate field");
    fields.add(mapping.field);
    if ((rows.length || "columns" in rows) && !columns.includes(mapping.field))
      throw new UdcError("INVALID", "Missing mapped column");
  }
  const constants = compileConstantTemporalDimensions(
    schema.constantTemporalDimensions,
    schema.dimensions,
  );
  const dimensions = normalizeDimensions([
    ...schema.dimensions.map((mapping) => {
      validateDimensionRepresentation(mapping);
      const { dimension, codelist, temporal, numeric } = mapping;
      return numeric
        ? { dimension, numeric }
        : temporal
          ? { dimension, temporal }
          : { dimension, codelist: codelist! };
    }),
    ...constants.map(({ dimension, temporal }) => ({ dimension, temporal })),
  ]);
  const coordinates = rows.map((row) => {
    if (!row || typeof row !== "object")
      throw new UdcError("INVALID", "Invalid tabular row");
    const members = schema.dimensions.map((mapping) => {
      const { field } = mapping;
      if (!Object.prototype.hasOwnProperty.call(row, field))
        throw new UdcError("INVALID", "Mapped field missing from input row");
      const code = row[field];
      if (typeof code !== "string" || !code.trim())
        throw new UdcError("INVALID", "Missing dimension code");
      return sourceMember(mapping, code, options);
    });
    for (const { member } of constants)
      members.push({ ...member, temporal: { ...member.temporal } });
    members.sort((a, b) => stable(a.dimensionId, b.dimensionId));
    return { members };
  });
  return {
    stage: "coded-coverage-source",
    snapshot: { ...snapshot },
    dimensions,
    schemaRevisions: [schema.revision],
    coordinates,
  };
}

/** Derive catalog metadata from a coded coverage source. */
export function describeCodedCoverageSource(
  source: CodedCoverageSource,
): CoverageQuerySource {
  if (!source || source.stage !== "coded-coverage-source")
    throw new UdcError("INCOMPATIBLE", "Expected a coded coverage source");
  return normalizeSource(source);
}

/** Validate untrusted JSON before catalog resolution. */
export function validateCoverageQuery(
  value: unknown,
): asserts value is CoverageQuerySpec {
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value) ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(value))
  )
    throw new UdcError("INVALID", "Invalid coverage query");
  const q = value as Record<string, unknown>;
  if (Object.keys(q).some((key) => !QUERY_KEYS.includes(key)))
    throw new UdcError("INVALID", "Invalid coverage query field");
  if (q.version !== 1) throw new UdcError("INVALID", "Invalid query version");
  if (typeof q.source !== "string")
    throw new UdcError("INVALID", "Invalid coverage source");
  assertId(q.source, "source");
  if (!Array.isArray(q.dimensions) || !q.dimensions.length)
    throw new UdcError("INVALID", "Invalid coverage dimensions");
  assertBound(
    q.dimensions.length,
    getUdcLimits().columns,
    "coverage dimensions",
  );
  const seen = new Set<string>();
  for (const id of q.dimensions) {
    if (typeof id !== "string")
      throw new UdcError("INVALID", "Invalid identifier");
    assertId(id, "dimension");
    if (seen.has(id)) throw new UdcError("DUPLICATE", "Duplicate dimension");
    seen.add(id);
  }
  if (q.limit !== undefined) {
    if (typeof q.limit !== "number")
      throw new UdcError("INVALID", "Invalid result limit");
    assertBound(q.limit, getUdcLimits().outputObservations, "result limit");
  }
}

/** Resolve the named source against an authorized, host-supplied catalog. */
export function planCoverageQuery(
  query: CoverageQuerySpec,
  catalog: CoverageQueryCatalog,
): CoverageQueryPlan {
  validateCoverageQuery(query);
  if (!catalog || !Array.isArray(catalog.sources))
    throw new UdcError("INVALID", "Invalid coverage catalog");
  assertBound(
    catalog.sources.length,
    getUdcLimits().coverageDatasets,
    "catalog sources",
  );
  const matches = catalog.sources
    .map(normalizeSource)
    .filter((source) => source.snapshot.datasetId === query.source);
  if (!matches.length)
    throw new UdcError("UNRESOLVED", "Coverage source not in catalog");
  if (matches.length > 1)
    throw new UdcError(
      "CONFLICT",
      "Multiple catalog snapshots for one dataset",
    );
  const [source] = matches;
  const available = new Set(source.dimensions.map((d) => d.dimension.id));
  for (const id of query.dimensions) {
    if (!available.has(id))
      throw new UdcError("INCOMPATIBLE", "Source lacks dimension: " + id);
  }
  const steps: CoverageQueryStep[] = ["project", "order"];
  if (query.limit !== undefined) steps.push("limit");
  // Detach from mutable caller objects; plans contain no executable functions.
  return JSON.parse(
    JSON.stringify({ version: 1, query, source, steps }),
  ) as CoverageQueryPlan;
}

/**
 * Execute a plan over supplied coded sources. The plan is rebuilt against the
 * actual source metadata first, so stale or tampered plans are rejected.
 */
export function executeCoverageQuery(
  plan: CoverageQueryPlan,
  sources: readonly CodedCoverageSource[],
): CoverageQueryResult {
  if (!plan || plan.version !== 1)
    throw new UdcError("INVALID", "Invalid coverage plan");
  if (!Array.isArray(sources))
    throw new UdcError("INVALID", "Invalid coverage sources");
  assertBound(
    sources.length,
    getUdcLimits().coverageDatasets,
    "coverage sources",
  );
  const rebuilt = planCoverageQuery(plan.query, {
    sources: sources.map(describeCodedCoverageSource),
  });
  if (JSON.stringify(rebuilt) !== JSON.stringify(plan))
    throw new UdcError(
      "CONFLICT",
      "Coverage plan does not match the supplied sources",
    );
  const source = sources.find(
    (item) => item.snapshot.datasetId === plan.source.snapshot.datasetId,
  );
  if (!source) throw new UdcError("UNRESOLVED", "Coverage source missing");

  const declared = new Map(
    plan.source.dimensions.map((d) => [d.dimension.id, d] as const),
  );
  const sourceDimensionIds = [...declared.keys()].sort(stable);
  const retained = new Set(plan.query.dimensions);
  assertBound(
    source.coordinates.length,
    getUdcLimits().rows,
    "coverage input coordinates",
  );

  const groups = new Map<string, CoverageQueryMember>();
  for (const coordinate of source.coordinates) {
    if (!coordinate || !Array.isArray(coordinate.members))
      throw new UdcError("INVALID", "Invalid coverage coordinate");
    // Array.isArray widens the element type to any; keep the declared type.
    const refs: readonly SourceMemberRef[] = coordinate.members;
    for (const member of refs) {
      const declaration = member && declared.get(member.dimensionId);
      if (member?.kind === "numeric") {
        if (declaration?.numeric?.unit !== member.numeric.unit)
          throw new UdcError("INCOMPATIBLE", "Coverage numeric unit mismatch");
        validateNumericRef(member);
        continue;
      }
      if (member?.kind === "temporal") {
        if (
          !declaration?.temporal ||
          JSON.stringify(declaration.temporal) !==
            JSON.stringify(member.temporal)
        )
          throw new UdcError(
            "INCOMPATIBLE",
            "Coverage temporal mapping mismatch",
          );
        validatePeriod(member.period, declaration.temporal.granularity);
        continue;
      }
      const codelist = declaration?.codelist;
      if (
        !member ||
        member.kind !== "coded" ||
        !codelist ||
        codelist.id !== member.codelistId ||
        codelist.revision !== member.codelistRevision
      )
        throw new UdcError(
          "INCOMPATIBLE",
          "Coverage member code list mismatch",
        );
    }
    getCellKey(coordinate); // Validates member identities and duplicate axes.
    const grain = refs.map((m) => m.dimensionId).sort(stable);
    if (JSON.stringify(grain) !== JSON.stringify(sourceDimensionIds))
      throw new UdcError("INCOMPATIBLE", "Coverage coordinate grain mismatch");
    const projected = {
      members: refs
        .filter((member) => retained.has(member.dimensionId))
        .map((member) => ({ ...member }))
        .sort((a, b) => stable(a.dimensionId, b.dimensionId)),
    };
    const cellKey = getCellKey(projected);
    const existing = groups.get(cellKey);
    if (existing) existing.sourceCoordinateCount += 1;
    else
      groups.set(cellKey, {
        coordinate: projected,
        cellKey,
        sourceCoordinateCount: 1,
      });
  }

  const ordered = [...groups.values()].sort((a, b) => {
    if (
      !plan.source.dimensions.some(
        (d) => d.numeric && retained.has(d.dimension.id),
      )
    )
      return stable(a.cellKey, b.cellKey);
    for (let i = 0; i < a.coordinate.members.length; i++) {
      const left = a.coordinate.members[i],
        right = b.coordinate.members[i];
      if (left.kind === "numeric" && right.kind === "numeric") {
        const comparison =
          left.value < right.value ? -1 : left.value > right.value ? 1 : 0;
        if (comparison) return comparison;
      } else {
        const comparison = stable(
          getCellKey({ members: [left] }),
          getCellKey({ members: [right] }),
        );
        if (comparison) return comparison;
      }
    }
    return stable(a.cellKey, b.cellKey);
  });
  const limit = plan.query.limit;
  const members = limit === undefined ? ordered : ordered.slice(0, limit);
  assertBound(
    members.length,
    getUdcLimits().outputObservations,
    "coverage output",
  );
  return {
    stage: "coverage-query-result",
    snapshot: { ...plan.source.snapshot },
    dimensions: plan.source.dimensions
      .filter((d) => retained.has(d.dimension.id))
      .map((d) =>
        d.numeric
          ? { dimension: { ...d.dimension }, numeric: { ...d.numeric } }
          : d.temporal
            ? { dimension: { ...d.dimension }, temporal: { ...d.temporal } }
            : { dimension: { ...d.dimension }, codelist: { ...d.codelist! } },
      ),
    members,
    totalMembers: ordered.length,
    truncated: members.length < ordered.length,
    schemaRevisions: [...plan.source.schemaRevisions],
  };
}

/** A coded member that a concordance could not map to one canonical member. */
export interface CoverageResolutionDiagnostic {
  cellKey: CellKey;
  code: string;
  kind: "unmapped" | "conflict";
  reason: string;
}

export interface ResolvedCoverageMembers {
  dimensionId: string;
  /** Distinct canonical members, sorted by identifier. */
  members: readonly Member[];
  /** Coded members left out because they did not resolve exactly. */
  diagnostics: readonly CoverageResolutionDiagnostic[];
  concordanceRevision?: string;
  /** False if coverage was truncated or any code failed resolution. */
  complete: boolean;
}

/**
 * Optional second step: resolve the coded members of one retained dimension to
 * canonical members through a reviewed concordance. Nothing is invented; codes
 * without exact evidence are reported as diagnostics and omitted. If the
 * result was truncated, only the returned members are resolved.
 */
export function resolveCoverageMembers(
  result: CoverageQueryResult,
  dimensionId: string,
  concordance?: Concordance,
): ResolvedCoverageMembers {
  if (!result || result.stage !== "coverage-query-result")
    throw new UdcError("INVALID", "Expected a coverage query result");
  assertId(dimensionId, "dimension");
  if (concordance) assertId(concordance.revision, "concordance revision");
  if (!result.dimensions.some((d) => d.dimension.id === dimensionId))
    throw new UdcError("INCOMPATIBLE", "Result does not retain the dimension");
  const resolved = new Map<string, Member>();
  const diagnostics: CoverageResolutionDiagnostic[] = [];
  for (const entry of result.members) {
    const ref = entry.coordinate.members.find(
      (member) => member.dimensionId === dimensionId,
    );
    if (!ref)
      throw new UdcError("INCOMPATIBLE", "Coverage member lacks the dimension");
    if (ref.kind === "numeric") {
      const declaration = result.dimensions.find(
        (d) => d.dimension.id === dimensionId,
      );
      if (declaration?.numeric?.unit !== ref.numeric.unit)
        throw new UdcError("INCOMPATIBLE", "Coverage numeric unit mismatch");
      validateNumericRef(ref);
      const id = numericMemberId(ref.value);
      resolved.set(id, canonicalMember(dimensionId, id));
      continue;
    }
    if (
      result.dimensions.some((d) => d.dimension.id === dimensionId && d.numeric)
    )
      throw new UdcError(
        "INCOMPATIBLE",
        "Nonnumeric member on numeric coverage axis",
      );
    if (ref.kind === "temporal") {
      validatePeriod(ref.period, ref.temporal.granularity);
      resolved.set(ref.period, canonicalMember(dimensionId, ref.period));
      continue;
    }
    if (!concordance)
      throw new UdcError("UNRESOLVED", "Categorical concordance required");
    const resolution = concordance.resolve(ref);
    if (resolution.status !== "resolved") {
      diagnostics.push({
        cellKey: entry.cellKey,
        code: ref.code,
        kind: resolution.status === "conflict" ? "conflict" : "unmapped",
        reason: resolution.reason,
      });
      continue;
    }
    if (resolution.member.dimensionId !== dimensionId)
      throw new UdcError("INCOMPATIBLE", "Wrong canonical dimension");
    resolved.set(resolution.member.id, { ...resolution.member });
  }
  return {
    dimensionId,
    members: [...resolved.values()].sort((a, b) =>
      result.dimensions.some((d) => d.dimension.id === dimensionId && d.numeric)
        ? compareNumericIds(a.id, b.id)
        : stable(a.id, b.id),
    ),
    diagnostics,
    ...(concordance ? { concordanceRevision: concordance.revision } : {}),
    complete: !result.truncated && diagnostics.length === 0,
  };
}
