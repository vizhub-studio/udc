# Technical landscape

Status: research synthesis; see [references](references.md) for evidence and [planning](../planning/README.md) for proposals.

## Current UDC baseline

Version 3.7.0 is a dependency-free runtime, ESM TypeScript package targeting Node 22+. It implements source schemas, canonical dimensions/members, revisioned codelists and reviewed concordances, unresolved/conflicting identity diagnostics, measure-level provenance, constant dimension qualifiers, calendar and exact numeric coordinates, directed revision-pinned hierarchies, sparse integration, aggregation accumulators and structured calculated measures. Query results are terminal. Exact numeric ranges are supported; binning, intervals, conversion and direct multi-coordinate numeric reductions are not. Geographic associations carry geometry references rather than decoding geometry. Coverage is distinct from measure aggregation.

The metadata-first planner requires unambiguous providers and equal canonical grain. It refuses implicit source unions, sparse aggregation, inferred units or provider preference; exact provider pushdown must return complete subsets. Limits include 10,000 rows per source, 100,000 acquired rows, 1,000,000 acquired measure values and 10,000 output observations. See [current limits](../limitations.md).

## Comparative landscape

N = central/native; P = partial or extension; A = via ecosystem/adapter; — = outside primary scope. These are architectural readings, not conformance or performance certifications.

| System                   | Cross-source identity | Measure semantics   | Versioned mappings | Hierarchy/OLAP | Source/vintage | Virtual query  | Arrays |
| ------------------------ | --------------------- | ------------------- | ------------------ | -------------- | -------------- | -------------- | ------ |
| UDC 3.7                  | N                     | N, bounded          | N                  | N, bounded     | N, provenance  | N, bounded     | —      |
| Data Commons             | N                     | N                   | P                  | P              | N, facets      | N, platform    | —      |
| SDMX                     | P                     | N                   | N                  | N, structure   | N              | A              | —      |
| RDF Data Cube            | P                     | P                   | A                  | P              | A              | A              | —      |
| QB4OLAP / OLAP4LD        | P                     | P                   | P                  | N              | P              | N, SPARQL      | —      |
| Cube                     | Local model           | N                   | —                  | N              | P              | N, databases   | —      |
| MetricFlow               | Entity graph          | N                   | —                  | P              | P              | N, SQL         | —      |
| LookML                   | Local model           | N                   | —                  | N              | P              | N, SQL         | —      |
| Apache Ossie             | Model IDs             | N                   | —                  | N              | Evolving       | Exchange focus | —      |
| xarray + CF              | Coordinate labels     | Physical quantities | —                  | P, reductions  | P              | A              | N      |
| OGC Coverages / rasdaman | Spatial references    | Field semantics     | —                  | P, reductions  | P              | N              | N      |
| Gapminder DDF            | Concepts/entities     | N                   | P                  | P              | P              | DDFQL          | —      |
| Data USA/Tesseract       | Cube-local            | N                   | P                  | N              | P              | API            | —      |

## Statistical systems

[Data Commons](references.md#statistical-systems) is a particularly close conceptual relative: DCIDs, statistical variables with population and measurement qualifiers, and source/method/unit facets enable heterogeneous observation retrieval. Facet restrictions matter; source or method differences must not disappear. UDC should borrow the separation of concept, measurement specification and facet, and semantic discovery, without requiring a hosted knowledge graph.

SDMX defines data structure definitions, concepts, codelists, hierarchical classifications, attributes, dataflows, registry artifacts and constraints. Agency/version identities and content constraints are useful precedents. UDC needs bounded, loss-aware profiles, not a complete SDMX publication service. JSON-stat offers compact multidimensional exchange and per-cell status.

RDF Data Cube defines observations, datasets, dimensions, measures, attributes, slices and integrity constraints. Cube Schema adds a shape-oriented exchange approach. QB4OLAP adds levels, hierarchies and analytical vocabulary; OLAP4LD and the Global Cube line of research explored distributed statistical linked data using RDF/SPARQL. OpenCube worked on publishing, combining, analyzing and visualizing such cubes. These are important antecedents, not evidence that UDC invented federated cubes. The storage-neutral kernel is a different architectural choice.

## Semantic layers

Cube models dimensions, measures, joins and pre-aggregations. MetricFlow navigates semantic models through entity keys and generates SQL. LookML relies on declared cardinality and unique primary keys for symmetric aggregates that avoid fanout. Apache Ossie (formerly Open Semantic Interchange) is a developing metadata interchange specification, not itself a query engine. The lesson is to introduce grain, functional dependencies and cardinality guarantees before allowing cross-grain integration.

## Scientific and geographic systems

xarray uses labeled N-dimensional arrays; CF specifies physical quantities, units, coordinates and bounds; Zarr stores chunked arrays. OGC Coverages and rasdaman support field-oriented space/time queries. GeoSPARQL and DGGS provide spatial relation and reference vocabulary. UDC should refer to external fields and delegate subset, resampling and reduction, rather than explode arrays into rows. NHGIS geographic crosswalks show why weighted allocation is not identity.

## Public data harmonization

Gapminder DDF uses concepts, entities, datapoints and DDFQL. Data USA/Tesseract exposes cubes with dimensions, levels and measures. OWID is primarily a curated indicator and publication pipeline with metadata and semantic search. World Bank source metadata and UN SDG structures illustrate the importance of disaggregation and provider-specific definitions. FRED/ALFRED distinguishes observation dates from real-time vintage periods. These systems supply fixtures and adapter candidates, not a reason to import every provider into core.

See [bibliography](references.md) and [semantic foundations](statistical-semantics.md).

## Planetary systems

The [planetary landscape](planetary-digital-twin.md) adds a separate comparison of Earth digital twins, EO platforms, AI forecasting, statistical systems and proposed UDC. Do not interpret either matrix as an exhaustive runtime audit.
