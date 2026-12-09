# References and evidence

Research baseline: December 8, 2026. Links below are primary specifications, author publications, official project documentation or scholarly bibliographic records. Rolling documentation can change; an implementation profile must pin its actual version. The landscape is not a runtime audit.

## History and academic foundations

- Curran Kelleher, [Visualizing the Universal Data Cube](https://curran.github.io/phd/dissertation/dissertation.pdf), doctoral dissertation, September 2014; [historical implementation](https://github.com/curran/udc/tree/gh-pages).
- H.-J. Lenz and A. Shoshani, [Summarizability in OLAP and Statistical Data Bases](https://doi.org/10.1109/SSDM.1997.621175), SSDBM, pp. 132–143, 1997; see the [author's publication list](https://sdm.lbl.gov/~arie/download.papers.html).
- T. B. Pedersen and C. S. Jensen, [Multidimensional Data Modeling for Complex Data](https://archive.sigmod.org/publications/discs/2000.1/out/p_multidimensionatc.htm), ICDE, 1999.
- T. Niemi et al., [Detecting summarizability in OLAP](https://www.sciencedirect.com/science/article/pii/S0169023X13001274), Data & Knowledge Engineering.
- L. Etcheverry and A. A. Vaisman, [QB4OLAP: A New Vocabulary for OLAP Cubes on the Semantic Web](https://ceur-ws.org/Vol-905/EtcheverryAndVaisman_COLD2012.pdf), COLD, 2012; [vocabulary repository](https://github.com/lorenae/qb4olap).
- B. Kämpgen and A. Harth, [Transforming Statistical Linked Data for Use in OLAP](https://citeseerx.ist.psu.edu/document?doi=f30b0d8336016cb3c768bb024b7c5f8e0ce722d7&repid=rep1&type=pdf), historical OLAP4LD research lead. See also the [OpenCube project record](https://cordis.europa.eu/project/id/611667), European Commission.
- B. Kämpgen, S. Stadtmüller and A. Harth, [Querying the Global Cube: Integration of Multidimensional Datasets from the Web](https://link.springer.com/chapter/10.1007/978-3-319-13704-9_20), EKAW, LNCS 8876, pp. 250–265, 2014; publisher abstract and bibliographic record verified.

## Statistical systems

- Google Data Commons: [data model](https://docs.datacommons.org/data_model.html), [observation API v2](https://docs.datacommons.org/api/rest/v2/observation.html), [SDMX API 3.0](https://docs.datacommons.org/api/sdmx/).
- SDMX: [Data Structure Definition and Dataset](https://docs.sdmx.org/latest/information_model/information_model/4_Data_Structure_Definition_and_Dataset/); [2.1 information model](https://docs.sdmx.org/en/i1-doc/Sections/Section2/SDMX_2_1_SECTION_2_InformationModel.html); [UN SDG DSD and SDMX API](https://unstats.un.org/sdgs/iaeg-sdgs/sdmx-working-group/).
- [JSON-stat full specification](https://json-stat.org/full/), including observation status.
- [Gapminder DDF](https://open-numbers.github.io/ddf.html); [Gapminder data](https://www.gapminder.org/data/).
- [Data USA/Tesseract API](https://napa.datausa.io/about/api).
- [OWID semantic indicator search](https://docs.owid.io/projects/etl/api/semantic-search-api/).
- [World Bank metadata editor: data structures](https://worldbank.github.io/metadata-editor-docs/managing_data_structures.html).
- [FRED/ALFRED real-time periods](https://fred.stlouisfed.org/docs/api/fred/realtime_period.html).
- [IPUMS NHGIS geographic crosswalks](https://www.nhgis.org/geographic-crosswalks).

## Semantic layers

- [Cube data modeling](https://docs.cube.dev/reference/data-modeling/cube).
- [MetricFlow overview](https://docs.getdbt.com/docs/build/about-metricflow), [join logic](https://docs.getdbt.com/docs/build/join-logic).
- [Looker symmetric aggregates](https://docs.cloud.google.com/looker/docs/best-practices/understanding-symmetric-aggregates), [working with joins](https://docs.cloud.google.com/looker/docs/working-with-joins).
- [Apache Ossie core specification](https://github.com/apache/ossie/blob/main/core-spec/spec.md), evolving specification, formerly Open Semantic Interchange.

## Vocabularies and scientific systems

- W3C [RDF Data Cube](https://www.w3.org/TR/vocab-data-cube/) (2014 Recommendation), [SKOS](https://www.w3.org/TR/skos-reference/), [PROV-O](https://www.w3.org/TR/prov-o/), [OWL-Time](https://www.w3.org/TR/owl-time/), [DCAT 3](https://www.w3.org/TR/vocab-dcat-3/) (2024 Recommendation), [CSVW metadata](https://www.w3.org/TR/tabular-metadata/), [SHACL](https://www.w3.org/TR/shacl/).
- [Cube Schema](https://cube.link/) (Zazuko, June 2026 document); [QUDT catalog](https://www.qudt.org/catalog/qudt-catalog.html); [UCUM 2.2](https://ucum.org/ucum) (2024).
- [xarray data structures](https://docs.xarray.dev/en/latest/user-guide/data-structures.html); [CF conventions 1.13](https://cfconventions.org/Data/cf-conventions/cf-conventions-1.13/cf-conventions.html); [xarray Zarr encoding](https://docs.xarray.dev/en/latest/internals/zarr-encoding-spec.html); [Zarr specifications](https://zarr-specs.readthedocs.io/).
- OGC [GeoSPARQL](https://www.ogc.org/standards/geosparql/), [DGGS](https://www.ogc.org/standards/dggs/); [rasdaman coverage services guide](https://doc.rasdaman.org/stable/05_geo-services-guide.html).

## Evidence limits

Primary documentation and bibliographic search results were consulted for the survey. The W3C vocabulary references, Cube Schema and UCUM were additionally checked against their specification pages. The Global Cube citation was verified against Springer. The Lenz/Shoshani DOI was corroborated by bibliographic records, although the DOI resolver could not be opened directly. Not every linked page or DOI was independently opened in full. No proprietary engine internals or runtime conformance were tested. Treat the matrix as documented architecture; revisit evidence when implementing a profile.
