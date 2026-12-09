# Planetary semantic conformance

Status: proposed tests, not runtime achievements. Canonical IDs T19–T28 extend [T01–T18](conformance-suite.md); this document elaborates their fixtures and gates. Each requires positive, refusal, ambiguity and provenance tests. Pin public datasets, licenses and source methods; use bounded synthetic cases first.

| ID | Fixture and positive gate | Refusal / ambiguity / evidence |
| --- | --- | --- |
| T19 | Grassi 2000–2020 bookkeeping/NGHGI reconciliation; published gap 6.7 to 0.3 GtCO2/yr under stated DGVM adjustment | Incompatible accounting scopes; preserve raw facets, mask, units and adjustment; full benchmark requires original inputs |
| T20 | Lynch 2020 GWP* with complete 20-year lag, pinned GWP100 and coefficients | Missing lag, wrong metric, incompatible emissions support; preserve operator and history |
| T21 | Flood polygon and census allocation; y=Wx, conservation, full covariance and privacy warning | Invalid W, incompatible uncertainty, suppression or unknown post-processing; do not claim simplified clipping equals TDA |
| T22 | Synthetic buoy QC change and sensor-outage facet; AI-DOP research as motivation | Reject unknown retraction or incompatible observing regime; retain sensor/calibration/version evidence |
| T23 | ERA5T -> ERA5 replacement; retained prior vintage and current batch equivalence | Missing original data, overwritten vintage or replay gap; explicit as-of refusal |
| T24 | CMIP6 and CMIP7 high scenarios, distinct experiment/harmonization metadata | No implicit splice or equality; require explicit contrast and forcing revisions |
| T25 | Paired factual/counterfactual ensembles; declared contrast, estimator and uncertainty | Unpaired or incompatible runs; no causal claim from pooling |
| T26 | Moving vessel trajectory and fixed wave field; duration-weighted sampling | Missing trajectory coverage, time/vertical mismatch, unsupported interpolation; preserve identity |
| T27 | Synthetic disputed region with two perspectives; select one pinned partition | Refuse unspecified materially conflicting perspective and double counting; preserve both claims |
| T28 | WHG attestation and modern boundary editions; time-valid identity mapping | Reject unsupported modern sovereign assignment or ambiguous historical names; retain evidence |

## Supplementary infrastructure gates

- Support: conservative remap, intensive weighted mean, categorical fields, nonnested H3 geometry, ragged multiplicity and path-commutativity counterexample.
- Covariance: use exact two-source fixture in [fusion research](../research/cross-domain-fusion.md); reject invalid covariance and preserve total variance. For stochastic weights publish full joint distribution and seed. Test analytic Gaussian clipping; do not require unreproducible reported simulations.
- Virtual assets: compare small point/polygon/trajectory subsets against reference executor; record exactness, transfer bytes, output limits and complete coverage. Optional large benchmark reports latency and actual bytes separately from the illustrative leaf-lineage budget.
- Provenance: alter shard, plan, signature or revision and reject; unavailable historical snapshot gives explicit reproducibility refusal; verify inclusion and reconstruct selected output.
- Streams: signed replacement, retries, out-of-order events, late corrections, nonlinear recomputation and batch equivalence at the same revision; test invalid retractions and state bounds.
- Federation: stale permission, cross-tenant leakage, revoked consent, replay, budget race, denied microdata export, suppressed outputs and metadata disclosure; verify signed aggregates only under trusted policy.
- Agents: prompt-like metadata must not authorize a mapping; require explicit choices for conflicting scenarios and perspectives. Check typed refusals and manifests against a deterministic expected decision, not plausibility of prose.

No live dependency in unit tests. External provider tests are opt-in, pin capability/version and credentials outside fixtures. Approximate operations require declared error tolerance and method; distinguish scientific uncertainty from numerical error and privacy bias. See [roadmap](roadmap.md).
