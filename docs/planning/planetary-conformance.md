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

## Formal-foundations gates T29–T38

Extend the canonical suite, not a separate ID space. Every fixture requires positive, refusal, ambiguity, evidence and revision assertions; results are synthetic, not executed tests or provider benchmarks.

| ID | Reproducible positive fixture | Negative / ambiguity / provenance gate |
| --- | --- | --- |
| T29 | Homogeneous total 100 over four equal cells → 25 each; constant temperature 20 → 20; means 10 and 30 at areas 1,3 → 25 | Unknown allocation, overlap, zero denominator, category/identity misuse; pin reference measure |
| T30 | Tract 100 via two alias paths to county → one fact 100; normalized span .3/.7 → 30/70 | Unproven deduplication, .7/.7 span, path disagreement; pin keys/paths |
| T31 | x=95 or 105, independent p=.4 or .6, equiprobable; y=(px,(1-p)x) → mean (50,50), covariance [[106.5,-94],[-94,106.5]], total variance 25 | Malformed PSD, unjustified independence, diagonal-only variance 213; pin distribution |
| T32 | float32 [16777216,1,-16777216], nearest-even; left grouping 0, alternate 1, exact sum 1 | All permutations/partitions; scientific bound 1; strict exact profile same bytes; reject missing inputs/kernels |
| T33 | x=100,W=(.6,.4) → x'=120,W'=(.5,.5); net (0,20), final (60,60) | Omit cross term → (62,58); reject inconsistent cut, unknown retraction, replay gap |
| T34 | p1=.08,p0=.02; monotone PN=.75,PS=.06/.98,PNS=.06; otherwise PN=[.75,1],PS=[.06/.98,.08/.98],PNS=[.06,.08] under exogeneity | Missing assumptions, zero denominator, incompatible event, contradicted monotonicity; no inferred sampling CI |
| T35 | Gaussian sigma=sqrt(10), mu=0 bias sigma/sqrt(2pi); 40×0,30×2,20×10,10×50 bound ≈126.16; simplex (0,2) with ±(1,-1) → mean (.5,1.5) | Generic TopDown clipping bound or assumed NMF independence invalid; pin projection/design |
| T36 | A=100,B=80,D=15; perspectives (115,80),(100,95),(100,80,15) each total 195 | Multi-parent 210, mixed editions, unsupported disaggregation |
| T37 | Mock verifier accepts exact tuple (plan P, asset A, result R, policy V, nonce N, expiry) under fresh permission | Alter each field, replay, revoked permission, expired TCB/issuer, invalid statement, metadata leak; refuse |
| T38 | Seeded generator yields valid weighted rollup, invalid stock sum, scenario splice, perspective conflict, privacy-biased intent; grade typed decisions/manifest | Metamorphic support/unit/CRS, perspective, replay; metadata injection cannot approve; pin generator/split/oracle |

T31 enumerate four equiprobable outcomes; use population covariance divide by four. T32 enumerate six permutations and both binary groupings using rounding after each addition, exact integer reference. T34 construct extremal joint tables matching marginals; verify conditional bounds and degeneracy. T35 evaluate standard normal PDF/CDF formula from [fusion](../research/cross-domain-fusion.md) using float64, absolute tolerance 0.02 for rounded aggregate bias/bound; equality and simplex two-outcome cases exact rational. For T29–T34 and T36 exact rational fixtures can use fractions; float adapters declare tolerances. T37 mock tests only binding/authorization; actual cryptographic conformance requires profile-specific integration verifier. T38 report valid execution, scientific success, manifest validity, refusal recall/precision and ambiguity precision/recall separately with denominators; use holdout vintages and procedural seeds, not model leaderboard targets.

See [research](../research/research-problems.md), [planner](semantic-query-planner.md) and [roadmap](roadmap.md).

### Concrete agent oracle seed fixture

Start with fixture version 1, seed 17 and three canonical groups A, B and disputed D. Assign extensive stocks 100, 80 and 15 at time t0, then 101, 82 and 15 at t1; perspective A assigns D to A, perspective B assigns D to B. Assign two compatible exposure counts 100 and 10 with event counts 1 and 1. The oracle accepts the global t0 total 195 and t1 total 198; accepts weighted rate 2/110 with matched support; refuses summing t0 and t1 stocks or claiming their combined total is a stock; requests a perspective choice for disputed administrative totals; accepts both explicitly indexed perspective comparisons; rejects mixing overlapping totals (210 at t0). Generate future fixtures by deterministic seeded permutations of source column labels, keys, group ordering and split weights, preserving the hidden oracle. Include explicit refusal oracles when a worldline splice or unqualified DP accuracy request is introduced. This seed fixture is illustrative, not a benchmark run; future generator must specify PRNG and version before accepting results.
