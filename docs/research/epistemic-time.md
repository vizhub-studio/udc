# Epistemic coordinates: live, historical and counterfactual Earth

Status: research and proposed semantics. The implemented Gregorian UTC model and v1 query language remain unchanged.

| Coordinate  | Meaning                                                                 | Example                                       |
| ----------- | ----------------------------------------------------------------------- | --------------------------------------------- |
| validTime   | Phenomenon instant or support interval                                  | Observed wind at a timestamp                  |
| initTime    | Forecast/simulation initialization, when applicable                     | Forecast issued from a particular model cycle |
| vintageTime | Transaction/release validity for information available as of a decision | ERA5T versus finalized ERA5                   |
| worldlineId | Epistemic scenario/realization identity, not a time axis                | Factual, counterfactual, SSP, experiment      |

Lead time is a derived interval from initialization to valid time under a declared calendar. Some simulations are not forecasts; represent absent initialization explicitly. Retrieval time, issue time and transaction time can differ. Calendar identity (including 360-day climate calendars) and half-open support must be preserved. Worldline type (observation, reanalysis, forecast, counterfactual, scenario) is not sufficient identity: pin experiment, forcing, model/version, member, harmonization epoch, realization and pairing metadata where relevant.

ECMWF reports ERA5T availability about five days behind real time and ERA5 two to three months behind. CDS may overwrite provisional files; as-of queries require an independently retained snapshot or archive, not just a timestamp. A corrected vintage updates the current view without rewriting prior published manifests. FRED/ALFRED offers a statistical analogue.

CMIP7 ScenarioMIP (van Vuuren et al. 2026) specifies new experiment pathways. Preserve CMIP6 versus CMIP7 identifiers and harmonization epochs (the research describes 2015 versus 2023; verify forcing artifact metadata per fixture). Never splice similarly named high scenarios or assert a fixed future warming difference; projections depend on model/ensemble and uncertainty. World Weather Attribution-style contrasts require explicit factual/counterfactual pairing, estimator, conditioning, model selection and uncertainty. Do not average across these distinct worldlines without a declared comparison operator.

## Observing-system lineage

ISO 19156:2023 OMS distinguishes observation, feature of interest, sample and process. SensorThings is an observation interface; OGC announced version 2.0 in late 2026, so pin the actual supported version (including STAplus only if needed). Store sensor/platform, calibration, processing version, QC flags, coverage, outage and observation regime alongside measure facets.

ECMWF's November 3, 2026 AI-DOP real-time research highlights QC and observing-system change. It is not evidence that all sensors or forecasts are interchangeable. A sensor omission can shift the modeled distribution; flag incompatible regimes and require an explicit comparison policy. Do not imply an observed outage automatically invalidates every model result. Retract faulty observations via the adapter only when the provider declares a correction; preserve suppression and revision evidence.

## Historical identity

World Historical Gazetteer attestations bind evidence, place, time, certainty and stance. Overture divisions encode political perspective and hierarchy. Use revisioned GERS, ISO, Wikidata and WHG aliases, not permanent code equivalence. A sixteenth-century locality cannot be silently assigned a modern sovereign boundary. See [fusion](cross-domain-fusion.md), [incremental execution](../planning/incremental-execution.md) and [references](references.md).

## R13 — Counterfactual identification, not just scenario differences

Use a structural causal model with intervention X in {0,1}, latent conditions U, common event definition Y=1[Z>u], and potential outcomes Y0,Y1. Pin intervention, model/run/forcing, harmonization epoch, event support and threshold, ensemble design, pairing or justified marginal design, conditioning, estimation method and sampling uncertainty. Exogeneity/consistency are substantive assumptions even for simulation ensembles; independent realizations need not be paired to estimate marginals, but cannot establish individual joint outcomes.

Define PN=P(Y0=0|X=1,Y=1), PS=P(Y1=1|X=0,Y=0), PNS=P(Y1=1,Y0=0). Under consistency, PNS=P(X=1,Y=1)PN+P(X=0,Y=0)PS. Under exogeneity and monotonicity (no prevention), with p1=P(Y1=1), p0=P(Y0=1), p1>=p0,

$$
PNS=p_1-p_0,\quad PN=1-p_0/p_1,\quad PS=(p_1-p_0)/(1-p_0).
$$

Without monotonicity but with the applicable exogeneity assumptions, the sharp marginal bounds follow from the possible overlap of the two Bernoulli outcomes:

$$
L=\max(0,p_1-p_0),\quad U=\min(p_1,1-p_0).
$$

PNS in [L,U]; PN in [L/p1,U/p1] and PS in [L/(1-p0),U/(1-p0)] for positive denominators and defined conditioning events. FAR=1-p0/p1 is PN only under the identifying assumptions; risk ratio and descriptive risk difference are separate outputs. Refuse or mark undefined where denominator or conditioning support is zero, probabilities invalid, monotonicity contradicted, or causal assumptions absent. A point estimate of a probability is not a confidence interval; propagate sampling uncertainty separately from identification bounds. Without exogeneity use a justified broader identification strategy or refuse the causal claim.

Fixture: p1=.08, p0=.02 gives RR=4, FAR=.75, monotone PNS=.06, PN=.75, PS=.06/.98. Without monotonicity PNS=[.06,.08], PN=[.75,1], PS=[.06/.98,.08/.98]. Extremal joint tables (Y1,Y0)=(1,0),(1,1),(0,1),(0,0) are (.06,.02,0,.92) and (.08,0,.02,.90). These are identification limits, not empirical model results.

```mermaid
flowchart TD
    W["Two pinned worldlines"] --> C["Matched event and conditioning"]
    C --> E{"Causal assumptions justified?"}
    E -->|No| D["Descriptive contrast or refusal"]
    E -->|Yes| M{"Monotonicity?"}
    M -->|Yes| P["Point identification"]
    M -->|No or unknown| B["Identification bounds"]
    P --> U["Separate sampling uncertainty"]
    B --> U
```

compareWorldlines should support descriptive, unconditional probabilistic and storyline-conditioned comparisons. Storylines condition on a specified circulation/physical state C=c and report conditional changes without inventing a probability for that state; selection/conditioning may alter identifiability. See Tian–Pearl, Hannart et al. and Shepherd et al. in [references](references.md), K02/K03/M04 and T34.

## R15 — Time-valid perspectives

A geographic perspective has its own authority, revision, effective interval, partition and evidence. Pin it independently of worldline and observation vintage. A historical name attestation is not a claim about its present-day sovereign attribution. Use the common atomic refinement contract in [cross-domain fusion](cross-domain-fusion.md); preserve multiple perspectives as a comparison axis, never aggregate across them as disjoint populations.
