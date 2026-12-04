# Public API

All documented functions and types are exported from `@vizhub/udc` and `src/index.ts`. The source contains zero server/framework imports and no CSV/TSV parser. `createCube` accepts already-parsed records.

| Export                    | Signature / behavior                                                                                                                |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `createCube`              | `(rows, semanticSchema, datasetSnapshot) => SourceCube`                                                                             |
| `validateSemanticSchema`  | `(schema: SemanticSchema, columns?: readonly string[]) => void`; validates IDs, field coverage, aggregation declarations and limits |
| `getCellKey`              | `(coordinate) => CellKey` with stable `udc-cell-v1:` prefix                                                                         |
| `codedRef`                | Create `CodedMemberRef` for dimension/codelist/revision/code                                                                        |
| `canonicalMember`         | Create canonical `Member` for dimension/member ID                                                                                   |
| `memberIdentity`          | `(member: MemberRef) => string`; canonical identity string used inside cell keys                                                    |
| `resolveConcordance`      | `(mappings, {revision, at?}) => Concordance`                                                                                        |
| `canonicalizeCube`        | `(source, concordance) => CanonicalCube`                                                                                            |
| `integrateCubes`          | `(a, b, {join:"inner"}) => CanonicalCube`; `left`/`right`/`full` return `SparseIntegratedCube`                                      |
| `aggregateCube`           | `(canonicalOrAggregatedCube, retainDimensionIds) => AggregatedCube`; explicitly reduce coordinates using declared measure policies  |
| `createHierarchy`         | `(definition: HierarchyDefinition) => Hierarchy`; deterministic, validated canonical parent/ancestor traversal without IO           |
| `sliceCube`               | `(cube, member) => CanonicalCube or SparseIntegratedCube` (same stage as input)                                                     |
| `projectDatasetCoverage`  | `(singleCanonicalCubeOrCoordinateDataset, dimensionIds) => ProjectedDatasetCoverage` (one dataset)                                  |
| `countDatasetCoverage`    | `(projectedDatasets, outputDimensions) => DatasetCoverageSummary` (distinct dataset IDs at every observed coordinate)               |
| `UDC_LIMITS`              | Exported resource ceilings; see [limits](limitations.md)                                                                            |
| `UdcError`                | Typed exception with `code: UdcErrorCode`                                                                                           |
| `assertId`, `assertBound` | Low-level validators that throw `UdcError` on invalid identifiers or exhausted budgets                                              |

Exported types include `CanonicalCoordinateDataset`, `DatasetCoverageCoordinate`, `ProjectedDatasetCoverage`, `DatasetCoverageObservation`, `DatasetCoverageSummary`, `JoinMode`, `OuterJoinMode`, `SparseIntegratedObservation`, `SparseIntegratedCube`, `DatasetSnapshot`, `Dimension`, `Codelist`, `CodedMemberRef`, `Member`, `MemberRef`, `Coordinate`, `CellKey`, `DimensionFieldMapping`, `AggregationOperator`, `MeasureDefinition`, `MeasureFieldMapping`, `SemanticSchema`, `MeasureProvenance`, `MeasureValue`, `Observation`, `CubeBase`, `SourceCube`, `CanonicalCube`, `AggregateAccumulator`, `AggregatedMeasureValue`, `AggregatedObservation`, `AggregatedCube`, `Relationship`, `CodeMapping`, `Resolution`, `Concordance`, `ConcordanceContext`, `IntegrationOptions`, `UdcErrorCode`, `HierarchyDefinition`, `HierarchyEdgeInput`, `HierarchyEdge`, `HierarchyProvenance`, and `Hierarchy`.

`SemanticSchema` maps input columns to explicit `DimensionFieldMapping` and `MeasureFieldMapping` definitions. `MeasureDefinition` carries an ID, name, mandatory canonical unit and mandatory `aggregation: "sum" | "count" | "average" | "none" | "min" | "max"` declaration; each field mapping carries a scale. UDC does not infer column semantics. `assertUnit` validates canonical unit labels independently of identifiers: symbols such as `%`, `°C`, `kg/m²`, and `# Public API

All documented functions and types are exported from `@vizhub/udc` and `src/index.ts`. The source contains zero server/framework imports and no CSV/TSV parser. `createCube` accepts already-parsed records.

| Export                    | Signature / behavior                                                                                                                |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `createCube`              | `(rows, semanticSchema, datasetSnapshot) => SourceCube`                                                                             |
| `validateSemanticSchema`  | `(schema: SemanticSchema, columns?: readonly string[]) => void`; validates IDs, field coverage, aggregation declarations and limits |
| `getCellKey`              | `(coordinate) => CellKey` with stable `udc-cell-v1:` prefix                                                                         |
| `codedRef`                | Create `CodedMemberRef` for dimension/codelist/revision/code                                                                        |
| `canonicalMember`         | Create canonical `Member` for dimension/member ID                                                                                   |
| `memberIdentity`          | `(member: MemberRef) => string`; canonical identity string used inside cell keys                                                    |
| `resolveConcordance`      | `(mappings, {revision, at?}) => Concordance`                                                                                        |
| `canonicalizeCube`        | `(source, concordance) => CanonicalCube`                                                                                            |
| `integrateCubes`          | `(a, b, {join:"inner"}) => CanonicalCube`; `left`/`right`/`full` return `SparseIntegratedCube`                                      |
| `aggregateCube`           | `(canonicalOrAggregatedCube, retainDimensionIds) => AggregatedCube`; explicitly reduce coordinates using declared measure policies  |
| `createHierarchy`         | `(definition: HierarchyDefinition) => Hierarchy`; deterministic, validated canonical parent/ancestor traversal without IO           |
| `sliceCube`               | `(cube, member) => CanonicalCube or SparseIntegratedCube` (same stage as input)                                                     |
| `projectDatasetCoverage`  | `(singleCanonicalCubeOrCoordinateDataset, dimensionIds) => ProjectedDatasetCoverage` (one dataset)                                  |
| `countDatasetCoverage`    | `(projectedDatasets, outputDimensions) => DatasetCoverageSummary` (distinct dataset IDs at every observed coordinate)               |
| `UDC_LIMITS`              | Exported resource ceilings; see [limits](limitations.md)                                                                            |
| `UdcError`                | Typed exception with `code: UdcErrorCode`                                                                                           |
| `assertId`, `assertBound` | Low-level validators that throw `UdcError` on invalid identifiers or exhausted budgets                                              |

Exported types include `CanonicalCoordinateDataset`, `DatasetCoverageCoordinate`, `ProjectedDatasetCoverage`, `DatasetCoverageObservation`, `DatasetCoverageSummary`, `JoinMode`, `OuterJoinMode`, `SparseIntegratedObservation`, `SparseIntegratedCube`, `DatasetSnapshot`, `Dimension`, `Codelist`, `CodedMemberRef`, `Member`, `MemberRef`, `Coordinate`, `CellKey`, `DimensionFieldMapping`, `AggregationOperator`, `MeasureDefinition`, `MeasureFieldMapping`, `SemanticSchema`, `MeasureProvenance`, `MeasureValue`, `Observation`, `CubeBase`, `SourceCube`, `CanonicalCube`, `AggregateAccumulator`, `AggregatedMeasureValue`, `AggregatedObservation`, `AggregatedCube`, `Relationship`, `CodeMapping`, `Resolution`, `Concordance`, `ConcordanceContext`, `IntegrationOptions`, `UdcErrorCode`, `HierarchyDefinition`, `HierarchyEdgeInput`, `HierarchyEdge`, `HierarchyProvenance`, and `Hierarchy`.

`SemanticSchema` maps input columns to explicit `DimensionFieldMapping` and `MeasureFieldMapping` definitions. `MeasureDefinition` carries an ID, name, mandatory canonical unit and mandatory `aggregation: "sum" | "count" | "average" | "none" | "min" | "max"` declaration; each field mapping carries a scale.  are valid. Units must be nonblank, at most 128 UTF-16 code units, and contain neither surrounding whitespace nor control characters. Unit strings remain exact, case-sensitive labels; no conversion or aliasing is implied.

The `Resolution` result of a concordance has distinct `resolved`, `unresolved` and `conflict` statuses. Do not treat failure as an inferred match.

**Join result contract:** Omitted `join` and explicit `inner` still return a dense `CanonicalCube`. Other modes produce `SparseIntegratedCube` with `stage: "sparse-integrated"`, `join`, and per-coordinate `presence: {left, right}`. The `values` record omits all measures from an absent side. Use `Object.hasOwn(observation.values, measureId)` to distinguish absence from a present `MeasureValue` whose `value` is `null`. Only present measures carry source-row provenance; source snapshot/revision metadata is retained on the result. `sliceCube` preserves both sparse flags and omission. `aggregateCube` intentionally rejects sparse input until missingness and reduction policy are explicitly specified.

**Coverage contract:** `projectDatasetCoverage` accepts one `CanonicalCube` with exactly one source snapshot, or a `CanonicalCoordinateDataset` with canonical coordinates and no required measures. Its `retainDimensionIds` must be an explicitly selected subset of input axes. It returns distinct projected coordinates with `sourceCoordinateCount`, the selected dimension metadata, source snapshot identity, and source schema/concordance revisions. Empty dimensions are allowed: a nonempty dataset then contributes one global coordinate. Null-valued measures still count as _coordinate presence_, not a non-null-value claim.

`countDatasetCoverage` accepts only projected datasets sharing the _same_ dimension IDs, and produces sorted `{ cellKey, coordinate, datasetCount, datasetIds }` observations plus the source snapshot list. Repeated visualization uses of the same dataset ID count once. Conflicting source or semantic revisions for the same dataset ID fail rather than silently combine. Dataset-only Country inputs cannot be promoted to Country × Year; no missing-axis fanout or Cartesian product is inferred. Limits include per-dataset 10,000 input coordinates, 1,000 projected inputs per summary, 100,000 contributions and 20,000 resulting coordinates. Overflow fails with `UdcError("LIMIT")`, never truncates.

**Hierarchy contract:** The input specifies a `key`, `dimensionId`,
`revision`, optional classification `edition`, and row-level directed
`edges`. Each edge has canonical `child`/`parent` values and required
`provenance: { snapshot, sourceRow, mappingRevision }`; optionally include
both versioned `childSource` and `parentSource` coded references. The output
exposes deterministic, deduplicated `edges` with all distinct evidence,
`parent(memberOrId)` and `ancestors(memberOrId)`. Ancestors are nearest-first
and exclude the member itself. One child may have only one parent in a given
hierarchy revision, but multiple independent hierarchies may be constructed.
Cycles, self-parenting and cross-dimension edges throw `UdcError`.
Unrecognized members have no parent and no ancestors. Source row indices are
one-based. Input edge counts are bounded by `UDC_LIMITS.rows`.
The caller is responsible for resolving and approving canonical identities and
pinning revisions; this is not a row-to-member resolver, provenance authority,
hierarchy editor, or cube aggregation operation.

**Compatibility:** The 2014 functions `getMember`, `getCell`, `createThesaurus`, `mergeCubes`, `Hierarchy`, and `mergeHierarchies` are **not** provided as drop-in aliases. See [migration notes](migration-from-2014.md). Public stable semantic contracts should be versioned before introducing additional joins, aggregation, loader APIs or manifest formats.

## OLAP query operations

The public exports `diceCube`, `rollupCube`, `calculateMeasure`, `calculateMeasures`, `planCalculatedMeasures`, `DiceSelection`, `HierarchyRollupEvidence`, `MeasureExpression`, `CalculatedMeasureDefinition`, `CalculatedMeasureValue`, `CalculatedObservation`, and `CalculatedCube` are documented in [OLAP operations](olap.md). The calculated stage is deliberately distinct from canonical and aggregated stages.

The advanced exports `drilldownCube`, `filterCube`, `rankCube`, `topNCube`, `AnalyticalCube`, `MeasurePredicate`, `RankOptions`, `RankedObservation`, `TopNOptions` and `NavigableHierarchy` are documented in [OLAP operations](olap.md). The return type of `createHierarchy` adds children and descendants navigation without changing the structural base `Hierarchy` interface.

## Declarative query API

- `validateQuery(value)`: assert that unknown JSON conforms to QuerySpec v1.
- `describeQuerySource(cube)`: derive immutable catalog metadata from a canonical cube.
- `planQuery(query, catalog)`: resolve dependencies and produce an inspectable, JSON-serializable QueryPlan.
- `createInMemoryProvider(cubes)`: adapt selected revision-pinned canonical cubes to a `DataProvider`.
- `DataProvider`: selected source metadata, a full async canonical loader, and optional backend-neutral `SourcePushdownProvider`.
- `planSourcePushdown(plan, selected, capabilities)`: choose safe source-local operations; see [query language](query-language.md) for the exact-result contract.
- `executeQuery(plan, inputs)`: asynchronously acquire the selected sources, verify revision pins, and return a `Promise<QueryResult>`; `inputs.provider` is required.

See [query language](query-language.md) for fields, execution order, and limits.

`AggregationOverride` selects a base measure and an explicit operator for a query reduction. `AggregateAccumulator.extremum` is required for `min`/`max` states (null for zero non-null inputs); `sum` is zero in these states. Other accumulator shapes are unchanged. `SourcePushdownCapabilities.aggregateOperators` optionally advertises exact operator support.

## Canonical dimension hierarchies

`createHierarchy` accepts **explicit canonical member edges**, not inferred
geographic or industry relations. One named hierarchy is a single-parent,
acyclic forest within one dimension. Distinct classification systems use
distinct hierarchy keys.

```ts
import { canonicalMember, createHierarchy } from "@vizhub/udc";

const hierarchy = createHierarchy({
  key: "un-m49",
  dimensionId: "space",
  revision: "source-snapshot:v1",
  edition: "2026",
  edges: [
    {
      child: canonicalMember("space", "india"),
      parent: canonicalMember("space", "southern-asia"),
      provenance: {
        snapshot: { datasetId: "geography-2026", revision: "v1" },
        sourceRow: 1,
        mappingRevision: "approval:v1",
      },
    },
  ],
});

hierarchy.parent("india")?.id; // "southern-asia"
hierarchy.ancestors("india").map((member) => member.id);
```

Identical child-to-parent edges deduplicate while preserving each distinct
source-row provenance. Cycles, self-parents, conflicting parents, cross-dimension
identities and invalid revisions are rejected. Hosts must provide approved
relationships and stable canonical IDs; UDC neither authorizes nor materializes
member records. The hierarchy module itself does **not** perform cube rollups or source-code
translation; use the separate OLAP operators for cube queries. See [the hierarchy API](#canonical-dimension-hierarchies) and [semantics](concepts.md).

Inner joins return dense `CanonicalCube` values as before. Left/right/full joins return a distinct `SparseIntegratedCube`: `presence.left` and `presence.right` identify which source observed each coordinate. A source absent at a coordinate has **no measure property**; a present source reporting a null has a measure property whose `value` is `null`. Sparse results may be sliced, but cannot be implicitly aggregated or passed back as canonical input.

Coverage is separate from numeric integration. `projectDatasetCoverage` accepts a single-snapshot `CanonicalCube` or measure-less `CanonicalCoordinateDataset`, retains only selected canonical axes, and deduplicates coordinates within the dataset. `countDatasetCoverage` counts each dataset identity only once per coordinate, even when many source rows or visualization uses refer to the same dataset. It returns exact contributing dataset IDs for traceability. No Cartesian-product cells, inferred year coverage, implicit rollups, or numeric values are created.

The implementation deliberately rejects unknown or non-equivalent identifiers, duplicate measure identities, incompatible grains, ambiguous mappings and over-budget operations. There is no guesswork or implicit aggregation.

Failures throw a typed `UdcError` carrying a `UdcErrorCode` (`INVALID`, `LIMIT`, `DUPLICATE`, `UNRESOLVED`, `CONFLICT`, `INCOMPATIBLE`). `UDC_LIMITS` exposes the resource ceilings; inputs over budget fail rather than truncate. Low-level `assertId` and `assertBound` raise the same errors.

See also [geographic datasets](geographic-datasets.md) and the [query walkthrough](query-walkthrough.md).
