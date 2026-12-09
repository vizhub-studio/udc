# UDC engineering planning

Status: proposed, not implemented or scheduled. Current runtime documentation remains authoritative.

- [Semantic architecture](semantic-architecture.md): proposed ontology and responsibility boundaries.
- [Semantic query planner](semantic-query-planner.md): proof obligations and conservative widening.
- [Conformance suite](conformance-suite.md): future regression and adapter acceptance requirements.
- [Roadmap](roadmap.md): 68 stable engineering candidates, priorities, dependencies and gates.
- [Research synthesis](../research/README.md): rationale and evidence.

Maintain the dependency-free kernel and strict v1 compatibility. Select independently reviewable scopes from the roadmap only after reconciling the actual main branch and prerequisites. Mark a scope implemented only when code and tests land; avoid making documentation-only changes appear to deliver runtime behavior.

## Planetary horizons I–L

- [Planetary architecture](planetary-architecture.md)
- [Virtualized execution and compact provenance](virtualized-execution.md)
- [Incremental execution](incremental-execution.md)
- [Sovereign federation and agents](sovereign-federation.md)
- [Planetary conformance](planetary-conformance.md)

The unified [roadmap](roadmap.md) contains 68 proposed scopes (35 A–H, 26 I–L and seven M); the [canonical suite](conformance-suite.md) contains 38 scenarios.

## Formal foundations and verification (M)

M01–M07 are independent research-driven engineering candidates, preserving A–L. R08–R17 trace to [formal contracts](planetary-architecture.md), [planner](semantic-query-planner.md), [virtual execution](virtualized-execution.md), [incremental execution](incremental-execution.md) and [sovereign federation](sovereign-federation.md). T29–T38 extend the single [canonical suite](conformance-suite.md), with synthetic fixtures in [planetary conformance](planetary-conformance.md). All are proposals.
