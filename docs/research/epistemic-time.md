# Epistemic coordinates: live, historical and counterfactual Earth

Status: research and proposed semantics. The implemented Gregorian UTC model and v1 query language remain unchanged.

| Coordinate | Meaning | Example |
| --- | --- | --- |
| validTime | Phenomenon instant or support interval | Observed wind at a timestamp |
| initTime | Forecast/simulation initialization, when applicable | Forecast issued from a particular model cycle |
| vintageTime | Transaction/release validity for information available as of a decision | ERA5T versus finalized ERA5 |
| worldlineId | Epistemic scenario/realization identity, not a time axis | Factual, counterfactual, SSP, experiment |

Lead time is a derived interval from initialization to valid time under a declared calendar. Some simulations are not forecasts; represent absent initialization explicitly. Retrieval time, issue time and transaction time can differ. Calendar identity (including 360-day climate calendars) and half-open support must be preserved. Worldline type (observation, reanalysis, forecast, counterfactual, scenario) is not sufficient identity: pin experiment, forcing, model/version, member, harmonization epoch, realization and pairing metadata where relevant.

ECMWF reports ERA5T availability about five days behind real time and ERA5 two to three months behind. CDS may overwrite provisional files; as-of queries require an independently retained snapshot or archive, not just a timestamp. A corrected vintage updates the current view without rewriting prior published manifests. FRED/ALFRED offers a statistical analogue.

CMIP7 ScenarioMIP (van Vuuren et al. 2026) specifies new experiment pathways. Preserve CMIP6 versus CMIP7 identifiers and harmonization epochs (the research describes 2015 versus 2023; verify forcing artifact metadata per fixture). Never splice similarly named high scenarios or assert a fixed future warming difference; projections depend on model/ensemble and uncertainty. World Weather Attribution-style contrasts require explicit factual/counterfactual pairing, estimator, conditioning, model selection and uncertainty. Do not average across these distinct worldlines without a declared comparison operator.

## Observing-system lineage

ISO 19156:2023 OMS distinguishes observation, feature of interest, sample and process. SensorThings is an observation interface; OGC announced version 2.0 in late 2026, so pin the actual supported version (including STAplus only if needed). Store sensor/platform, calibration, processing version, QC flags, coverage, outage and observation regime alongside measure facets.

ECMWF's November 3, 2026 AI-DOP real-time research highlights QC and observing-system change. It is not evidence that all sensors or forecasts are interchangeable. A sensor omission can shift the modeled distribution; flag incompatible regimes and require an explicit comparison policy. Do not imply an observed outage automatically invalidates every model result. Retract faulty observations via the adapter only when the provider declares a correction; preserve suppression and revision evidence.

## Historical identity

World Historical Gazetteer attestations bind evidence, place, time, certainty and stance. Overture divisions encode political perspective and hierarchy. Use revisioned GERS, ISO, Wikidata and WHG aliases, not permanent code equivalence. A sixteenth-century locality cannot be silently assigned a modern sovereign boundary. See [fusion](cross-domain-fusion.md), [incremental execution](../planning/incremental-execution.md) and [references](references.md).
