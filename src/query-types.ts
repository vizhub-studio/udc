import type {
  AggregationOperator,
  CanonicalCube,
  AggregatedCube,
  DatasetSnapshot,
  Dimension,
  MeasureDefinition,
  TemporalGranularity,
} from "./types";
import type { Hierarchy } from "./hierarchy";
import type { JoinMode } from "./integrate-cubes";
import type { UdcLimits } from "./limits";
import type {
  CalculatedMeasureDefinition,
  DiceSelection,
  MeasureExpression,
} from "./olap";
import type {
  AnalyticalCube,
  MeasurePredicate,
  TopNOptions,
} from "./advanced-olap";

export interface QueryRollup {
  hierarchyKey: string;
  revision: string;
  targetMembers: readonly string[];
}

/** Expand one hierarchy parent from observed finer-grained source data. */
export interface QueryDrilldown {
  hierarchyKey: string;
  revision: string;
  parentMemberId: string;
}

/** Ordered output field; earlier entries take precedence. */
export type QueryOrder =
  | { kind: "dimension"; dimensionId: string; direction: "asc" | "desc" }
  | { kind: "measure"; measureId: string; direction: "asc" | "desc" };

/** Override the default aggregation for one selected base measure. */
export interface AggregationOverride {
  measureId: string;
  operator: AggregationOperator;
}

export interface TemporalRange {
  dimensionId: string;
  /** Canonical period IDs. Bounds default to inclusive. */
  start?: string;
  end?: string;
  includeStart?: boolean;
  includeEnd?: boolean;
}

/** A JSON-only semantic request. No physical source names or executable code. */
export interface NumericRange {
  dimensionId: string;
  start?: number;
  end?: number;
  includeStart?: boolean;
  includeEnd?: boolean;
}
export const comparabilityCriteria = [
  "geographic-grain",
  "canonical-members",
  "observation-period",
  "measure-unit",
  "measure-concept",
] as const;

export type ComparabilityCriterion = (typeof comparabilityCriteria)[number];
export interface QueryComparability {
  mode: "report" | "require";
  criteria: readonly ComparabilityCriterion[];
  /** Explicit geographic axis; required for either geographic criterion. */
  geographyDimensionId?: string;
}
export interface ComparabilityEvidence {
  criterion: ComparabilityCriterion;
  status: "PASS" | "MISMATCH" | "UNKNOWN";
  reason: "equal" | "different" | "missing-evidence" | "needs-multiple-sources";
  /** One entry per compared input, sorted by dataset then measure, if applicable. */
  inputs: readonly {
    datasetId: string;
    measureId?: string;
    /** Declared grain, canonical unit, or measure concept; null when missing. */
    value?: string | null;
    /** Count of distinct canonical members or observation-time signatures. */
    distinctCount?: number | null;
  }[];
}

export interface QuerySpec {
  version: 1;
  dimensions: readonly string[];
  measures: readonly string[];
  aggregationOverrides?: readonly AggregationOverride[];
  filters?: readonly DiceSelection[];
  temporalRanges?: readonly TemporalRange[];
  numericRanges?: readonly NumericRange[];
  /** Explicit order for dropping axes with noncommuting aggregation policies. */
  reductionOrder?: readonly string[];
  temporalRollups?: readonly { dimensionId: string; to: TemporalGranularity }[];
  drilldown?: QueryDrilldown;
  rollups?: readonly QueryRollup[];
  calculatedMeasures?: readonly CalculatedMeasureDefinition[];
  measureFilter?: MeasurePredicate;
  join?: JoinMode;
  /** Required for left/right joins: identifies the preserved source semantically. */
  joinAnchor?: string;
  topN?: TopNOptions;
  orderBy?: readonly QueryOrder[];
  limit?: number;
  comparability?: QueryComparability;
}

/** Metadata for one immutable, canonical source; no rows or loader. */
export interface QuerySource {
  snapshot: DatasetSnapshot & { revision: string };
  dimensions: readonly string[];
  temporalGranularities?: Readonly<Record<string, TemporalGranularity>>;
  numericUnits?: Readonly<Record<string, string>>;
  geographicGrains?: Readonly<Record<string, string>>;
  measures: readonly MeasureDefinition[];
  schemaRevisions: readonly string[];
  concordanceRevisions: readonly string[];
}
export interface QueryCatalog {
  sources: readonly QuerySource[];
  hierarchies?: readonly Hierarchy[];
}
export interface QueryPlanSource {
  source: QuerySource;
  measureIds: readonly string[];
}
export type QueryStep =
  | "filter-dimensions"
  | "integrate"
  | "drilldown"
  | "rollup"
  | "temporal-rollup"
  | "aggregate"
  | "calculate"
  | "filter-measures"
  | "top-n"
  | "order"
  | "limit"
  | "project";
export interface QueryPlan {
  version: 1;
  query: QuerySpec;
  sources: readonly QueryPlanSource[];
  steps: readonly QueryStep[];
}
/** Full-snapshot acquisition request; selections are informational hints. */
export interface QuerySourceRequest extends QueryPlanSource {
  filters: readonly DiceSelection[];
}

/**
 * Host-owned, revision-pinned data acquisition. `sources` may describe a whole
 * authorized catalog; only the sources selected by the plan are loaded, and
 * the plan must match a fresh plan over `sources` exactly. A load must return
 * the complete canonical cube at its original grain, with every declared
 * measure and provenance; no truncation, filtering, projection or aggregation
 * is permitted in loadSource.
 */
export interface DataProvider {
  readonly sources: readonly QuerySource[];
  loadSource(request: QuerySourceRequest): Promise<CanonicalCube>;
  /** Optional, per-source optimization. The full loader remains the fallback. */
  pushdown?: SourcePushdownProvider;
}

/** Opt in only to operations with exactly equivalent canonical semantics. */
export interface SourcePushdownCapabilities {
  filter?: boolean;
  project?: boolean;
  aggregate?: boolean;
  /** Explicit operator support; omitted means legacy sum/count/average only. */
  aggregateOperators?: readonly AggregationOperator[];
}

/** Exact source operation contract; no physical names or backend syntax. */
export interface SourcePushdownPlan {
  filters: readonly DiceSelection[];
  measureIds: readonly string[];
  /** Absent means original grain; [] means scalar aggregation. */
  aggregateDimensions?: readonly string[];
}

export interface SourcePushdownRequest extends QuerySourceRequest {
  pushdown: SourcePushdownPlan;
}

export type SourcePushdownResult =
  | { kind: "unsupported" }
  | { kind: "subset"; cube: CanonicalCube }
  | { kind: "aggregate"; cube: AggregatedCube };

/**
 * Trusted host adapter. Results must be complete for the requested operation,
 * at the pinned revision, with original provenance and deterministic semantics.
 * Only an explicit unsupported result triggers full-snapshot fallback.
 */
export interface SourcePushdownProvider {
  capabilities(source: QuerySource): SourcePushdownCapabilities;
  load(request: SourcePushdownRequest): Promise<SourcePushdownResult>;
}

export type QueryInputs = {
  /**
   * Host-authorized sources. May describe a whole catalog: only the sources
   * the plan selects are loaded.
   */
  provider: DataProvider;
  hierarchies?: readonly Hierarchy[];
  /**
   * Budget overrides for this query only, merged over `UDC_LIMITS`. Raise them
   * when the host has the memory and time for larger sources; lower them to
   * protect a shared server. Unknown names and non-positive values fail.
   */
  limits?: Partial<UdcLimits>;
};
type QueryObservation = AnalyticalCube["observations"][number];
type QueryValue = QueryObservation["values"][string];

/** Terminal result, not a cube that may be implicitly re-aggregated. */
export interface QueryResult {
  stage: "query-result";
  comparability?: readonly ComparabilityEvidence[];
  inputStage: AnalyticalCube["stage"];
  dimensions: readonly Dimension[];
  measures: readonly MeasureDefinition[];
  observations: readonly {
    coordinate: QueryObservation["coordinate"];
    cellKey: string;
    values: Readonly<Partial<Record<string, QueryValue>>>;
    presence?: import("./types").JoinPresence;
  }[];
  snapshots: AnalyticalCube["snapshots"];
  schemaRevisions: AnalyticalCube["schemaRevisions"];
  concordanceRevisions: AnalyticalCube["concordanceRevisions"];
  hierarchyRollups?: import("./types").AggregatedCube["hierarchyRollups"];
  join?: JoinMode;
  /** Legacy single-calculation metadata. */
  definition?: CalculatedMeasureDefinition;
  /** Multiple calculations in deterministic dependency order. */
  definitions?: readonly CalculatedMeasureDefinition[];
}

// Keep the public expression contract identical to the existing operator.
export type QueryExpression = MeasureExpression;
