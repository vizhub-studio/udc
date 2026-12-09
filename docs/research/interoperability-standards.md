# Interoperability standards

Status: proposed conceptual profiles; not a claim of implemented imports, exports or formal equivalence.

Prefer existing vocabularies to inventing parallel global registries. Each profile must declare supported versions, direction, required metadata, authority resolution, preserved meaning and unsupported/loss diagnostics.

| Standard | Candidate UDC correspondence | Boundary / risk |
| --- | --- | --- |
| SDMX 3.x | DSD to schema; concepts, codelists, attributes, constraints, dataflows | Preserve agency/version and attribute attachment; no automatic equivalence |
| RDF Data Cube / Cube Schema | Dataset, observation, DSD and shape exchange | See [focused crosswalk](../semantic-web-interoperability.md); no general RDF reasoner |
| SKOS | Concept schemes, exact/close/broad/narrow/related mappings | Weighted allocation and temporal validity are additional statistical contracts |
| QUDT / UCUM | Quantity kind, unit, dimensions, conversion reference | Currency, PPP and inflation require contextual factors |
| OWL-Time | Instants, intervals, temporal reference systems | Calendar membership and measure support remain distinct |
| DCAT 3 | Dataset, distribution, service, license and catalog references | Host owns storage and permissions |
| PROV-O | Entities, activities, agents, revisions and derivations | Export pinned provenance without leaking private sources |
| CSVW | Table schema, datatypes, foreign keys | Host parses files; column labels do not prove semantic identity |
| SHACL | Structural validation of exchange documents | Structural validity does not prove summarizability |
| JSON-stat | Cube dimensions, categories, values, status | Preserve ordering, sparse/null/status distinctions |
| CF/netCDF | Standard names, units, coordinate bounds, cell methods | Delegate field storage and computation |
| GeoSPARQL / DGGS | Spatial relations, CRS and grid identity | No geometric inference or implicit allocation in core |
| OGC Coverages | External spatial/temporal field description | Delegate subsetting, resampling and reductions |
| Apache Ossie | Models, keys, relationships, measures | Developing interchange format; pin exact schema version |

Additional profiles may cover Data Commons statistical variables and facets, DDF/Data Package concepts and tabular resources, Arrow/Parquet typed columns and SQL provider metadata. Physical format conversion alone cannot establish statistical comparability.

## Profile acceptance

Start with a metadata-only experiment; then bounded observation exchange; then import/export round-trip tests. Pin artifact revisions and external vocabulary versions. Require explicit IRI/identifier resolution supplied by the host. Validate structure and compare semantic signatures, keys, value states, evidence and numerical results. Reject unsupported transformations or report losses before approval. Keep optional packages independent from the zero-runtime-dependency kernel.

See [primary references](references.md), [current semantic web interoperability](../semantic-web-interoperability.md) and [roadmap](../planning/roadmap.md).
