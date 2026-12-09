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

## R09 — Algebraically enriched migration

The adjunction Sigma_F ⊣ Delta_F ⊣ Pi_F gives structural migrations, not an aggregation algorithm. Path equations constrain commuting arrows; a unit or counit being an isomorphism is a sufficient round-trip condition only in its stated direction, not a general claim of losslessness or preservation of arbitrary integrity constraints. Check schema constraints and migrated instances explicitly.

Green, Karvounarakis and Tannen's K-relations annotate tuples with a commutative semiring K: bag/provenance union and projection use addition, joins use multiplication. Examples include nonnegative reals for compatible nonnegative weights, natural-number bag counts, and provenance polynomials N[X]. Signed changes can use an appropriate ring (e.g. integers); do not interpret negative annotations as negative populations. Applying this annotation semantics to a bounded categorical migration is a proposed UDC construction, not a theorem that every Set-valued Kan extension becomes SUM. CQL/algebraic databases and aggregation-compatible typesides are research leads; verify exact representative-independence conditions before adopting them. Idempotence is needed only where a deliberately duplicate-insensitive operation requires it, not for ordinary SUM.

For a total function g:A→B and finite additive values, define pushforward at b as the sum over its preimage. Those preimages partition A, so

$$
\sum_{b\in B}\sum_{a:g(a)=b}\mu(a)=\sum_{a\in A}\mu(a).
$$

For a span A ← E → B, use nonnegative weights w(e) and require each source's outgoing weights sum to one; conservation for every source vector follows and conversely requires column normalization for that linear map. Partial coverage needs explicit residual accounting. A normalized map does not prove allocation accuracy, compatible units, valid ratios, statistical unbiasedness, or IEEE 754 associativity.

~~~mermaid
flowchart LR
    S["Schema and instance"] --> P["Path equations and keys"]
    P --> A["Measure algebra and multiplicity"]
    A --> W["Total rollup or normalized weighted span"]
    W --> G["Conditional numerical guarantee"]
    P --> X["Structural evidence only"]
~~~

Example: 100 in tract t, two alias paths to same county c, both paths agree with direct t→c. Bag join produces 200; deduplicating by fact key or an explicitly justified normalized bridge produces 100. A split 0.3/0.7 yields 30/70; a split 0.7/0.7 fails before execution. Count, sum, ratio-of-sums and mergeable sketches need different sufficient states; a generic median cannot be reduced from medians. See I08 (structural), M01 (numerical), T30, [planner](../planning/semantic-query-planner.md) and [references](references.md). Investigate the minimal enriched language that supports audited migration without a generic categorical runtime.
