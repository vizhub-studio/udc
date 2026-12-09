# Summarizability and categorical data migration

Status: formal research, not an implemented proof system.

Hurtado and Mendelzon's work on heterogeneous dimensions and dimension constraints (see [references](references.md)) motivates checking paths through ragged, non-strict and structurally different hierarchies. For bottom category b, target c and intermediate categories S, the direct relation R(b,c) should equal the union of relational compositions R(b,i);R(i,c) for i in S. This set equality is a reachability condition, not a sufficient multiplicity proof: two paths to the same target disappear in a set union but can double a numeric aggregate.

For disjoint exhaustive roll-up of an additive fact, verify one contribution per bottom member in the selected target partition. With approved nonnegative allocation weights W, each covered source column must sum to one (within declared numerical tolerance); record uncovered residuals separately. Non-strict hierarchies are not automatically allocation models, and a normalized partition proves conservation only for the declared extensive measure, not ratios or scientific truth.

## Functorial migration

Spivak models a schema as a category S with objects, arrows and equations, and instances as functors S -> Set. A constraint-preserving functor F:S -> T induces Delta_F:T-Inst -> S-Inst by precomposition, Sigma_F:S-Inst -> T-Inst (left Kan extension), and Pi_F:S-Inst -> T-Inst (right Kan extension). Sigma is left adjoint to Delta, Pi right adjoint. Colimit/limit constructions generalize union and join-like migration; do not equate them with SQL SUM or claim automatic numerical conservation.

```mermaid
flowchart TD
    Tract --> County
    County --> State
    Tract --> State
```

The composed tract-to-county-to-state map must agree with the direct tract-to-state map at the same edition and perspective. For a schema map, verify image arrows respect declared equations, and instance paths respect keys and functional dependencies. Reject inconsistent paths, missing totality, invalid cardinality and unauthorized transformations.

## Candidate proof obligations

- Structural: identity, domain/codomain, path equations, totality and cardinality.
- Analytical: support, grain, multiplicity, measure algebra, conservation and covariance.
- Operational: pinned input revisions, exact provider capability and bounded resources.

A path equation alone cannot prove physical conservation, privacy, uncertainty or causal attribution. Test small finite categories and counterexamples before considering a generic categorical engine; no such dependency belongs in core. I08 is an investigation and bounded contract, not a commitment to implement all Kan extensions.

See [planner](../planning/semantic-query-planner.md), [roadmap](../planning/roadmap.md).
