# UDC engineering planning

Status: proposed, not implemented or scheduled. Current runtime documentation remains authoritative.

- [Semantic architecture](semantic-architecture.md): proposed ontology and responsibility boundaries.
- [Semantic query planner](semantic-query-planner.md): proof obligations and conservative widening.
- [Conformance suite](conformance-suite.md): future regression and adapter acceptance requirements.
- [Roadmap](roadmap.md): 61 stable engineering candidates, priorities, dependencies and gates.
- [Research synthesis](../research/README.md): rationale and evidence.

Maintain the dependency-free kernel and strict v1 compatibility. Select independently reviewable scopes from the roadmap only after reconciling the actual main branch and prerequisites. Mark a scope implemented only when code and tests land; avoid making documentation-only changes appear to deliver runtime behavior.

## Planetary horizons I–L

- [Planetary architecture](planetary-architecture.md)
- [Virtualized execution and compact provenance](virtualized-execution.md)
- [Incremental execution](incremental-execution.md)
- [Sovereign federation and agents](sovereign-federation.md)
- [Planetary conformance](planetary-conformance.md)

The unified [roadmap](roadmap.md) contains 61 proposed scopes (35 A–H plus 26 I–L); the [canonical suite](conformance-suite.md) contains 28 scenarios.
