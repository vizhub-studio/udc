# Proposed planetary reference architecture

Status: future design. No new public types or runtime behavior. Preserve the current [semantic architecture](semantic-architecture.md) and strict v1 as the foundation; these are extensions, not a competing engine.

```mermaid
flowchart TD
    Client["Applications and scientific agents"] --> Federation["Sovereign federation and policy"]
    Federation --> Catalog["Catalog and governance"]
    Catalog --> Kernel["Portable UDC semantic kernel"]
    Kernel --> Adapter["External execution adapters"]
    Adapter --> Assets["Distributed assets, streams and models"]
    Adapter --> Kernel
    Kernel --> Federation
```

| Layer | Contract |
| --- | --- |
| Clients | Intent, explicit assumptions, alternatives, explanations |
| Federation | Host authorization, trust, local execution, privacy ledger and disclosure |
| Catalog | Semantic identities, reviewed mappings, immutable references, discovery |
| Kernel | Deterministic typed support/measure algebra, query proof obligations, evidence validation and refusal |
| Execution | Physical solvers, geospatial/array engines, SQL, streaming, cryptographic operations, bounded retrieval |

No HTTP, numerical solver, raster store, distributed state, AI inference, arbitrary code evaluator, authorization system or crypto hardware in the core. External proof checking uses a pure contract and host-supplied trusted verification, never a credential.

## Illustrative contract

```ts
type SpatialConcept = "location" | "field" | "object" | "event" | "network";
type Frame = "grid" | "mesh" | "dggs" | "zone" | "trajectory";
type SupportAlgebra = "extensive" | "intensive" | "ratio" | "nonAggregatable";

interface PlanetaryMeasureExtension {
  concepts: SpatialConcept[];
  support: {
    frame: Frame;
    referenceSystem: SemanticId;
    verticalReference?: SemanticId;
    supportRevision: RevisionId;
    cellMethod?: SemanticId;
    weightMeasure?: SemanticId;
    boundaryEdition?: RevisionId;
    perspective?: SemanticId;
  };
  reductions: { axis: SemanticId; algebra: SupportAlgebra; method: SemanticId }[];
  time: {
    calendar: SemanticId;
    supportType: "instant" | "intervalTotal" | "intervalMean" | "climatology" | "rolling";
    requiredLag?: Duration;
  };
  epistemic: {
    kind: "observation" | "reanalysis" | "forecast" | "counterfactual" | "scenario";
    worldlineId: SemanticId;
    observingSystem?: RevisionId;
    privacyRelease?: RevisionId;
  };
  uncertainty?: UncertaintyModelRef;
}
```

The extension attaches to the existing proposed MeasureSpecification, not a second independent measure identity. Referenced types are illustrative. Value state, support coordinate and vintage references remain orthogonal. Extensivity is axis/operation-specific. Perspective and boundary edition are required when meaning depends on them. Forecast coordinates carry initialization separately; scenario type is not identity.

## Planner contract extensions

Check support and role compatibility, coverage and multiplicity, conservation for declared extensive operators, weight/denominator support, coordinate transforms, temporal and worldline compatibility, accounting reconciliation, covariance requirements, privacy release constraints, provider capability and authorization evidence. A plan must distinguish exact, explicitly approximate, uncertain and unresolved outcomes. Never promote a policy choice to factual certainty. Output bounds and proof complexity remain limited even when remote asset size is enormous.

Interoperability profiles: CF/UGRID, DGGS, Moving Features, OMS/SensorThings, CMIP7 controlled vocabularies, WHG/Overture; virtualized assets via Polytope, Zarr/Icechunk and Iceberg; DBSP/Differential Dataflow change adapters; Gaia-X-aligned host federation. See [standards](../research/interoperability-standards.md) and [roadmap](roadmap.md).

The existing A–H foundation is a prerequisite, not a phase barrier; individual I–L dependencies govern. [Virtual execution](virtualized-execution.md), [incremental execution](incremental-execution.md), [sovereign federation](sovereign-federation.md) and [planetary conformance](planetary-conformance.md) specify boundaries and gates.
