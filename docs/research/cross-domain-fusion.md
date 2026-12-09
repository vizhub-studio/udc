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
