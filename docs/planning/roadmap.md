# Dependency-aware engineering roadmap

Status: all 68 candidates proposed, not implemented by this documentation change. Baseline: 3.7.0. P0 = foundations, P1 = high-value extensions, P2 = later breadth/scale. Priority is not a promise of delivery order: prerequisites always govern.

## Workstreams

```mermaid
flowchart TD
    A["A · Semantic foundation"] --> B["B · Aggregation"]
    A --> C["C · Mapping"]
    A --> D["D · Time, units, provenance"]
    B --> E["E · Safe planner"]
    C --> E
    D --> E
    C --> F["F · Interoperability"]
    E --> F
    D --> G["G · Geography and arrays"]
    C --> G
    E --> H["H · Agentic access"]
    F -.-> H
    G -.-> H
    B --> I["I · Planetary support"]
    G --> I
    F --> J["J · Virtual execution"]
    I --> J
    D --> K["K · Epistemic coordinates and streams"]
    E --> K
    I --> K
    J --> L["L · Sovereign federation and agents"]
    K --> L
    H --> L
    I --> M["M · Formal guarantees and verification"]
    J --> M
    K --> M
    L --> M
```

The diagram is thematic, not a strict phase barrier: individual dependencies below are authoritative; dotted edges are optional breadth. For example, D01 precedes C03, and metadata-only profiles can precede full cross-grain planning.

| ID  | Priority | Candidate                                           | Prerequisites           | Acceptance gate                                                                                    |
| --- | -------- | --------------------------------------------------- | ----------------------- | -------------------------------------------------------------------------------------------------- |
| A01 | P0       | Namespaced IDs and revisions                        | —                       | Stable typed identity, authority, aliases and language tags; reject conflicting revision/identity. |
| A02 | P0       | Measure concepts and specifications                 | A01                     | Separate concept/specification/facet; incompatible methods or universes never unify.               |
| A03 | P0       | Typed values and missingness                        | A01                     | Preserve absence, suppression, zero, quality and types across round trips.                         |
| A04 | P0       | Grain, keys and functional dependencies             | A01                     | Validate uniqueness and dependencies; reject duplicate keys and unsupported inference.             |
| A05 | P0       | Structured diagnostics                              | —                       | Stable machine-readable codes, alternatives and evidence; test determinism.                        |
| A06 | P0       | Role-playing dimensions                             | A01, A04                | Origin and destination remain distinct under filters and joins.                                    |
| B01 | P0       | Aggregation algebra                                 | A02, A03, A05           | Axis-specific additive/stock/mergeable/nonaggregatable contracts; preserve existing behavior.      |
| B02 | P0       | Weighted means and ratios of sums                   | B01, A04                | Carry sufficient states, reject incompatible denominators and handle zero.                         |
| B03 | P1       | Generalized hierarchy topology                      | A01, A04                | Revisioned ragged/non-strict DAG metadata; reject invalid cycles.                                  |
| B04 | P1       | Summarizability validation                          | B01, B03, A05           | Prove coverage and multiplicity or refuse overlapping/mixed-level rollups.                         |
| C01 | P0       | Generalized mapping relationships                   | A01, A05                | Distinguish exact, close, broad, narrow, overlap and allocation; preserve reviewed identity.       |
| C02 | P1       | Mapping composition and conflicts                   | C01                     | Relation-aware composition, validity, review evidence and conflict detection.                      |
| C03 | P1       | Weighted allocation crosswalks                      | C02, B01, D01           | Validate weights, measure basis, effective intervals and residual policy.                          |
| D01 | P1       | Calendars and temporal reference systems            | A01, A02                | Preserve UTC behavior; fiscal/ISO/custom intervals do not alias.                                   |
| D02 | P1       | Bitemporal observation revisions                    | D01, A02                | Reproduce vintage queries with pinned observation and transaction times.                           |
| D03 | P1       | Temporal alignment and resampling                   | D01, B01                | Respect irregular support, resampling, lag/window rules; refuse unsupported interpolation.         |
| D04 | P1       | Quantity kinds and dimensional unit analysis        | A02                     | Exact and contextual conversion policies; reject incompatible dimensions and unpinned factors.     |
| D05 | P1       | Derivation provenance DAGs                          | A01, A05                | Immutable inputs, operation versions, evidence and bounded deterministic DAG.                      |
| D06 | P2       | Uncertainty representation and propagation          | A03, B02, D05           | Link estimator and uncertainty; require covariance or explicit unsupported status.                 |
| E01 | P1       | Safe cross-grain integration                        | A04, B04, A06, D05      | Aggregate before join or verified n:1 enrichment; preserve grain and refuse unsafe broadcast.      |
| E02 | P1       | Fanout and bridge semantics                         | E01, C03                | Explicit bridges and aggregation-preservation evidence; no duplicated facts.                       |
| E03 | P1       | Source union and selection                          | A02, A03, D02, D04, E01 | Equivalent signatures, explicit conflicts and source selection; no implicit union.                 |
| E04 | P1       | Planner guarantees and explain plans                | E02, E03, D03, D05      | Evidence-bound serialized guarantees, deterministic diagnostics and revalidation.                  |
| F01 | P1       | SDMX profile                                        | A02, A03, C01           | Bounded DSD/codelist/attribute/constraint exchange; explicit losses.                               |
| F02 | P1       | CSVW and JSON-stat profiles                         | A03, A04                | Schema/key/status round trips; preserve absent and null.                                           |
| F03 | P1       | Data Commons profile                                | A02, A03, C01           | Preserve statistical variables, facets and conflicts.                                              |
| F04 | P2       | RDF Data Cube and Cube Schema adapters              | A02, C01, D05           | Metadata experiment then observations and validated bounded round trips.                           |
| F05 | P2       | SQL, DuckDB and Arrow provider contracts            | E04                     | Exact semantics, complete subsets, pinned metadata; compare reference executor.                    |
| G01 | P2       | Versioned geographic boundaries                     | A01, D01                | CRS, role, edition, validity and separate geometry identity.                                       |
| G02 | P2       | Spatial allocation adapters                         | G01, C03, D05           | Explicit methods and revisions; conservation tests for supported measures.                         |
| G03 | P2       | CF and scientific arrays                            | G01, D03, D04           | External immutable fields; explicit subset/regrid/reduce semantics.                                |
| H01 | P2       | Semantic capability discovery                       | A02, A05, C01           | Host discovery distinguishes suggestions and approved identities.                                  |
| H02 | P2       | Agent-facing query explanation                      | H01, E04                | Expose guarantees, ambiguities, choices and refusals.                                              |
| H03 | P2       | Evidence-backed mapping proposals                   | H01, C02                | Proposals cannot auto-approve; evidence and revision review.                                       |
| H04 | P2       | Reproducible query manifests                        | H02, D05                | Pin source, policy, revision and execution evidence; protect unauthorized metadata.                |
| I01 | P2       | Spatial concepts and support ontology               | A01, A02, A06           | Represent selected spatial concepts and support roles; refuse incompatible frames.                 |
| I02 | P2       | Extensive/intensive support algebra                 | I01, B01, D04           | Conserve compatible totals; weighted intensive reductions; reject overlap and false additivity.    |
| I03 | P2       | Spatial reference frames, meshes and DGGS           | I01, G01, G03           | Pin CRS/vertical/frame and grid edition; distinguish H3 logical and geometric nesting.             |
| I04 | P2       | Lagrangian trajectories and field sampling          | I03, D03                | Preserve trajectory identity, support and interpolation; reject missing alignment.                 |
| I05 | P2       | Stateful contextual transformation operators        | D03, D04, D05           | Pin factors, formulas and lag history; refuse missing context or cycles.                           |
| I06 | P2       | Semantic accounting-boundary reconciliation         | I05, E03                | Preserve raw facets, adjustment evidence and explicit incompatibility diagnostics.                 |
| I07 | P2       | Spatial covariance and stochastic crosswalks        | I02, C03, D06           | Conserve totals and covariance under fixed W; require stochastic model or refuse.                  |
| I08 | P2       | Functorial migration and path-consistency proofs    | A04, B04, E04           | Bounded structural checks; reject inconsistent paths and do not infer numerical conservation.      |
| J01 | P2       | External dataset references and capabilities        | F05, G03                | Pinned authorized assets, complete subset contract, explicit exactness and output limits.          |
| J02 | P2       | Polytope/GribJump extraction profile                | J01, I04                | Point/polygon/trajectory parity; reject unsupported shape or incomplete extraction.                |
| J03 | P2       | Zarr v3, VirtualiZarr and Icechunk profile          | J01                     | Pin codec, references and snapshot retention; reject stale or missing objects.                     |
| J04 | P2       | Iceberg and geospatial lakehouse profile            | J01, G01                | Pin schema, CRS and snapshot; validate bounded subset semantics.                                   |
| J05 | P2       | Shard-level Merkle provenance                       | J01, D05                | Verify digests and reconstruct selected cells; report actual total lineage overhead.               |
| K01 | P2       | Forecast initialization and lead time               | D01, D02                | Distinct initialization/valid/transaction coordinates and calendar-aware lead time.                |
| K02 | P2       | Worldline and scenario identity                     | A02, K01                | Pin model, run, member and forcing; refuse implicit scenario union.                                |
| K03 | P2       | Explicit counterfactual contrasts                   | K02, I05, D06           | Declare paired worlds, estimator, conditioning and uncertainty; refuse unpaired comparison.        |
| K04 | P2       | Signed Z-set change contracts and replay            | D02, E04                | Validate atomic replacements, retractions, idempotency, revision order and replay.                 |
| K05 | P2       | Incremental operator equivalence                    | K04, B01                | Prove parity with batch; nonlinear state or explicit recomputation; bounded resources.             |
| K06 | P2       | OMS/SensorThings observing-system lineage           | K04, A03, D05           | Pin sensor/process/QC and coverage; surface degradation; validate correction evidence.             |
| K07 | P2       | Historical gazetteers and geopolitical perspectives | G01, B03, C02, D02      | Time-valid attestations and perspective-indexed partitions; reject double-counting.                |
| L01 | P2       | Differential-privacy mechanism and bias metadata    | A03, D06                | Preserve release/invariants and uncertainty; distinguish modeled bias from empirical TDA.          |
| L02 | P2       | Federated enclave capability and trust contracts    | E04, J01                | Enforce host-local authorization and bounded authorized execution; deny raw export.                |
| L03 | P2       | Privacy-budget and disclosure policy interfaces     | L01, L02                | Custodian ledger, atomic release policy, revocation and retry tests; fail closed.                  |
| L04 | P2       | Signed federated aggregate evidence                 | L02, L03, J05           | Verify issuer, scope, digest, expiry; reject tampering or unauthorized evidence.                   |
| L05 | P2       | Agent commensurability and ambiguity APIs           | H01, H02, I02, K02      | Return obligations and explicit choices; no implicit mapping approval.                             |
| L06 | P2       | Planetary proof manifests and agentic conformance   | H04, L04, L05           | Bounded reproducible manifests and refusal benchmark; protect private metadata.                    |

| M01 | P2 | Algebraically enriched migration | I02, I08 | Totality, multiplicity, weighted spans and compatible algebra; T30 conservation and refusal. |
| M02 | P2 | Structured uncertainty execution | I07, J01 | Covariance/ensemble/precision capability, dependence and approximation; T31 parity and resource bounds. |
| M03 | P2 | Numerical reproducibility profiles | J05 | Scientific error bound or deterministic contract; T32 partition/permutation and retention. |
| M04 | P2 | Causal identification and bounds | K03 | Estimands, assumptions, partial bounds, conditioning and zero denominator; T34. |
| M05 | P2 | Release-aware privacy utility | L01 | Mechanism-specific bounds and compatible NMF estimator evidence; T35. |
| M06 | P2 | External verification profiles | L04 | Profile bindings, threat model and fresh disclosure; T37; no embedded engines. |
| M07 | P2 | Scientific agent evaluation | L06, I02, K05, K07 | Procedural fixtures, refusal calibration, metamorphic checks and manifest audit; T38. |

## Prioritization rationale

Foundation (P0): measure signatures, missingness, grain, aggregation and mapping relations improve correctness and breadth with moderate to high effort. Hierarchy summarizability is high-risk and follows algebra/topology. P1 adds bitemporal revisions, unit analysis, provenance, selected exchange profiles and proof-producing cross-grain planning; cross-grain execution has high correctness risk and must wait for its prerequisites. Uncertainty, spatial allocation and CF/arrays are high-effort P2 work. I–L add 26 P2 planetary candidates without displacing P0 work. Virtualized execution and incremental contracts are now explicitly scoped; further materialization/cost optimization and streaming scale remain follow-up research. Automatic ontology matching is assistive only. Phase edges are thematic, not barriers; individual prerequisites govern.

## Execution rules

Select dependency-ready scopes for independent PRs; if a prerequisite is not landed, explicitly stack or defer. Reconcile actual code, tests and open PRs before selecting the next wave. Every scope includes positive, refusal, ambiguity and provenance fixtures from the [conformance suite](conformance-suite.md), plus compatibility and resource-budget checks where relevant. Keep v1 strict; new serialized versions require migration contracts. Do not introduce core network, database, authorization, catalog search, RDF reasoning, geospatial or array storage dependencies. Adapters remain optional and host-owned where appropriate.

Track implementation state here or in linked follow-up plans using stable IDs. A merged planning PR does not mark runtime work complete. [Research problems](../research/research-problems.md) may block implementation until evidence exists.

## Planetary horizon gates

I: support algebra, structural migration, contextual reconciliation and covariance; J: bounded external execution and verifiable retained lineage; K: forecast/worldline semantics and replay; L: sovereign disclosure and agent manifests. Each scope requires the standard positive/refusal/ambiguity/provenance tests and relevant [planetary gates](planetary-conformance.md). Profiles are not commitments to external engine implementation or production benchmarks. The research's 1 PB/day metadata calculation is a modeled leaf budget, not a throughput or total-overhead claim.

## Formal-foundations workstream M

Seven P2 candidates refine, not replace, A–L. Existing rows remain verbatim; supplementary gates:

| Existing scopes | Additional gate                                                                                                              |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| I01/I02/I04     | R08 reference measures, support/trajectory and refinement assumptions; T29                                                   |
| I08             | R09 structural checks remain distinct from M01 numerical proof; T30                                                          |
| I07             | R10 random W joint covariance and total variance; M02 scales representations; T31                                            |
| J05             | R11 retention and total overhead; M03 numerical profiles; T32                                                                |
| K04/K05         | R12 simultaneous deltas, sufficient state, consistent frontier, replay; T33                                                  |
| K02/K03         | R13 design, M04 causal identification; T34                                                                                   |
| L01/L03         | R14 release-specific bias and custodian ledger; M05; T35                                                                     |
| K07             | R15 common atomic basis and exclusive partitions; coordinate with I02/I08 (not hard dependencies for metadata-only K07); T36 |
| L02–L04         | R16 trust boundaries, evidence, M06 optional profiles; T37                                                                   |
| L05/L06         | R17 refusal/manifest interfaces, M07 benchmark; T38                                                                          |

```mermaid
flowchart TD
    I02[I02 Support algebra] --> M01[M01 Numerical migration]
    I08[I08 Categorical migration] --> M01
    I07[I07 Stochastic covariance] --> M02[M02 Structured uncertainty]
    J01[J01 External assets] --> M02
    J05[J05 Merkle provenance] --> M03[M03 Numerical reproducibility]
    K03[K03 Counterfactual contrasts] --> M04[M04 Causal identification]
    L01[L01 Privacy metadata] --> M05[M05 Privacy utility]
    L04[L04 Signed evidence] --> M06[M06 Verification profiles]
    L06[L06 Proof manifests] --> M07[M07 Agent evaluation]
    I02 --> M07
    K05[K05 Incremental equivalence] --> M07
    K07[K07 Perspectives] --> M07
```

M07 begins with available basic fixtures and extends M01–M06 coverage as those land; optional coverage is not a hard dependency. Prioritize A–H foundations over breadth. All 68 candidates remain proposed; a docs merge is not implementation authorization.
