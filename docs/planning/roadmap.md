# Dependency-aware engineering roadmap

Status: all 35 candidates proposed, not implemented by this documentation change. Baseline: 3.7.0. P0 = foundations, P1 = high-value extensions, P2 = later breadth/scale. Priority is not a promise of delivery order: prerequisites always govern.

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
```

The diagram is thematic, not a strict phase barrier: individual dependencies below are authoritative; dotted edges are optional breadth. For example, D01 precedes C03, and metadata-only profiles can precede full cross-grain planning.

| ID | Priority | Candidate | Prerequisites | Acceptance gate |
| --- | --- | --- | --- | --- |
| A01 | P0 | Namespaced IDs and revisions | — | Stable typed identity, authority, aliases and language tags; reject conflicting revision/identity. |
| A02 | P0 | Measure concepts and specifications | A01 | Separate concept/specification/facet; incompatible methods or universes never unify. |
| A03 | P0 | Typed values and missingness | A01 | Preserve absence, suppression, zero, quality and types across round trips. |
| A04 | P0 | Grain, keys and functional dependencies | A01 | Validate uniqueness and dependencies; reject duplicate keys and unsupported inference. |
| A05 | P0 | Structured diagnostics | — | Stable machine-readable codes, alternatives and evidence; test determinism. |
| A06 | P0 | Role-playing dimensions | A01, A04 | Origin and destination remain distinct under filters and joins. |
| B01 | P0 | Aggregation algebra | A02, A03, A05 | Axis-specific additive/stock/mergeable/nonaggregatable contracts; preserve existing behavior. |
| B02 | P0 | Weighted means and ratios of sums | B01, A04 | Carry sufficient states, reject incompatible denominators and handle zero. |
| B03 | P1 | Generalized hierarchy topology | A01, A04 | Revisioned ragged/non-strict DAG metadata; reject invalid cycles. |
| B04 | P1 | Summarizability validation | B01, B03, A05 | Prove coverage and multiplicity or refuse overlapping/mixed-level rollups. |
| C01 | P0 | Generalized mapping relationships | A01, A05 | Distinguish exact, close, broad, narrow, overlap and allocation; preserve reviewed identity. |
| C02 | P1 | Mapping composition and conflicts | C01 | Relation-aware composition, validity, review evidence and conflict detection. |
| C03 | P1 | Weighted allocation crosswalks | C02, B01, D01 | Validate weights, measure basis, effective intervals and residual policy. |
| D01 | P1 | Calendars and temporal reference systems | A01, A02 | Preserve UTC behavior; fiscal/ISO/custom intervals do not alias. |
| D02 | P1 | Bitemporal observation revisions | D01, A02 | Reproduce vintage queries with pinned observation and transaction times. |
| D03 | P1 | Temporal alignment and resampling | D01, B01 | Respect irregular support, resampling, lag/window rules; refuse unsupported interpolation. |
| D04 | P1 | Quantity kinds and dimensional unit analysis | A02 | Exact and contextual conversion policies; reject incompatible dimensions and unpinned factors. |
| D05 | P1 | Derivation provenance DAGs | A01, A05 | Immutable inputs, operation versions, evidence and bounded deterministic DAG. |
| D06 | P2 | Uncertainty representation and propagation | A03, B02, D05 | Link estimator and uncertainty; require covariance or explicit unsupported status. |
| E01 | P1 | Safe cross-grain integration | A04, B04, A06, D05 | Aggregate before join or verified n:1 enrichment; preserve grain and refuse unsafe broadcast. |
| E02 | P1 | Fanout and bridge semantics | E01, C03 | Explicit bridges and aggregation-preservation evidence; no duplicated facts. |
| E03 | P1 | Source union and selection | A02, A03, D02, D04, E01 | Equivalent signatures, explicit conflicts and source selection; no implicit union. |
| E04 | P1 | Planner guarantees and explain plans | E02, E03, D03, D05 | Evidence-bound serialized guarantees, deterministic diagnostics and revalidation. |
| F01 | P1 | SDMX profile | A02, A03, C01 | Bounded DSD/codelist/attribute/constraint exchange; explicit losses. |
| F02 | P1 | CSVW and JSON-stat profiles | A03, A04 | Schema/key/status round trips; preserve absent and null. |
| F03 | P1 | Data Commons profile | A02, A03, C01 | Preserve statistical variables, facets and conflicts. |
| F04 | P2 | RDF Data Cube and Cube Schema adapters | A02, C01, D05 | Metadata experiment then observations and validated bounded round trips. |
| F05 | P2 | SQL, DuckDB and Arrow provider contracts | E04 | Exact semantics, complete subsets, pinned metadata; compare reference executor. |
| G01 | P2 | Versioned geographic boundaries | A01, D01 | CRS, role, edition, validity and separate geometry identity. |
| G02 | P2 | Spatial allocation adapters | G01, C03, D05 | Explicit methods and revisions; conservation tests for supported measures. |
| G03 | P2 | CF and scientific arrays | G01, D03, D04 | External immutable fields; explicit subset/regrid/reduce semantics. |
| H01 | P2 | Semantic capability discovery | A02, A05, C01 | Host discovery distinguishes suggestions and approved identities. |
| H02 | P2 | Agent-facing query explanation | H01, E04 | Expose guarantees, ambiguities, choices and refusals. |
| H03 | P2 | Evidence-backed mapping proposals | H01, C02 | Proposals cannot auto-approve; evidence and revision review. |
| H04 | P2 | Reproducible query manifests | H02, D05 | Pin source, policy, revision and execution evidence; protect unauthorized metadata. |

## Prioritization rationale

Foundation (P0): measure signatures, missingness, grain, aggregation and mapping relations improve correctness and breadth with moderate to high effort. Hierarchy summarizability is high-risk and follows algebra/topology. P1 adds bitemporal revisions, unit analysis, provenance, selected exchange profiles and proof-producing cross-grain planning; cross-grain execution has high correctness risk and must wait for its prerequisites. Uncertainty, spatial allocation and CF/arrays are high-effort P2 work. Materialization/cost optimization and streaming remain P2/P3 follow-up research, not among the 35 scopes; automatic ontology matching is assistive only.

## Execution rules

Select dependency-ready scopes for independent PRs; if a prerequisite is not landed, explicitly stack or defer. Reconcile actual code, tests and open PRs before selecting the next wave. Every scope includes positive, refusal, ambiguity and provenance fixtures from the [conformance suite](conformance-suite.md), plus compatibility and resource-budget checks where relevant. Keep v1 strict; new serialized versions require migration contracts. Do not introduce core network, database, authorization, catalog search, RDF reasoning, geospatial or array storage dependencies. Adapters remain optional and host-owned where appropriate.

Track implementation state here or in linked follow-up plans using stable IDs. A merged planning PR does not mark runtime work complete. [Research problems](../research/research-problems.md) may block implementation until evidence exists.
