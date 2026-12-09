# Open research problems

Status: open questions; these are research hypotheses, not claims of solved problems or committed API designs.

| ID  | Question                                                                                                     | Suggested experiment / success criterion                                                                                          |
| --- | ------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| R01 | Generalized summarizability through ragged, overlapping, non-strict and time-dependent classification graphs | Formal coverage and multiplicity conditions; compare minimal counterexamples with a reference evaluator                           |
| R02 | Composition of exact, approximate and allocation mappings                                                    | Derive a relation algebra; prove no accidental strengthening of equivalence; characterize uncertainty accumulation                |
| R03 | Uncertainty propagation through aggregation and weighted crosswalks                                          | Evaluate independent and correlated estimators; identify when covariance or replicate weights are required                        |
| R04 | Equivalence of independently governed measurement specifications                                             | Compare population, method, denominator and unit constraints; produce evidence-backed equivalence or unresolved conflict          |
| R05 | Context-dependent currency, price-basis and purchasing-power conversions                                     | Represent conversion factors as revision-pinned datasets with time and geography support; reject circular or missing factors      |
| R06 | Source conflict and preference governance                                                                    | Compare competing facets with explicit user policies; preserve alternatives and explain choices without opaque ranking            |
| R07 | Machine-readable analytical proof obligations                                                                | Construct independently checkable plan guarantees; test whether agents can distinguish valid operations, assumptions and refusals |
| R08 | Support algebra across spatial and temporal domains                                                          | Characterize additive measures, integrals and support-specific reductions.                                                        |
| R09 | Numerical guarantees from categorical migration                                                              | Separate path consistency from multiplicity and measure preservation.                                                             |
| R10 | Scalable stochastic crosswalk covariance                                                                     | Compare sparse/structured covariance to exact small fixtures.                                                                     |
| R11 | Sufficient distributed provenance granularity                                                                | Reconstruct cells from retained assets and measure total overhead.                                                                |
| R12 | Exact incremental operators and retractions                                                                  | Compare batch and signed updates under revision changes.                                                                          |
| R13 | Formal factual/counterfactual comparison                                                                     | Specify pairing, estimator, assumptions and non-identifiability.                                                                  |
| R14 | Privacy post-processing bias                                                                                 | Derive release-specific warnings or bounds with reproducible fixtures.                                                            |
| R15 | Coexisting geopolitical perspectives                                                                         | Prove partition correctness without adjudicating sovereignty.                                                                     |
| R16 | Verifiable sovereign execution guarantees                                                                    | Test signed evidence, trust, revocation and disclosure boundaries.                                                                |
| R17 | Agentic scientific semantic correctness                                                                      | Benchmark valid intent, ambiguity, refusal and reproducible proofs.                                                               |

Research should establish falsifiable invariants and explicit failure cases before widening the runtime. Publish experiments and negative results where useful. [Conformance design](../planning/conformance-suite.md) and [engineering roadmap](../planning/roadmap.md) distinguish research from delivery.

## R08–R17 findings and remaining questions

Conditional mathematical results are not implemented behavior. The supplied investigation informs the following traceability matrix; verify external sources in [references](references.md). Remaining questions are explicitly open.

| ID  | Formal result / conditional guarantee                                               | Remaining research                                                  | Contract / gate                                                               |
| --- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| R08 | Additivity and density integration on justified supports                            | Mixed-dimensional support, homogeneity evidence, approximation      | [Support algebra](spatial-support-algebra.md); I01/I02/I04; T29               |
| R09 | Total functional or normalized linear pushforward conserves compatible totals       | Minimal semiring-enriched migration and representative independence | [Categorical migration](categorical-data-migration.md); I08/M01; T30          |
| R10 | Total covariance and conserved aggregate variance under conservative random W       | Joint dependence, factor rank, provider error and scale             | [Fusion](cross-domain-fusion.md); I07/M02; T31                                |
| R11 | Immutable retained lineage plus numerical contract enables scoped reproducibility   | Complete storage cost, deterministic kernels and retention          | [Virtual execution](../planning/virtualized-execution.md); J05/M03; T32       |
| R12 | Signed changes compose; sufficient state or recomputation for nonlinear outputs     | Partial-order frontiers and bounded revision history                | [Incremental execution](../planning/incremental-execution.md); K04/K05; T33   |
| R13 | Marginal identification bounds; points under justified assumptions                  | Model selection, exogeneity, conditional identifiability            | [Epistemic time](epistemic-time.md); K02/K03/M04; T34                         |
| R14 | Affine equality projection unbiased under stated assumptions; scalar clipping bound | Product-specific post-processing, joint noise, valid NMF estimators | [Fusion](cross-domain-fusion.md); L01/L03/M05; T35                            |
| R15 | Alternative total partitions conserve on a common atomic basis                      | Historical/geopolitical coverage and allocation uncertainty         | [Fusion](cross-domain-fusion.md); K07; T36                                    |
| R16 | Evidence profiles attest bounded claims, not universal scientific truth             | Policy interoperability, threat models, proof costs                 | [Sovereign federation](../planning/sovereign-federation.md); L02–L04/M06; T37 |
| R17 | Refusal, metamorphic and manifest checks complement output scores                   | Procedural task design, contamination and calibration               | [Sovereign federation](../planning/sovereign-federation.md); L05/L06/M07; T38 |

Preserve R01–R17 as stable IDs. Earlier questions remain relevant. Do not classify a question as fully resolved merely because a conditional theorem or reference is available.
