# Interoperability standards

Status: proposed conceptual profiles; not a claim of implemented imports, exports or formal equivalence.

Prefer existing vocabularies to inventing parallel global registries. Each profile must declare supported versions, direction, required metadata, authority resolution, preserved meaning and unsupported/loss diagnostics.

| Standard                    | Candidate UDC correspondence                                           | Boundary / risk                                                                       |
| --------------------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| SDMX 3.x                    | DSD to schema; concepts, codelists, attributes, constraints, dataflows | Preserve agency/version and attribute attachment; no automatic equivalence            |
| RDF Data Cube / Cube Schema | Dataset, observation, DSD and shape exchange                           | See [focused crosswalk](../semantic-web-interoperability.md); no general RDF reasoner |
| SKOS                        | Concept schemes, exact/close/broad/narrow/related mappings             | Weighted allocation and temporal validity are additional statistical contracts        |
| QUDT / UCUM                 | Quantity kind, unit, dimensions, conversion reference                  | Currency, PPP and inflation require contextual factors                                |
| OWL-Time                    | Instants, intervals, temporal reference systems                        | Calendar membership and measure support remain distinct                               |
| DCAT 3                      | Dataset, distribution, service, license and catalog references         | Host owns storage and permissions                                                     |
| PROV-O                      | Entities, activities, agents, revisions and derivations                | Export pinned provenance without leaking private sources                              |
| CSVW                        | Table schema, datatypes, foreign keys                                  | Host parses files; column labels do not prove semantic identity                       |
| SHACL                       | Structural validation of exchange documents                            | Structural validity does not prove summarizability                                    |
| JSON-stat                   | Cube dimensions, categories, values, status                            | Preserve ordering, sparse/null/status distinctions                                    |
| CF/netCDF                   | Standard names, units, coordinate bounds, cell methods                 | Delegate field storage and computation                                                |
| GeoSPARQL / DGGS            | Spatial relations, CRS and grid identity                               | No geometric inference or implicit allocation in core                                 |
| OGC Coverages               | External spatial/temporal field description                            | Delegate subsetting, resampling and reductions                                        |
| Apache Ossie                | Models, keys, relationships, measures                                  | Developing interchange format; pin exact schema version                               |

Additional profiles may cover Data Commons statistical variables and facets, DDF/Data Package concepts and tabular resources, Arrow/Parquet typed columns and SQL provider metadata. Physical format conversion alone cannot establish statistical comparability.

## Profile acceptance

Start with a metadata-only experiment; then bounded observation exchange; then import/export round-trip tests. Pin artifact revisions and external vocabulary versions. Require explicit IRI/identifier resolution supplied by the host. Validate structure and compare semantic signatures, keys, value states, evidence and numerical results. Reject unsupported transformations or report losses before approval. Keep optional packages independent from the zero-runtime-dependency kernel.

See [primary references](references.md), [current semantic web interoperability](../semantic-web-interoperability.md) and [roadmap](../planning/roadmap.md).

## Proposed planetary profiles

| Profile                             | Semantics and boundary                                                      |
| ----------------------------------- | --------------------------------------------------------------------------- |
| CF/UGRID and DGGS                   | Support, mesh, cell measures, CRS; logical index is not geometric partition |
| OGC Moving Features                 | Trajectory identity, support and sampling                                   |
| OMS/SensorThings                    | Observation process, sensor and sampling facets; pin supported version      |
| CMIP7 controlled vocabularies       | Experiment, model, member and forcing identity                              |
| WHG and Overture                    | Dated attestations, revisioned aliases and perspective                      |
| Polytope/GribJump                   | Feature extraction with declared exactness and completeness                 |
| Zarr/Icechunk/VirtualiZarr/Kerchunk | Virtual chunk references, snapshot and retention                            |
| Iceberg/GeoParquet                  | Typed vector assets, CRS and table revision                                 |
| DBSP/Differential Dataflow          | Signed change and replay contract, external state                           |
| Gaia-X-aligned enclave              | Host trust, local compute and policy evidence                               |

These are design candidates, not standards compliance or implemented support. See [references](references.md), [planetary architecture](../planning/planetary-architecture.md) and [virtual execution](../planning/virtualized-execution.md).

## Formal guarantees and external evidence profiles (proposed)

| Profile                                | Preserve / verify                                                               | Not implied                                                             |
| -------------------------------------- | ------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| CF 1.13, UGRID, spatial AGR            | Cell methods/measures, topology, axis support and revision                      | Homogeneous allocation or interchangeable categories                    |
| Workflow Run RO-Crate                  | Profile version, run inputs/outputs, code and execution metadata                | Retention or bitwise identity                                           |
| DBSP / Differential Dataflow           | Signed changes, revision, progress frontier and replay                          | Unbounded state or arbitrary constant-time retraction                   |
| Natural Earth, Overture, UN M49        | Edition, perspective, claim/control/statistical distinctions                    | A unique political truth or exact crosswalk                             |
| W3C ODRL and VC, OpenID4VP DCQL        | Pinned policy vocabulary and credential requirements                            | Automatic policy-to-query compilation or legal authorization            |
| SEV-SNP/TDX, ZKSQL, verifiable DP, MPC | Provider version, threat model, committed plan/assets/result, verifier evidence | Correct scientific assumptions, valid release, or universal performance |

External execution, credential processing and proof verification are host-owned; UDC consumes scoped evidence without credentials or new runtime dependencies. See [references](references.md), [sovereign federation](../planning/sovereign-federation.md) and [virtual execution](../planning/virtualized-execution.md). Exact profile versions, unsupported mappings and conformance requirements are pinned before implementation.
