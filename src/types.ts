/** Pure, version-pinned semantic observation model. No IO or server imports. */
/** Dataset identity independent of any particular catalog or hosting platform. */
export interface DatasetSnapshot {
  datasetId: string;
  /** Optional immutable revision of the source. */
  revision?: string;
  /** Optional namespaced identity of the origin, not a fetch URL. */
  sourceId?: string;
  /** VizHub-provenance fields retained for existing integrations. */
  vizId?: string;
  commitId?: string;
  sourceKey?: string;
}
export interface Dimension {
  id: string;
  name: string;
  temporalGranularity?: TemporalGranularity;
  numericUnit?: string;
  /** Optional reviewed geographic level identity, not a display label. */
  geographicGrain?: string;
}
export type TemporalGranularity = "year" | "quarter" | "month" | "day";
export interface TemporalMapping {
  granularity: TemporalGranularity;
  format: string;
  version?: 1;
  locale?: string;
}
export interface Codelist {
  id: string;
  revision: string;
}
export interface CodedMemberRef {
  kind: "coded";
  dimensionId: string;
  codelistId: string;
  codelistRevision: string;
  code: string;
}
export interface Member {
  kind: "canonical";
  dimensionId: string;
  id: string;
}
export interface TemporalMemberRef {
  kind: "temporal";
  dimensionId: string;
  /** Original source value, retained in provenance. */
  code: string;
  period: string;
  temporal: TemporalMapping;
  codelistId?: never;
  codelistRevision?: never;
}
export interface NumericMapping {
  unit: string;
}
export interface NumericMemberRef {
  kind: "numeric";
  dimensionId: string;
  code: string;
  value: number;
  numeric: NumericMapping;
  codelistId?: never;
  codelistRevision?: never;
}
export type SourceMemberRef =
  CodedMemberRef | TemporalMemberRef | NumericMemberRef;
export type MemberRef = SourceMemberRef | Member;
export interface Coordinate<T extends MemberRef> {
  members: readonly T[];
}
export type CellKey = string;
export type DimensionFieldMapping = {
  field: string;
  dimension: Dimension;
} & (
  | { codelist: Codelist; temporal?: never; numeric?: never }
  | { temporal: TemporalMapping; codelist?: never; numeric?: never }
  | { numeric: NumericMapping; codelist?: never; temporal?: never }
);
/** Native calendar coordinate shared by every row of one source schema. */
export interface ConstantTemporalDimensionMapping {
  dimension: Dimension;
  granularity: TemporalGranularity;
  /** Canonical member ID, for example day:2020-10-01. Not an instant. */
  period: string;
}
/** An explicit roll-up rule for non-null measure values. */
export type AggregationOperator =
  "sum" | "count" | "average" | "none" | "min" | "max";

/** OWL-Time inspired semantics; a duration is a quantity, not a time position. */
export type TemporalObservationKind =
  "stock" | "intervalTotal" | "intervalAverage" | "duration" | "ratio";
export type AxisAggregation =
  | "sum"
  | "average"
  | "min"
  | "max"
  | "none"
  | "first"
  | "last"
  | "firstNonEmpty"
  | "lastNonEmpty";
export type ObservationTime =
  | { kind: "instant"; at: string; referenceSystem: "gregorian-utc" }
  | {
      kind: "interval";
      start: string;
      end: string;
      referenceSystem: "gregorian-utc";
    };
export type ObservationTimeMapping =
  | { kind: "instant"; field: string }
  | { kind: "interval"; startField: string; endField: string }
  | { kind: "calendarPeriod"; dimensionId: string }
  /** Midnight UTC on an explicit month/day of a native annual member. */
  | {
      kind: "calendarInstant";
      dimensionId: string;
      month: number;
      day: number;
    };

export interface MeasureDefinition {
  id: string;
  name: string;
  /** Canonical unit at the declared observation grain. */
  unit: string;
  /** Default roll-up policy; none prohibits roll-up unless explicitly overridden by a query. */
  aggregation: AggregationOperator;
  temporalObservation?: TemporalObservationKind;
  aggregationByDimension?: Readonly<Record<string, AxisAggregation>>;
  /** Optional reviewed concept identity shared only by equivalent measures. */
  comparisonConcept?: string;
}
/** Explicit source-coded coordinate supplied by a physical measure column. */
export interface ConstantDimensionQualifier {
  dimension: Dimension;
  codelist: Codelist;
  code: string;
}
export interface MeasureFieldMapping {
  /** Complete tuple of constant coordinates for this field, if any. */
  qualifiers?: readonly ConstantDimensionQualifier[];
  field: string;
  measure: MeasureDefinition;
  scale: number;
  /** Exact source tokens (after trimming) explicitly representing unavailable values. */
  missingValueTokens?: readonly string[];
  observationTime?: ObservationTimeMapping;
}
/** Collection-level metadata, never an observation coordinate. */
export interface FactTableCoverage {
  years?: { start: number; end: number };
  geographicArea?: string;
}
export interface FactTableDeclaration {
  grain: string;
  attributes?: readonly string[];
  coverage?: FactTableCoverage;
}
export interface SemanticSchema {
  factTable?: FactTableDeclaration;
  id: string;
  revision: string;
  dimensions: readonly DimensionFieldMapping[];
  constantTemporalDimensions?: readonly ConstantTemporalDimensionMapping[];
  measures: readonly MeasureFieldMapping[];
}
export interface MeasureProvenance {
  snapshot: DatasetSnapshot;
  sourceRow: number; // 1-based data row; header excluded
  /** Original physical measure column for a normalized qualified observation. */
  sourceField?: string;
  sourceCoordinate: Coordinate<SourceMemberRef>;
  schemaId: string;
  schemaRevision: string;
  measureId: string;
  unit: string;
  concordanceRevision?: string;
  mappingRevisions?: readonly string[];
  observationTime?: ObservationTime;
}
export interface MeasureValue {
  value: number | null;
  provenance: MeasureProvenance;
}
export interface Observation<T extends MemberRef> {
  coordinate: Coordinate<T>;
  cellKey: CellKey;
  values: Readonly<Record<string, MeasureValue>>;
}
export interface CubeBase<T extends MemberRef> {
  dimensions: readonly Dimension[];
  measures: readonly MeasureDefinition[];
  observations: readonly Observation<T>[];
  snapshots: readonly DatasetSnapshot[];
  schemaRevisions: readonly string[];
  concordanceRevisions: readonly string[];
}
export interface SourceCube extends CubeBase<SourceMemberRef> {
  stage: "source";
}
export interface FactRow extends Observation<SourceMemberRef> {
  /** Physical row identity within the source snapshot; cellKey may repeat. */
  sourceRow: number;
  attributes: Readonly<Record<string, string>>;
}
export interface SourceFactTable extends Omit<
  CubeBase<SourceMemberRef>,
  "observations"
> {
  stage: "source-fact";
  grain: string;
  coverage?: FactTableCoverage;
  rows: readonly FactRow[];
}
export interface CanonicalCube extends CubeBase<Member> {
  stage: "canonical";
}

/**
 * A non-inner join deliberately has a distinct stage. Missing measure keys mean
 * that the source has no observation at this coordinate; a present MeasureValue
 * with value: null means the source observed the coordinate but reported null.
 * No synthetic value or provenance is created for an absent observation.
 */
export interface JoinPresence {
  /** Binary compatibility; for N-way joins these describe the two groups. */
  readonly left: boolean;
  readonly right: boolean;
  /** Present for N-way joins, in deterministic input order. */
  readonly sources?: readonly {
    datasetId: string;
    present: boolean;
  }[];
}

export interface SparseIntegratedObservation {
  coordinate: Coordinate<Member>;
  cellKey: CellKey;
  values: Readonly<Partial<Record<string, MeasureValue>>>;
  presence: JoinPresence;
}

/** Outer-join outputs cannot masquerade as complete CanonicalCubes. */
export interface SparseIntegratedCube extends Omit<
  CubeBase<Member>,
  "observations"
> {
  stage: "sparse-integrated";
  join: "left" | "right" | "full";
  observations: readonly SparseIntegratedObservation[];
}
/**
 * A single dataset of already-canonical coordinates. Unlike SourceCube,
 * this may contain no measures and may repeat coordinates (e.g. source rows
 * that differ on an axis not retained by the coverage query).
 * Callers must use explicitly reviewed, exact canonical mappings.
 */
export interface CanonicalCoordinateDataset {
  stage: "coordinate-dataset";
  snapshot: DatasetSnapshot;
  dimensions: readonly Dimension[];
  coordinates: readonly Coordinate<Member>[];
  schemaRevisions?: readonly string[];
  concordanceRevisions?: readonly string[];
}

/** One unique projected coordinate from a single dataset. */
export interface DatasetCoverageCoordinate {
  coordinate: Coordinate<Member>;
  cellKey: CellKey;
  /** Number of source observations collapsing to this coordinate. */
  sourceCoordinateCount: number;
}

/** Coordinate presence is neither a measure nor a numeric aggregation. */
export interface ProjectedDatasetCoverage {
  stage: "dataset-coverage";
  snapshot: DatasetSnapshot;
  dimensions: readonly Dimension[];
  coordinates: readonly DatasetCoverageCoordinate[];
  schemaRevisions: readonly string[];
  concordanceRevisions: readonly string[];
}

/** A cell in the union of selected, authorized dataset coordinates. */
export interface DatasetCoverageObservation {
  coordinate: Coordinate<Member>;
  cellKey: CellKey;
  datasetCount: number;
  /** Sorted distinct dataset identities, never repeated source rows. */
  datasetIds: readonly string[];
}

/** Not a CanonicalCube; no numeric value or synthetic observation is created. */
export interface DatasetCoverageSummary {
  stage: "coverage-summary";
  dimensions: readonly Dimension[];
  observations: readonly DatasetCoverageObservation[];
  snapshots: readonly DatasetSnapshot[];
}

/** Reusable sufficient statistics for compositional roll-ups. */
export interface AggregateAccumulator {
  /** Zero for min/max, which do not need a sum. */
  sum: number;
  count: number;
  /** Required for min/max: null iff count is zero. */
  extremum?: number | null;
  /** The operator whose sufficient statistics are carried by this cell. */
  operator?: AxisAggregation;
  /** Ordered selection is carried across reductions at the same temporal axis. */
  selectedPeriod?: string;
}
/** Versioned hierarchy evidence actually used by one roll-up. */
export interface HierarchyRollupEvidence {
  key: string;
  dimensionId: string;
  revision: string;
  edition?: string;
  edges: readonly import("./hierarchy").HierarchyEdge[];
}
/** Aggregated observations never masquerade as single-source observations. */
export interface AggregatedMeasureValue {
  value: number | null;
  state: AggregateAccumulator;
  contributors: readonly MeasureProvenance[];
}
export interface AggregatedObservation {
  coordinate: Coordinate<Member>;
  cellKey: CellKey;
  values: Readonly<Record<string, AggregatedMeasureValue>>;
}
export interface AggregatedCube {
  stage: "aggregated";
  hierarchyRollups?: readonly HierarchyRollupEvidence[];
  dimensions: readonly Dimension[];
  measures: readonly MeasureDefinition[];
  observations: readonly AggregatedObservation[];
  snapshots: readonly DatasetSnapshot[];
  schemaRevisions: readonly string[];
  concordanceRevisions: readonly string[];
}

export type Relationship =
  "exact" | "close" | "broader" | "narrower" | "related";
export interface CodeMapping {
  source: CodedMemberRef;
  target?: CodedMemberRef;
  canonical?: Member;
  relationship: Relationship;
  verified: boolean;
  revision: string;
  provenance: string;
  effectiveFrom?: string; // inclusive ISO date YYYY-MM-DD
  effectiveTo?: string;
}
export type Resolution =
  | { status: "resolved"; member: Member; mappingRevisions: readonly string[] }
  | { status: "unresolved"; reason: string }
  | { status: "conflict"; reason: string };
export interface Concordance {
  revision: string;
  resolve(ref: CodedMemberRef): Resolution;
}
