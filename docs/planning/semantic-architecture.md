# Proposed semantic architecture

Status: design exploration. Interfaces below are sketches, not exported types or promised API changes.

## Responsibility boundaries

```mermaid
flowchart TD
    App["Applications and agents"] --> Host["Catalog and governance host"]
    Host --> Kernel["UDC semantic kernel"]
    Kernel --> Adapter["Execution adapters"]
    Adapter --> Store["Distributed physical data"]
    Adapter --> Kernel
```

| Layer        | Owns                                                                                    | Does not own                                              |
| ------------ | --------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| Kernel       | Identity, semantic types, mappings, aggregation, query AST, validation, proof contracts | HTTP, credentials, database, UI, geometry or array engine |
| Catalog host | Registry, authorization, licensing, search, review workflow, immutable revisions        | Hidden analytical rules                                   |
| Adapter      | Parsing, SQL/Arrow/Parquet, SDMX/CSVW, array/spatial operations, caching                | Silent approximation or semantic changes                  |
| Client       | Discovery, ambiguity resolution, provenance, visualization, agent interaction           | Bypassing host authorization or kernel validation         |

## Measurement ontology

```mermaid
flowchart TD
    Concept["Measure concept"] --> Spec["Measurement specification"]
    Spec --> Facet["Observation facet"]
    Spec --> Obs["Observation"]
    Facet --> Obs
    Coord["Canonical coordinate and grain"] --> Obs
    Support["Observation support"] --> Obs
    Obs --> Derivation["Pinned provenance / derivation"]
```

Population is a concept; resident population, all ages, July 1 stock is a specification; UN WPP revision and medium variant are facets. A facet may qualify comparability rather than merely identify a provider.

```ts
// Illustrative only; referenced types are also proposed.
interface MeasureSpecification {
  id: SemanticId;
  concept: SemanticId;
  valueType:
    | "number"
    | "boolean"
    | "ordinal"
    | "categorical"
    | "text"
    | "geometry"
    | "vector"
    | "distribution";
  quantityKind?: SemanticId;
  unit?: SemanticId;
  scale?: number;
  population?: { universe: SemanticId; constraints: SemanticConstraint[] };
  statistic?: {
    kind:
      | "count"
      | "sum"
      | "mean"
      | "median"
      | "rate"
      | "ratio"
      | "index"
      | "stock"
      | "flow"
      | "quantile"
      | "estimate";
    numerator?: SemanticId;
    denominator?: SemanticId;
  };
  qualifiers: Record<string, SemanticValue>;
  observationSupport?: TemporalSupportPolicy;
  aggregation: AggregationAlgebra;
  uncertainty?: UncertaintyModel;
}
```

The current MeasureDefinition carries unit and aggregation, with temporal support and constant qualifiers. Extend without equating methods or multiplying concept IDs by every source vintage. IDs should be stable, namespaced and typed; labels/aliases carry locale, authority and validity; revisions pin meaning. Roles identify origin and destination independently even when both use one member scheme.

## Value states and quantities

Current numeric/null values and sparse absence remain distinct. Proposed value state separates availability from quality so estimates can be present and provisional simultaneously:

```ts
type ObservationValue<T> =
  | {
      state: "present";
      value: T;
      quality?: SemanticId[];
      uncertainty?: Uncertainty;
    }
  | { state: "missing" | "suppressed"; reason?: SemanticId }
  | { state: "notApplicable" }
  | { state: "structuralZero"; value: 0 };
```

Preserve true zero, suppression, missingness and explicit quality flags. Non-numeric values permit only type-appropriate operators. Native exact numeric coordinates already exist; intervals, units, bins and reductions remain separate work. Quantity dimensions and scale derive from QUDT/UCUM references; reject incompatible quantities, affine conversion used as a multiplier, and missing contextual factors (currency, PPP, price base).

## Grain and aggregation

Declare unique observation keys and functional dependencies, e.g. country/year/sex/age band determines a fact; country at a pinned classification edition determines region. Never infer dependencies from labels or a partial sample. Use a declared or verified uniqueness proof. Many-to-many bridges require explicit semantics.

```ts
type AggregationAlgebra =
  | { kind: "sum"; additiveOver: SemanticId[] }
  | {
      kind: "stock";
      overTime: "first" | "last" | "nearest";
      additiveOver: SemanticId[];
    }
  | { kind: "weightedMean"; weightMeasure: SemanticId }
  | { kind: "ratioOfSums"; numerator: SemanticId; denominator: SemanticId }
  | {
      kind: "mergeable";
      stateType: SemanticId;
      merge: SemanticId;
      finalize: SemanticId;
    }
  | { kind: "nonAggregatable"; reason: string };
```

Sketches do not yet express all axis-specific combinations. Each reduction must declare compatible dimensions, states, empty and zero-denominator behavior, temporal support, and missingness/uncertainty policy. Existing accumulators and per-axis policies are the migration foundation. Aggregate only if measure algebra and hierarchy coverage/disjointness justify it.

## Concordances and hierarchies

Existing reviewed concordances and directed revision-pinned hierarchies remain authoritative. Extend identity resolution with nonidentity relations rather than relaxing exact-match requirements.

```ts
interface MappingEdge {
  source: MemberRef;
  target: MemberRef;
  relation:
    | "identity"
    | "exact"
    | "close"
    | "broader"
    | "narrower"
    | "overlap"
    | "allocation"
    | "approximate";
  validDuring?: TemporalInterval;
  weight?: number;
  weightMeasure?: SemanticId;
  method?: SemanticId;
  confidence?: number;
  evidence: EvidenceRef[];
  review: {
    state: "proposed" | "approved" | "rejected";
    revision: RevisionId;
    reviewer?: AgentRef;
  };
}
```

Exact approved mappings may compose only under explicit policy; broad/narrow and approximate edges never establish identity. Allocation requires source and target editions, measure basis, nonnegative finite weights, coverage/residual policy, and evidence. Validate conflicting approved targets, incompatible cycles and expired edges. A hierarchy is a revisioned DAG with optional levels and temporal edges; non-strict or ragged topology requires proof of coverage and multiplicity. Do not sum overlapping or mixed ancestor/descendant inputs.

## Time, geography and uncertainty

Current Gregorian UTC half-open intervals, calendar membership and stock/flow distinctions are a strong base. Add fiscal/ISO/custom calendars, irregular support, declared resampling and interpolation, lag/window policies and vintage/transaction validity distinct from observation/retrieval time. A fiscal year ending in June is not a calendar year. Require immutable as-of selections.

Geographic identity remains separate from geometry references. Add CRS, boundary edition, geometry role and validity. Spatial adapters may provide containment, nearest, intersection, area/population allocation or regridding only with method, input revisions and measure-specific proof. External coverage references include immutable asset, axes, coordinate bounds, physical quantities and adapter capability; do not materialize every cell.

Uncertainty binds estimates to confidence intervals, variance, covariance or replicate weights. Propagate only where estimator rules are established. Keep an explicit unsupported state rather than fabricate precision.

## Derivation evidence and migration

Result cells reference immutable source snapshots, mapping/hierarchy revisions, operation versions, weights, operands, aggregation states and warnings. Use a bounded DAG with deterministic identifiers and controlled provenance access. Preserve the terminal-result rule and current v1 behavior; future serialized contracts require explicit versioning and migration fixtures.

See [foundations](../research/statistical-semantics.md), [planner](semantic-query-planner.md), [conformance](conformance-suite.md), and [roadmap](roadmap.md).

## Planetary extensions

The [planetary architecture](planetary-architecture.md) extends the proposed measurement specification with explicit spatial support, reference frames, operation-specific extensivity, forecast origin, worldline identity, observing-system and privacy metadata. It does not replace the current model. Keep sovereign trust, execution and asset retention outside the kernel.

## Planetary formal extensions

The existing MeasureSpecification, coordinates, revisions and evidence remain the sole ontology foundation. [Formal planetary contracts](planetary-architecture.md) extend axis-specific support and algebra, migration proof, uncertainty representation, incremental operators and worldline comparison; privacy, perspective and reproducibility are typed orthogonal contexts; verification policy governs external evidence. Schema mapping and signed manifests do not imply numerical or causal validity. Preserve strict v1 and dependency-free core. See [planner](semantic-query-planner.md).
