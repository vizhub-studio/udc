# Semantic Web interoperability

UDC is a TypeScript semantic integration and OLAP engine. RDF Data Cube and
Cube Schema (cube.link) are vocabularies for exchanging multidimensional data
as RDF. OWL-Time describes temporal entities. These projects share important
concepts but have different responsibilities. This document records conceptual
correspondences and a possible adapter boundary, not implemented RDF support or
formal OWL equivalence.

## The shared mental model

An observation associates a coordinate (for example, country and year) with
one or more measurements (for example, population and GDP). Metadata explains
the meaning of these coordinates and measurements independently of their
physical representation.

In UDC, a `SemanticSchema` binds physical fields to dimensions and measures.
Source codes are resolved through reviewed, revision-pinned concordances;
native calendar and numeric axes have separate normalization rules. A
`CanonicalCube` retains observations and provenance and is suitable for
integration and query planning. See [concepts](concepts.md) and the
[ontology diagrams](../README.md#ontology-and-architecture).

The [W3C RDF Data Cube Vocabulary (QB)](https://www.w3.org/TR/vocab-data-cube/)
is a 2014 Recommendation informed by SDMX. It represents datasets, observations
and their component declarations in RDF. A data structure definition states
which dimensions, measures and attributes occur in the dataset.

[Cube Schema (cube.link)](https://cube.link/) is a separate Zazuko vocabulary,
not a QB extension. Its June 26, 2026 document identifies itself as a draft.
It uses RDF observation properties and SHACL constraints to describe the
structure of a cube. Its related-work appendix explains the motivation for
a simpler model and easier reuse of dimensions across providers. Its UX
extension distinguishes key and measurement roles on property shapes.

[OWL-Time](https://www.w3.org/TR/owl-time/) is complementary rather than a
competing cube model. It describes temporal positions, intervals, durations
and reference systems.

[Wikidata](https://www.wikidata.org/) is a complementary populated knowledge
graph rather than a cube exchange vocabulary. It can supply candidate concept
identifiers, code-list crosswalks and relationship evidence for host-side
review. See [Wikidata interoperability](wikidata-interoperability.md) for the
proposed discovery boundary, evidence model and offline experiments. External
identifiers do not replace UDC canonical identities or reviewed concordances.

## Conceptual crosswalk

| UDC                                         | RDF Data Cube                                | Cube Schema                                                 | Qualification                                                               |
| ------------------------------------------- | -------------------------------------------- | ----------------------------------------------------------- | --------------------------------------------------------------------------- |
| `CubeBase`                                  | `qb:DataSet`                                 | `cube:Cube`                                                 | Exportable view; UDC stages have different execution contracts.             |
| `SemanticSchema` / normalized cube metadata | `qb:DataStructureDefinition`, `qb:component` | `cube:Constraint`, SHACL property shapes                    | Physical source mappings and normalized observation structure are distinct. |
| `Dimension`                                 | `qb:DimensionProperty`                       | RDF predicate, property shape typed `cube:KeyDimension`     | UDC IDs are not necessarily IRIs.                                           |
| `MeasureDefinition`                         | `qb:MeasureProperty`                         | RDF predicate, property shape typed `cube:MeasureDimension` | Aggregation semantics need separate representation.                         |
| `Observation`, `Coordinate`, `MeasureValue` | `qb:Observation` and its component values    | `cube:Observation` and its property values                  | A coordinate is not itself an RDF observation identifier.                   |
| `Codelist`, `CodedMemberRef`                | `qb:codeList`, SKOS concepts/schemes         | SHACL value constraints, optionally SKOS resources          | UDC codes are scoped by list and revision.                                  |
| Measure unit                                | Unit attribute, e.g. SDMX unit measure       | `qudt:hasUnit`                                              | Use an explicit unit mapping, not a guessed IRI.                            |
| `Hierarchy`                                 | SKOS or `qb:HierarchicalCodeList`            | Hierarchy extension                                         | Reviewed rollup semantics and edge evidence need preservation.              |
| `Concordance`, `MeasureProvenance`          | No direct core equivalent                    | No direct core equivalent                                   | SKOS mapping and PROV-O may help but do not replace UDC contracts.          |

The crosswalk does not imply that all external data can be imported into UDC
or that all UDC data can be exported without loss. Dashed links below denote
conceptual analogues only.

```mermaid
flowchart LR
    subgraph UDC["UDC"]
        S["Semantic schema"]
        D["Dimension"]
        M["Measure definition"]
        O["Observation"]
        C["Coordinate"]
        T["Observation time"]
        X["Concordance and provenance"]
        S --> D
        S --> M
        O --> C
        O --> T
        C --> D
        X --> O
    end
    subgraph QB["RDF Data Cube"]
        QDS["Data structure definition"]
        QD["Dimension property"]
        QM["Measure property"]
        QO["Observation"]
    end
    subgraph CL["Cube Schema"]
        CS["SHACL constraint"]
        CD["Key dimension shape"]
        CM["Measure dimension shape"]
        CO["Observation"]
    end
    subgraph TIME["OWL-Time"]
        TI["Instant"]
        TV["Proper interval"]
    end
    S -.-> QDS
    S -.-> CS
    D -.-> QD
    D -.-> CD
    M -.-> QM
    M -.-> CM
    O -.-> QO
    O -.-> CO
    T -.-> TI
    T -.-> TV
```

## A concrete example

Consider population and births by country and calendar year. A source may
encode country as ISO alpha-3 while another uses numeric codes. UDC resolves
these to common canonical member identities using reviewed concordances,
rather than equating strings that happen to match.

In an RDF export, the country and year would be coordinate predicates,
with population and births as separate measurement predicates. QB would
declare those roles in its data structure definition; Cube Schema would
declare them through its property shapes. A canonical country IRI can be
shared when the host has an authoritative mapping.

The year coordinate is not necessarily the measurement instant or interval.
Population might be a July 1 stock and births a total over the calendar year.
UDC preserves this distinction through measure-specific observation time
and aggregation policies. OWL-Time instants and proper intervals are possible
representations of that timing; a duration quantity is not a coordinate or
an interval. Do not infer observation timing from a year label alone.
UDC uses half-open Gregorian UTC intervals, so boundary and reference-system
semantics must be explicit when exchanging temporal information.

## Where UDC adds execution semantics

- **Identity resolution:** revision-pinned, reviewed source-to-canonical
  mappings, with explicit unresolved and conflict outcomes. An RDF identifier
  alone does not prove equivalence.
- **Analytical execution:** declarative source selection, joins, filters,
  calculations, hierarchy rollups and measure-specific aggregation.
- **Provenance:** source row and field, source coordinate, snapshot, schema
  revision and mapping evidence remain available per value.
- **Missingness:** absent measure keys in sparse joins differ from reported
  null values. An adapter must not conflate them or invent observations.

These features are not claims that linked data systems cannot implement
the same capabilities; they are UDC contracts not supplied by the core
exchange vocabularies alone.

## Proposed interoperability path

Keep the native model and query engine independent of RDF storage, networking
and serialization. The host supplies authoritative identifiers and mappings;
do not assume a UDC string ID is a globally meaningful IRI.

1. **Metadata-only experiment.** Define a pure adapter for a revision-pinned
   normalized cube description. Use an explicit host-supplied IRI resolver for
   dimension and measure identities and distinct identities for dataset and
   structure. Export deterministic RDF statements for a small QB profile;
   compare a Cube Schema SHACL representation of the same fixture. No
   observation materialization, runtime dependencies or query changes.
   Document unsupported metadata with explicit diagnostics. Validate the
   structure and role declarations with fixtures; metadata alone is not a
   complete exported cube.
2. **Observation exchange.** Choose and document a multi-measure profile,
   typed numeric and temporal values, null/missing handling, revision-aware
   observation identifiers and provenance. Test against the respective
   integrity constraints and SHACL shapes. Do not silently drop unsupported
   semantics.
3. **Import and round trips.** Accept an explicitly supported subset of each
   vocabulary, validate inputs, and map them to UDC source metadata and
   observations. Require reviewed identity and unit mappings. Test semantic
   round trips, including rejection and loss diagnostics.
4. **Query interoperability (optional).** Investigate a bounded SPARQL-to-UDC
   translation only after the exchange contract is established. RDF graph
   querying and UDC analytical planning have different semantics.

The first implementation is an experiment, not a commitment to prefer QB
over Cube Schema long term. Revisit that choice using validator results,
real datasets and consumer requirements.

## References

- [RDF Data Cube Vocabulary](https://www.w3.org/TR/vocab-data-cube/), W3C.
- [Cube Schema](https://cube.link/), Zazuko, especially sections 1–3 and Appendix A.
- [Time Ontology in OWL](https://www.w3.org/TR/owl-time/), W3C/OGC.
- [SHACL](https://www.w3.org/TR/shacl/), W3C.
- [SKOS](https://www.w3.org/TR/skos-reference/), W3C.
- [PROV-O](https://www.w3.org/TR/prov-o/), W3C.
- [QUDT](https://qudt.org/).

## Broader interoperability research

The [standards landscape](research/interoperability-standards.md) considers SDMX, JSON-stat, CSVW, DCAT, QUDT, CF and other optional profiles alongside the focused RDF crosswalk above. See the [research bibliography](research/references.md). These are conceptual correspondences, not implemented adapters.
