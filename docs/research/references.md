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

## Planetary research references (December 2026)

Primary-source records/specification descriptions checked against retrieved publisher, author or project results. Full text and all historical release metadata were not independently audited. Pin exact versions before implementation.

### Earth twins and observation

- ECMWF, [DestinE overview](https://destine.ecmwf.int/about/), [phase three](https://destine.ecmwf.int/news/phase-three-of-destination-earth-confirmed/), [supercomputing estimates](https://destine.ecmwf.int/supercomputers/), [engine](https://destine.ecmwf.int/digital-twin-engine/) and [2026 simulations](https://destine.ecmwf.int/news/new-destine-climate-digital-twin-simulations-available/).
- NASA ESTO, [Earth System Digital Twins](https://esto.nasa.gov/earth-system-digital-twin/).
- ECMWF, [AIFS operational announcement](https://www.ecmwf.int/en/about/media-centre/news/2025/ecmwfs-ai-forecasts-become-operational), [ensemble announcement](https://www.ecmwf.int/en/about/media-centre/news/2025/ecmwfs-ensemble-ai-forecasts-become-operational), [version history](https://confluence.ecmwf.int/spaces/UDOC/pages/599165907/AIFS%2BVersion%2BHistory), [AI-DOP real-time research, November 3, 2026](https://www.ecmwf.int/en/about/media-centre/aifs-blog/2026/observations-forecasts-bringing-ai-dop-real-time).
- ECMWF, [ERA5T release cadence](https://www.ecmwf.int/en/about/media-centre/news/2026/era5t-reanalysis-data) and [ERA5/ERA5T documentation](https://confluence.ecmwf.int/pages/viewpage.action?pageId=488287070).
- van Vuuren et al., [The Scenario Model Intercomparison Project for CMIP7](https://gmd.copernicus.org/articles/19/2627/2026/), GMD 19 (2026); [WCRP CMIP7](https://www.wcrp-cmip.org/cmip-phases/cmip7/).
- Additional landscape leads, not independently validated here: NOAA observing twin, NASA EIS, EO platforms (Earth Engine, Planetary Computer, Open Data Cube, Euro Data Cube, openEO, STAC), Earth-2, NeuralGCM, WeatherNext, Aurora. Avoid precise capability, deployment or speed comparisons until primary project evidence is pinned.

### Mathematical and spatial foundations

- Werner Kuhn, [Core concepts of spatial information for transdisciplinary research](https://doi.org/10.1080/13658816.2012.722637), IJGIS 26 (2012).
- Hurtado, Mendelzon and collaborators, [Capturing summarizability with integrity constraints in OLAP](https://doi.org/10.1145/1093382.1093388), ACM TODS (2005).
- David I. Spivak, [Functorial data migration](https://arxiv.org/abs/1009.1166), preprint; [published article](https://www.sciencedirect.com/science/article/pii/S0890540112001010), Information and Computation (2012).
- OGC [DGGS](https://www.ogc.org/standards/dggs/), [Moving Features](https://www.ogc.org/standards/movingfeatures/), [OMS / ISO 19156:2023](https://www.ogc.org/standards/om/), [SensorThings 2.0 announcement](https://www.ogc.org/announcement/sensorthings-api-version-2-0-standard/).
- H3, [hierarchical containment](https://h3geo.org/docs/library/containment/). CF 1.13 link above; UGRID, HEALPix, xdggs, MobilityDB and Scheider's support-semantics research are additional profile leads requiring version-specific validation.

### Virtual assets and incremental execution

- ECMWF, [Polytope/GribJump](https://destine.ecmwf.int/news/polytope-navigating-destination-earth-digital-twins-data-deluge/) and [2026 extraction discussion](https://www.ecmwf.int/en/about/media-centre/focus/2026/polytope-making-access-weather-and-climate-data).
- [Zarr v3 sharding codec](https://zarr-specs.readthedocs.io/en/latest/v3/codecs/sharding-indexed/index.html), [VirtualiZarr (including Kerchunk references)](https://virtualizarr.readthedocs.io/en/stable/), [Icechunk specification](https://icechunk.io/en/stable/spec/), [Apache Iceberg table specification](https://iceberg.apache.org/spec/) (v3 geospatial types).
- Budiu et al., [DBSP: Automatic Incremental View Maintenance for Rich Query Languages](https://doi.org/10.14778/3587136.3587137), PVLDB (2023); [Feldera introduction](https://docs.feldera.com/sql/intro/).
- McSherry et al., [Differential dataflow](https://www.microsoft.com/en-us/research/publication/differential-dataflow/), CIDR (2013). Materialize is a candidate adapter; no tested integration.

### Accounting, privacy and geography

- Grassi et al., [Harmonising the land-use flux estimates of global models and national inventories for 2000–2020](https://essd.copernicus.org/articles/15/1093/2023/), ESSD 15 (2023), doi:10.5194/essd-15-1093-2023. Published abstract confirms residual gap 0.3 GtCO2/yr after -6.4 adjustment.
- Lynch, Cain, Pierrehumbert and Allen, [Demonstrating GWP*](https://doi.org/10.1088/1748-9326/ab6d7e), ERL (2020). Exact formula/version must be pinned and independently checked before implementation.
- US Census Bureau, [2020 Census Disclosure Avoidance System TopDown Algorithm](https://www.census.gov/library/working-papers/2022/adrm/CED-WP-2022-002.html) (2022).
- [World Historical Gazetteer attestations](https://docs.whgazetteer.org/content/v4/data-model/attestations.html), [Overture divisions](https://docs.overturemaps.org/guides/divisions/) and [hierarchies](https://docs.overturemaps.org/schema/reference/divisions/types/hierarchy/).

### Trust and agentic science

- Gaia-X, [architecture 3.1 trust framework](https://docs.gaia-x.eu/technical-committee/architecture-document/latest/trust_framework_architecture/) and [Danube context](https://docs.gaia-x.eu/technical-committee/architecture-document/25.11/gaia-x_context/).
- Kuznetsov et al., [From FAIR to AWARE: Data Readiness for Agentic AI in the Earth Sciences](https://arxiv.org/abs/2611.25209), November 2026 preprint (abstract/metadata checked).
- [ESM-Bench: A Benchmark for Evaluating Whether AI Agents Understand Earth System Model Physics and Code](https://arxiv.org/abs/2611.28477), November 2026 preprint (bibliographic record checked).

### Evidence limitations and corrections

Source-specific performance and recent emissions/budget figures in the supplied research are not independently reproduced; omit them as factual gates. The covariance and clipping Monte Carlo illustrations lack complete fixture parameters and are explicitly non-reproducible as supplied. Unit arithmetic is recomputed in [virtual execution](../planning/virtualized-execution.md); synthetic fixtures distinguish model assumptions from real Census behavior. Operational AI-DOP deployment, exact GERS reset claims and specific model comparison figures are not established by retrieved primary evidence. No claims of Gaia-X compliance, tested planetary execution, or universal absence of competitor safeguards.

## R08–R17 formal foundations: evidence register

Primary specifications, publisher/author records and project documentation checked for relevance (December 2026); this is a bibliographic and scoped claim check, not a full paper/theorem audit or a replication. Existing references above remain applicable.

| ID  | Primary record / publication status                                                                                                                                                                                                                                                                                                                                                                                                         | Supported relevance                                                              |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| R08 | [CF Conventions 1.13](https://cfconventions.org/cf-conventions/release/v1.13.0/cf-conventions.html), released specification                                                                                                                                                                                                                                                                                                                 | Axis-specific cell methods and measures                                          |
| R09 | Green, Karvounarakis, Tannen, [Provenance semirings](https://doi.org/10.1145/1265530.1265535), PODS 2007; Spivak and Hurtado et al. above                                                                                                                                                                                                                                                                                                   | Annotation algebra and structural migration, not automatic numerical correctness |
| R10 | Katzfuss and Guinness, [A General Framework for Vecchia Approximations of Gaussian Processes](https://doi.org/10.1214/19-STS755), Statistical Science 2021                                                                                                                                                                                                                                                                                  | Sparse approximation framework                                                   |
| R11 | [Workflow Run RO-Crate profiles](https://www.researchobject.org/workflow-run-crate/profiles/), project specification; [ReproBLAS](https://bebop.cs.berkeley.edu/reproblas/), project documentation; [ExBLAS](https://github.com/riakymch/exblas), project repository                                                                                                                                                                        | Workflow lineage and candidate reproducible numerical primitives                 |
| R12 | Budiu et al., DBSP above; Tangwongsan, Hirzel, Schneider, [FiBA](https://research.ibm.com/publications/optimal-and-general-out-of-order-sliding-window-aggregation), PVLDB 2019                                                                                                                                                                                                                                                             | Incremental view maintenance and out-of-order associative window aggregation     |
| R13 | Tian and Pearl, [Probabilities of Causation: Bounds and Identification](https://escholarship.org/uc/item/44s6x4c7), 2000 author archive; Hannart et al., [Causal Counterfactual Theory](https://doi.org/10.1175/BAMS-D-14-00034.1), BAMS 2016; Shepherd et al., [Storylines](https://doi.org/10.1007/s10584-018-2317-9), Climatic Change 2018                                                                                               | Conditional causal identification and storyline approach                         |
| R14 | Zhu, Van Hentenryck, Fioretto, [Bias and Variance of Post-processing in DP](https://arxiv.org/abs/2010.04327), AAAI 2021 author preprint; Zhu, Fioretto, Van Hentenryck, [Fairness Perspective](https://ijcai.org/proceedings/2022/559), IJCAI 2022; Census [DHC NMF release](https://www.census.gov/newsroom/press-releases/2023/2020-census-dhc-noisy-measurement-file.html), 2023 official release                                       | Model-dependent bias, utility, NMF research-product status                       |
| R15 | Overture, WHG and UN M49 references above; [Natural Earth disputed boundaries policy](https://www.naturalearthdata.com/about/disputed-boundaries-policy/), project documentation (multiple POV support from v5)                                                                                                                                                                                                                             | Distinct reporting conventions; validate individual dataset POV metadata         |
| R16 | [AMD SEV](https://www.amd.com/en/developer/sev.html), vendor documentation; Li et al., [ZKSQL](https://doi.org/10.14778/3594512.3594513), PVLDB 2023; Poddar et al., [Senate](https://www.usenix.org/conference/usenixsecurity21/presentation/poddar), USENIX Security 2021                                                                                                                                                                 | Candidate attestation, query proofs and maliciously secure analytics profiles    |
| R17 | Chen et al., [ScienceAgentBench](https://proceedings.iclr.cc/paper_files/paper/2025/hash/f12b4df26344f3be803c06b555252efe-Abstract-Conference.html), ICLR 2025; [project metrics](https://osu-nlp-group.github.io/ScienceAgentBench/); Majumder et al., [DiscoveryBench](https://proceedings.iclr.cc/paper_files/paper/2025/hash/0d70af566e69f1dfb687791ecf955e28-Abstract-Conference.html), ICLR 2025; ESM-Bench and AWARE preprints above | Distinguish execution, scientific success and task/process evaluation            |

Further primary-source leads requiring exact version/theorem verification before adoption: Scheider's support-semantics research, exact CQL aggregation conditions, Demmel/Nguyen reproducible sums, verifiable differential privacy protocols, and an interoperable ODRL-VC to DCQL policy integration. No specific theorem numbers, performance speedups or model leaderboard percentages asserted for these unverified leads. The provided recent ESM-Bench/AWARE results remain preprint evidence, not deployed performance. Source-specific covariance, DP, and distributed reduction simulations lack complete original parameters; use the fully specified synthetic fixtures rather than reproducing claimed scores. The new equations and complexity counts are conditional derivations and design proposals, not quotations or benchmark measurements.

### Additional verified primary records and standards

- R08: Pebesma and Bivand, [Attributes and Support](https://r-spatial.org/book/05-Attributes.html), author textbook chapter; [sf attribute–geometry relationships](https://r-spatial.github.io/sf/articles/sf1.html), project documentation. Constant attributes have point-support semantics throughout a geometry; identity can become a constant label upon subdivision, but the subgeometry does not inherit the whole object's identity. This motivates an explicit UDC transfer contract, not direct equivalence to sf internals.
- R09: Schultz and Wisnesky, [Algebraic data integration](https://www.cambridge.org/core/journals/journal-of-functional-programming/article/algebraic-data-integration/AC36B1C39D4C76A18CB54F75B0D26796), JFP (2017); categorical migrations and algebraic integration. The exact aggregation-specific extension remains to be audited.
- R10: Lindgren, Rue and Lindström, [An explicit link between Gaussian fields and Gaussian Markov random fields](https://doi.org/10.1111/j.1467-9868.2011.00777.x), JRSS B (2011); Bradley, Wikle and Holan, [Bayesian Spatial Change of Support for Count-Valued Survey Data](https://doi.org/10.1080/01621459.2015.1117471), JASA (2016); Bekas, Kokiopoulou and Saad, [An estimator for the diagonal of a matrix](https://doi.org/10.1016/j.apnum.2007.01.003), Applied Numerical Mathematics (2007). These support candidate precision, basis and probing techniques, not the supplied UDC performance projection.
- R16: W3C [ODRL Information Model 2.2](https://www.w3.org/TR/odrl-model/), Recommendation (2018); [OpenID for Verifiable Presentations 1.0](https://openid.net/specs/openid-4-verifiable-presentations-1_0.html), final standard July 2025, section 6 DCQL; [Intel TDX documentation](https://www.intel.com/content/www/us/en/developer/tools/trust-domain-extensions/documentation.html), vendor specifications. Policy expressions and credential presentation are distinct; a credential query does not establish permitted computation.
- R17: Chen et al., [Metamorphic Testing: A Review of Challenges and Opportunities](https://doi.org/10.1145/3143561), ACM Computing Surveys (2018), author [bibliographic record](https://i.cs.hku.hk/~tse/Papers/2010s/hlmtCSUR.html). Supports test generation and verification without a complete output oracle; UDC's proposed invariants are domain-specific.
