# Research on semantic statistical interoperability

Status: research synthesis, December 2026. Baseline: UDC 3.7.0 at commit 0b6d12c092299675c950efa4624b32197051c225. These documents are not specifications of implemented APIs.

UDC continues the 2014 Universal Data Cube research: independently published measurements should be queryable in a shared analytical space without physically consolidating all datasets. The modern portable TypeScript implementation deliberately separates physical fields from semantic identity, reviewed mappings, and analytical operations.

**UDC should never silently manufacture comparability.** A shared coordinate permits alignment, not necessarily comparable values. Population universe, methods, units, support intervals, boundary editions, source facets and revisions must remain explicit. Refuse or request a decision when an operation cannot be justified.

The opportunity is a portable semantic correctness layer, not another database or generic ontology reasoner. Let established storage and execution systems compute a validated plan.

## Reading order

- [Technical landscape](technical-landscape.md): related systems, prior art and comparative matrix.
- [Statistical semantics](statistical-semantics.md): theoretical foundations and counterexamples.
- [Interoperability standards](interoperability-standards.md): vocabulary and adapter boundaries.
- [Research problems](research-problems.md): unresolved questions.
- [References](references.md): primary literature and documentation.
- [Proposed engineering architecture and roadmap](../planning/README.md): actionable next work.

For current behavior, consult [concepts](../concepts.md), [OLAP](../olap.md), [query v1](../query-language.md), [temporal observation semantics](../temporal-observation-semantics.md), and [limits](../limitations.md).

The comparison is based on documented architectures, not exhaustive runtime evaluations. Neither novelty, patentability, nor performance superiority is claimed.

## Planetary research extension

The Digital Twin for Earth is a long-term stress test, not a new runtime claim.

- [Planetary landscape](planetary-digital-twin.md)
- [Spatial support algebra](spatial-support-algebra.md)
- [Categorical data migration](categorical-data-migration.md)
- [Epistemic coordinates](epistemic-time.md)
- [Cross-domain fusion](cross-domain-fusion.md)

The [planetary planning architecture](../planning/planetary-architecture.md) extends the earlier research while preserving its dependency-free kernel.

## Formal foundations and verifiable execution

R08–R17 now have explicit assumptions, conditional invariants, counterexamples, proposed planner contracts and [remaining research](research-problems.md). The existing topical documents are authoritative for their respective formalizations. The [planner](../planning/semantic-query-planner.md), [planetary architecture](../planning/planetary-architecture.md) and [conformance](../planning/planetary-conformance.md) connect those results to proposed execution obligations. Scientific validity, numerical reproducibility, causal identification, privacy utility and cryptographic verification are distinct; evidence for one does not establish the others.
