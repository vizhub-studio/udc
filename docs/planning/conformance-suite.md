# Proposed semantic conformance suite

Status: test design, not an assertion that these tests or future features exist. Existing tests remain authoritative.

Each new capability requires positive, refusal, ambiguity and provenance assertions. Build minimal synthetic counterexamples first, then pinned public fixtures with licenses, expected outcomes and source metadata. Distinguish unsupported behavior today from future expected behavior.

| ID  | Stress case                                 | Valid behavior                                                       | Invalid behavior / refusal                   |
| --- | ------------------------------------------- | -------------------------------------------------------------------- | -------------------------------------------- |
| T01 | Population + GDP (UN/WDI)                   | Reviewed M49/ISO/name identities, country/year join, preserve facets | Join labels as identity                      |
| T02 | Population stock vs births flow             | Sum births over disjoint intervals; stock selection over time        | Sum annual stock values by default           |
| T03 | Age/sex mortality                           | Compute crude rate from compatible numerator/denominator totals      | Average published rates without weights      |
| T04 | Age-standardized mortality                  | Preserve standard population and method                              | Treat as crude rate                          |
| T05 | Census tract boundary change (NHGIS)        | Allocate additive counts via versioned weighted crosswalk            | Treat split tracts as exact identity         |
| T06 | NAICS / ISIC editions                       | Approved relation-aware correspondence                               | Equate many-to-many classifications          |
| T07 | Trade flows                                 | Preserve origin, destination, product, year                          | Collapse both country roles                  |
| T08 | Survey estimates                            | Preserve estimator and uncertainty relation                          | Sum margins of error                         |
| T09 | PPP/current/constant GDP                    | Distinct specifications; approved contextual conversion              | Equate all USD GDP                           |
| T10 | Epidemiology                                | Distinguish incidence, prevalence, suppression                       | Replace suppression with zero                |
| T11 | FRED/ALFRED vintages                        | Reproduce as-of knowledge                                            | Always return latest revision                |
| T12 | Irregular weather stations                  | Duration-aware window policy                                         | Assume equal sample duration                 |
| T13 | Gridded climate (CF/netCDF)                 | Delegate subset/regrid/reduce with evidence                          | Materialize all cells into core              |
| T14 | Election precinct boundaries                | Add disjoint votes; explicit boundary harmonization                  | Assume reused precinct IDs are stable        |
| T15 | Origin-destination transport                | Role axes; validate overlapping hierarchy coverage                   | Double-count zones                           |
| T16 | Microdata                                   | Authorized aggregates or controlled statistical service              | Expose unrestricted individual data          |
| T17 | Conflicting providers (Data Commons facets) | Expose alternatives or explicit policy                               | Silently pick/deduplicate                    |
| T18 | Ordinal survey response                     | Ordered categories; supported median/mode                            | Sum category codes                           |
| T19 | Global carbon stocktake                     | Versioned managed-land reconciliation with raw facets                | Implicit accounting equivalence              |
| T20 | Methane warming policy                      | Pinned stateful formula and lag history                              | Static metric substitution or missing lag    |
| T21 | Live flood exposure                         | Conservation, covariance and privacy warning                         | Naive allocation or unqualified bias         |
| T22 | Direct-observation AI forecast              | Sensor lineage and explicit QC retraction                            | Silent observing-regime equivalence          |
| T23 | ERA5T to ERA5 revision                      | Retained as-of vintage and signed replay                             | Overwrite prior snapshot silently            |
| T24 | CMIP6 to CMIP7 seam                         | Distinct worldlines and forcing metadata                             | Implicit scenario splice                     |
| T25 | Extreme event attribution                   | Explicit paired counterfactual contrast                              | Pool distinct worlds                         |
| T26 | Maritime storm routing                      | Trajectory/field sampling with identity                              | Implicit static rasterization                |
| T27 | Disputed territory GDP                      | Pinned perspective and boundary partition                            | Multi-parent double-counting                 |
| T28 | Deep historical climate                     | Time-valid place attestations                                        | Modern boundary assumed for historical place |

| T29 | Arbitrary support refinement | Extensive conservation and constant-field invariance | Unjustified homogeneous allocation or overlapping totals |
| T30 | Categorical weighted migration | Path consistency plus multiplicity and conservation | Treat commuting paths as numerical proof |
| T31 | Stochastic geographic crosswalk | Preserve aggregate variance and cross-target covariance | Drop off-diagonals or assume independence |
| T32 | Distributed numerical reductions | Satisfy declared reproducibility tier | Claim identical bytes from identical inputs alone |
| T33 | Simultaneous observation and mapping revisions | Signed updates match pinned batch | Omit cross term or accept inconsistent revision cut |
| T34 | Counterfactual identification | Point estimates or bounds under justified assumptions | Interpret FAR as PN without identification |
| T35 | Privacy post-processing | Mechanism-specific bias and uncertainty evidence | Universal clipping bound for arbitrary releases |
| T36 | Atomic territorial refinement | Conserve totals across alternative exclusive perspectives | Mix perspectives or infer atomic statistics |
| T37 | Sovereign execution verification | Bound plan, inputs, output and policy evidence | Accept stale, tampered or insufficient proof |
| T38 | Adversarial scientific agent workflow | Correct refusals, metamorphic invariants and validated manifests | Grade plausible output alone |

T19–T38 extend the canonical suite; detailed planetary and infrastructure gates are in [planetary conformance](planetary-conformance.md).

## Minimal regression fixtures

- Stock: 10 million in 2020 and 11 million in 2021. No default sum of 21 million. With an explicit last-stock policy the result is 11 million.
- Rate: 1 death / 100 persons and 1 death / 10 persons. The unweighted mean of 1% and 10% is 5.5%; the correct combined rate is 2/110 ≈ 1.82%. Refuse if the denominators are absent or universes differ.
- Allocation: 100 people in a source tract, approved 0.3/0.7 weights to target tracts. Expected 30/70, total 100, evidence includes weight method and edition. Reject negative, nonfinite or unjustified incomplete weights; do not apply count weights to a rate.
- Facet collision: two different methodologies for the same entity/date. Return ambiguity or explicit policy and preserve both source identities.
- Fanout: country GDP 100 joined with two aliases or overlapping region memberships. No result may silently sum to 200. Refuse without a valid bridge or uniqueness proof.
- Missingness: absent coordinate, suppressed observation, missing observation, estimated value and actual zero remain distinguishable.
- Numeric coordinates: equivalent finite numeric spellings resolve identically today; incompatible units and multi-value reductions remain refused until proven semantics exist.

## Public fixture families

Use UN WPP and World Bank indicators for T01–T04/T09; UN SDG DSD and content constraints for classification and supported disaggregations; Gapminder DDF for reusable entities/concepts; NHGIS for boundary allocation; FRED/ALFRED for T11; survey estimates and MOE for T08; CF/netCDF sample for T13; Data Commons facets for T17. Verify licenses and pin downloads or small reproducible extracts; no live APIs in deterministic unit tests. Synthetic cases cover privacy without personal data.

## Provider equivalence gate

Compare reference in-memory execution with each adapter at the same pinned catalog and plan. Assert keys, grain, ordered results, values, value states, complete coverage, aggregation state, revision pins, derivation evidence and structured refusals. Test stale revisions, missing pages, duplicate keys, invalid guarantees, budget overflow, unavailable metadata and permission boundaries. No numeric-only equivalence claim. Document tolerances for explicitly approximate adapters; reject silent loss or approximation.

See [roadmap](roadmap.md) and [research references](../research/references.md).
