# Cross-domain fusion: accounting, covariance, privacy and perspective

Status: research synthesis and proposed semantic contracts. Numerical illustrations are distinguished from published findings.

## Accounting-boundary transformations

Grassi et al. (ESSD 2023, [article](https://essd.copernicus.org/articles/15/1093/2023/)) compare national greenhouse gas inventories and global bookkeeping land-use CO2 flux estimates for 2000–2020. Different managed-land conventions account for much of the discrepancy: inventories include environmental-change sinks on managed forest that bookkeeping models generally exclude. Adding the DGVM ensemble mean managed-forest sink (-6.4 GtCO2/yr) reduces the reported global gap from 6.7 to 0.3 GtCO2/yr. This is a study-specific reconciliation, not an exact universal identity or proof that any inventory is wrong. Natural disturbances, harvested wood products, managed-land masks, signs, carbon pools and GtC versus GtCO2 conventions matter. Avoid mixing figures from different Global Carbon Budget revisions or remaining-budget estimates.

Proposed morphism grassi_2023_managed_land_bridge: pinned bookkeeping and DGVM inputs, managed-forest mask, time support, accounting convention, sign/unit conversion, method version and uncertainty; derive a separate reconciled measure and preserve both original facets. Refuse a direct difference presented as a comparable mitigation indicator without a registered transformation. Allow an explicit descriptive contrast labeled incompatible definitions if the user intends to study the discrepancy.

GWP100 integrates relative radiative forcing over a 100-year horizon; GWP* is a different warming-equivalent metric, not a replacement reporting rule. For the Lynch et al. (2020) formulation, E_CO2-we(t) = GWP100 * [r * H/dt * (E_CH4(t) - E_CH4(t-dt)) + s * E_CH4(t)], with H=100 yr, dt=20 yr, r=0.75, s=0.25. Pin the formulation, GWP factor and emissions trajectory; refuse if required lag is unavailable. Atmospheric perturbation lifetime is not half-life (for exponential decay half-life = lifetime * ln(2)). Do not use a rounded lifetime to infer exact decay fractions.

Other context-dependent transformations include exchange rates, PPP, inflation, price bases and value of statistical life. Each needs a versioned factor dataset, region/time, base and methodology; scientific attribution, discount rates and VSL choices remain explicit normative or model assumptions. Avoid circular conversions.

## Covariance and allocation

Let x be source estimates, W a deterministic allocation matrix, y = W x. Complete conservation requires 1^T W = 1^T. With covariance S_x, S_y = W S_x W^T. Then 1^T S_y 1 = 1^T S_x 1 under complete conservation. Dropping off-diagonal terms breaks subsequent uncertainty roll-ups. Require finite, symmetric positive semidefinite covariance (with declared tolerance), compatible units and coordinate ordering. Large covariance can be sparse, structured or an external operator; no mandatory dense planetary matrix.

Reproducible synthetic fixture: x=(100,200), W=((0.6,0.25),(0.4,0.75)), S_x=((100,30),(30,400)). y=(110,190), S_y=((70,115.5),(115.5,259)); total 300, variance 560. Reject malformed covariance and unsupported uncertainty. For random W, use total covariance Cov(y)=E[Cov(y|W)]+Cov(E[y|W]); conditional dependence of W and x must be modeled. Under independence the conditional covariance term is E[W S_x W^T]. Require a joint model, normalized draws, algorithm, random seed, sample count and tolerances. The supplied four-tract Monte Carlo example (83.6/162.3 versus 115.5/251.0 versus 198.1/298.9 standard errors) lacks W, x, covariance and seed; it is illustrative and cannot be a reproducible acceptance gate. See [support algebra](spatial-support-algebra.md) for transfer operators.

## Differential privacy and bias

The US Census 2020 TopDown Algorithm applies privacy accounting and constrained post-processing; exact invariants depend on the product and hierarchy. Nonnegative post-processing can create bias in sparse regions; neither unbiasedness nor a universal positive bias follows for every off-spine aggregate. Differential privacy protects disclosures, not measurement accuracy. Record mechanism, release/product, rho or epsilon/delta where applicable, neighboring relation, invariants, post-processing, uncertainty and bias evidence. Keep privacy metadata separate from value availability and quality. A host must authorize any noisy measurement access; never bypass post-processing or infer private values.

The supplied simplified independent Gaussian clipping simulation reports true total 760 and mean 825.5 (+8.6%); the full block vector and seed are missing. This is not a measured TopDown bias. A minimal reproducible analytic check: for true count zero and continuous centered Gaussian N with sigma>0, E[max(0,N)]=sigma/sqrt(2*pi)>0. For zCDP Gaussian sensitivity one and rho=0.05, sigma=sqrt(1/(2*rho))≈3.162. Rounding, correlation, invariants and real release optimization change the result. Emit a warning or justified bound, never apply a universal 8.6% correction.

## Political and historical perspective

Overture divisions' perspective and hierarchy semantics and WHG's time-bound attestations motivate an explicit perspective, boundary edition, geometry role (land versus territorial) and valid interval when administrative choices affect the operation. Permit a declared neutral/default perspective only if the query contract explicitly pins it and the requested roll-up is unambiguous. Multiple competing claims coexist; do not count one region twice or adjudicate sovereignty. Alias stability is release-specific. Do not assert a universal GERS identifier reset without verified release evidence.

Scientific disagreement, causal non-identifiability and structural model error cannot be resolved by a type system. Return typed alternatives and provenance. See [planetary conformance](../planning/planetary-conformance.md), [references](references.md).

## R10 — Random crosswalks and structured uncertainty

For y=Wx, the law of total covariance is Cov(y)=E[W Cov(x|W) W^T]+Cov(W E[x|W]). If x and W are independent, with source mean m and covariance S, this becomes E[W S W^T]+Cov(W m). Write W=W0+E with W0=E[W], E[E]=0, mutually uncorrelated perturbation columns of E with covariance Omega_j, and 1^T W=1^T almost surely. Then

$$
\operatorname{Cov}(y)=W_0 S W_0^\top+\sum_j(S_{jj}+m_j^2)\Omega_j.
$$

The column-sum constraint implies Omega_j 1=0. The total y equals total x almost surely, so the total variance is conserved even when W and x are dependent; the simplified covariance expression is not valid in that case. Negative off-diagonal allocation covariance can offset positive source covariance. Do not discard it for subsequent aggregations. A bounded model must pin coordinate ordering, support, uncertainty units, joint dependence, distribution or paired draws, and PSD/error tolerances.

Exact synthetic fixture: x is 95 or 105 with equal probability; independently p is 0.4 or 0.6 with equal probability; y=(px,(1-p)x). Four equiprobable outcomes (38,57), (57,38), (42,63), (63,42) have mean (50,50), population covariance [[106.5,-94],[-94,106.5]] and total variance 25. This enumerated fixture replaces unsupported numerical precision claims from a supplied four-tract 200,000-draw simulation (input matrices, stochastic model and seed missing). With fixed p=0.5 the covariance matrix entries are all 6.25. Both conserve aggregate variance; diagonal-only stochastic variance would wrongly give 213.

For N=10^7 source units, M=10^6 targets, and nnz(W)=4×10^7, dense float64 source covariance costs 8N²=800 decimal TB; target covariance alone costs 8M²=8 TB. A rank/ensemble size m=100 requires 4(N+M)m=4.4 decimal GB for float32 source and target factors, excluding W, workspace and outputs. Sparse W times a dense factor costs approximately 2 nnz(W)m=8×10^9 floating-point operations. Dense multiplication of W and S has a different cost depending on W sparsity and whether the full target covariance is requested; no universal speedup or real-time claim follows. The supplied 2.5×10^10-fold figure compares unlike work and is not a gate.

| Representation                         | Propagation contract                              | Limit                                                                                         |
| -------------------------------------- | ------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Dense covariance                       | Fixed W: W S W^T                                  | O(N²) source storage; full output O(M²)                                                       |
| Ensemble anomalies / replicate weights | W A; paired W_k,x_k for joint uncertainty         | Sample covariance uses appropriate scaling; survey replicate weights use their design formula |
| Low-rank basis                         | Push factor and latent covariance                 | Truncation error and lost dependence must be measured                                         |
| SPDE–GMRF / general Vecchia            | Precision operator Q and declared solve tolerance | Sparse factors/fill-in depend on ordering, graph and approximation                            |
| Randomized variance probes             | Estimate diagonal of W Q^-1 W^T with solves       | Does not recover off-diagonals; include W products and statistical probe error                |

For p probes and sparse triangular factor U, a representative cost includes O(p(nnz(U)+nnz(W))) plus factorization, setup and sampling costs; no dense inverse is required. Compare against exact small fixtures, preserve aggregate contrast variance, and refuse unsupported requested uncertainty. See I07/M02 and T31; external numerical providers own algorithms and benchmarks.

## R14 — Release-specific privacy utility

The privacy guarantee is separate from utility. For a true vector x satisfying a fixed affine constraint Ax=b and zero-mean noise, unweighted Euclidean equality-only projection is unbiased (linear projection of noise). In the single total constraint, subtract mean noise. This assumes a correct fixed invariant and exact arithmetic; a noisy or misspecified constraint changes the conclusion.

For independent or correlated marginal Gaussian noise of standard deviation sigma>0, clipping a scalar count mu>=0 to nonnegative yields

$$
b(\mu,\sigma)=\sigma\phi(\mu/\sigma)-\mu\Phi(-\mu/\sigma),\qquad
0<b(\mu,\sigma)\le \frac{\sigma}{\sqrt{2\pi}}.
$$

The bound is sharp at mu=0; the derivative in mu is -Phi(-mu/sigma). A nonnegative weighted sum of clipped cells has bound sum_i w_i sigma_i/sqrt(2pi), irrespective of correlation for the expectation; its variance requires the joint distribution. For the particular continuous Gaussian mechanism with unit sensitivity and rho-zCDP, sigma=1/sqrt(2rho); do not apply this relation to arbitrary discrete mechanisms or allocated budgets.

Fixture: rho=0.05, sigma=sqrt(10), true counts 40×0, 30×2, 20×10, 10×50 (total 760). Expected clipping bias is 40 b(0,sigma)+30 b(2,sigma)+20 b(10,sigma)+10 b(50,sigma), approximately 65.65; upper bound 100 sigma/sqrt(2pi)≈126.16. Exact simplex fixture: true vector (0,2), invariant sum 2, noise equally likely (+1,-1) or (-1,+1). Equality-only outputs (1,1),(-1,3), mean (0,2); nonnegative simplex outputs (1,1),(0,2), mean (0.5,1.5), biases (+0.5,-0.5). Parent total remains 2. This shows redistribution but does not establish universal positive bias for every sparse unit or arbitrary TDA release. The supplied 30,000-trial simulation is not a reproducible gate without full seed and projection specification.

Proposed PrivacyPostProcessingContract pins product/release, mechanism, neighboring relation, sensitivity, privacy-accounting parameters, variance/covariance, projection class, invariant hierarchy, applicable bound derivation, evidence and limitations. Published Census noisy measurement files (NMFs) are research products, not official counts. Prefer only if an authorized, compatible estimator with documented design, invariant treatment and covariance is available; a weighted linear estimator has variance a^T S a, not automatically sum of marginal variances. Otherwise report applicable release-specific bias envelope or unknown bias and refuse a requested unsupported accuracy guarantee. No additional privacy debit for mere processing of already released DP data, but disclosure policy remains binding. See L01/L03/M05, T35 and [references](references.md).

## R15 — Perspective partitions and territorial conservation

For a bounded geographic domain and selected boundary editions, refine the overlay of registered perspectives and control zones into disjoint atomic territories A, recording uncovered areas and topology tolerance. Atomic geometry is not atomic statistical evidence: allocating historical counts or GDP to these atoms requires an approved basis, residual policy and uncertainty.

For each perspective p, define a total single-valued map pi_p:A→E_p, including explicit unassigned/disputed bins if required. For compatible additive mu defined on the same complete atomic support, the partition proof gives

$$
\sum_{e\in E_p}\mu_p(e)=\sum_{a\in A}\mu(a)=\sum_{e\in E_q}\mu_q(e).
$$

```mermaid
flowchart TD
    A["Atoms: A=100, B=80, D=15"] --> P["Perspective A: 115,80"]
    A --> Q["Perspective B: 100,95"]
    A --> N["Neutral: 100,80,15"]
    P --> S["Total 195"]
    Q --> S
    N --> S
```

Assigning the disputed atom to both A and B in a single rollup yields 210 and fails multiplicity. Keep de facto control, de jure claims, statistical codes (UN M49), and reporting conventions distinct; no endorsement or adjudication of sovereignty follows from a selected reporting perspective. Overture and Natural Earth are candidate perspective sources, not interchangeable ontologies. Require explicit geopoliticalPerspective and boundary revision where administrative attribution matters; compare different perspectives side by side, or return to a verified shared atomic basis. Never reverse an aggregate into atoms without justified allocation. Investigate overlay complexity, historical validity, disputed maritime domains and incomplete coverage. See K07, I02, I08, T36 and [epistemic coordinates](epistemic-time.md).
