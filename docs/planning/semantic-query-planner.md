# Proposed proof-producing semantic query planner

Status: design exploration. [Query v1](../query-language.md) remains the implemented contract.

Current planning is metadata-first, selects unambiguous providers of equal canonical grain, pins hierarchy revisions, and rejects implicit source union and incompatible units. The executor verifies serialized plans and exact provider capability; results are terminal. Preserve those refusals until new semantics justify a transformation.

```mermaid
flowchart TD
    Intent["Declarative intent"] --> Resolve["Resolve identities, sources and revisions"]
    Resolve --> Derive["Derive candidate transformations"]
    Derive --> Check{"Proof obligations satisfied?"}
    Check -->|Yes| Plan["Executable plan with guarantees"]
    Check -->|No| Diagnostic["Structured ambiguity or refusal"]
    Plan --> Execute["Authorized exact execution"]
    Execute --> Validate["Validate results and evidence"]
```

## Proof obligations

| Operation                | Preconditions / evidence                                                                  |
| ------------------------ | ----------------------------------------------------------------------------------------- |
| Canonical join           | Compatible dimension identity, roles and mapping revisions; valid keys                    |
| Union                    | Equivalent measure signatures or approved normalization; explicit overlap/conflict policy |
| Many-to-one enrichment   | Verified uniqueness or declared and validated functional dependency                       |
| Many-to-many integration | Explicit bridge, coverage and aggregation-preserving plan                                 |
| Roll-up                  | Valid hierarchy revision, disjointness/coverage or approved allocation, measure algebra   |
| Temporal resampling      | Support intervals, calendar and declared resampling method                                |
| Unit conversion          | Compatible quantity dimension, conversion context and pinned factors                      |
| Geographic allocation    | Approved crosswalk and compatible additive measure basis                                  |
| Ratio                    | Compatible numerator/denominator support and grain; zero-denominator policy               |
| Source selection         | Explicit policy or choice; no hidden preference                                           |

Cross-grain strategies include aggregating before join, safe many-to-one enrichment and explicit bridge allocation. Controlled broadcasting must mark repeated values as non-additive at the expanded grain or prove a subsequent safe reduction. Never replicate a country total into age bands and sum it.

```ts
interface SemanticPlanNode {
  outputGrain: DimensionSet;
  measures: MeasureSignature[];
  provenance: ProvenancePlan;
  guarantees: SemanticGuarantee[];
  warnings: SemanticWarning[];
}
type SemanticGuarantee =
  | { kind: "identityMapped"; dimension: SemanticId; revisions: RevisionId[] }
  | { kind: "summarizable"; measure: SemanticId; over: SemanticId[] }
  | { kind: "unitEquivalent"; from: UnitId; to: UnitId }
  | { kind: "losslessJoin"; relationship: "1:1" | "n:1" }
  | { kind: "allocated"; crosswalk: RevisionId; method: SemanticId };
```

Proposed guarantees are evidence-bearing records, not merely self-asserted booleans. Bind them to inputs, checks and exact operation versions. Unresolved alternatives and unsupported operations produce stable diagnostic codes, conflicting IDs, evidence and possible remedies. Do not execute an unresolved plan.

## Possible future query intent

```json
{
  "version": 2,
  "select": {
    "dimensions": ["geo:country", "time:year"],
    "measures": ["econ:gdpPerCapita", "demo:population"]
  },
  "where": { "time:year": { "between": [2000, 2025] } },
  "semantics": {
    "sourcePolicy": "require-choice-on-conflict",
    "mappingPolicy": "approved-only",
    "unitPolicy": "convert-if-exact",
    "grainPolicy": "safe-align",
    "missingnessPolicy": "preserve",
    "revisionPolicy": { "asOf": "2026-12-08" }
  },
  "explain": true
}
```

Illustrative syntax only. Strict v1 remains stable; do not release v2 until contracts and migration are tested.

## Execution and agent discovery

Separate intent, validated semantic plan and physical plan. Push down only operations for which a provider guarantees identical semantics, complete subsets, grain and provenance. Pin versions and revalidate after acquisition; enforce resource limits and host authorization. Physical optimization and materialization may never weaken semantic guarantees.

Suggested host-facing capability APIs (not implemented): searchConcepts, describeMeasure, describeDimension, findCompatibleMeasures, explainCoverage, proposeMapping, validateQueryIntent, plan, explain, execute. Agents may propose mappings with evidence/confidence, never approve them implicitly. Explanations must expose assumptions, alternatives, version pins and refusals; reproducible manifests identify inputs and policy without leaking credentials or unauthorized metadata.

See [architecture](semantic-architecture.md) and [conformance suite](conformance-suite.md).

## Planetary proof obligations

Extend the guarantee contract with support/coverage, conservation, covariance, accounting-boundary transformation, trajectory interpolation, worldline and vintage compatibility, and external capability evidence. Structural path consistency is necessary but not sufficient for analytical correctness. Explicit approximation requires a declared tolerance and method. See [planetary architecture](planetary-architecture.md), [virtualized execution](virtualized-execution.md), [incremental execution](incremental-execution.md) and [sovereign federation](sovereign-federation.md). Host policy and disclosure must be rechecked at execution and release; no semantic guarantee grants authorization.

## Formal proof obligations and diagnostics (R08–R17)

Extend SemanticPlanNode with typed obligations, not self-asserted booleans. A guarantee binds operation, scope, input/output and semantic revisions, assumptions, evidence class, validation method and tolerance. Distinguish conditional mathematical guarantee, checked structural invariant, model assumption, empirical estimate, provider attestation and unresolved claim.

| Obligation              | Evidence and refusal                                                                             |
| ----------------------- | ------------------------------------------------------------------------------------------------ |
| SUPPORT_ALGEBRA         | Compatible support, axis class, coverage, weights/denominator; refuse overlap/missing basis      |
| MIGRATION_CONSERVATION  | Keys, paths, multiplicity, normalized allocation/residual; structural evidence insufficient      |
| UNCERTAINTY_PROPAGATION | Joint model, coordinate ordering, representation, PSD/error; refuse unsupported dependence       |
| REPRODUCIBILITY         | Retained snapshot, canonical AST/encoding, run record, tier/error or deterministic profile       |
| INCREMENTAL_EQUIVALENCE | Atomic revision, multiplicities, frontier, state and batch oracle; reject gaps                   |
| CAUSAL_IDENTIFICATION   | Design, matched threshold, conditioning, exogeneity, monotonicity, distinct sampling uncertainty |
| PRIVACY_UTILITY         | Release, projection, invariants, estimator/bias applicability; refuse unsupported accuracy       |
| PERSPECTIVE_PARTITION   | Edition, exclusive total partition and statistical allocation; reject mixed perspectives         |
| SOVEREIGN_VERIFICATION  | Required trust profiles, plan/assets/result commitments, current policy and disclosure           |
| AGENT_PROCESS           | Explicit decisions, validated manifest, no implicit mapping approval                             |

Proposed diagnostics: SUPPORT_WEIGHT_REQUIRED, MIGRATION_FANOUT_UNPROVEN, UNCERTAINTY_DEPENDENCE_UNKNOWN, REPRODUCIBILITY_SNAPSHOT_MISSING, INCREMENTAL_REVISION_GAP, CAUSAL_ASSUMPTION_UNJUSTIFIED, PRIVACY_BIAS_UNKNOWN, PERSPECTIVE_CONFLICT, VERIFICATION_EVIDENCE_INVALID. Report remedies; only downgrade a requested guarantee to descriptive contrast or approximation with explicit intent. Distinguish statistical uncertainty, identification bounds, approximation, numerical error and privacy bias. Recheck provider capabilities, authorization and bindings at execution/release; protect unauthorized metadata. See [formal contracts](planetary-architecture.md), [manifest](sovereign-federation.md).
