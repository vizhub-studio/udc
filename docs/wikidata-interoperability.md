# Wikidata as complementary semantic infrastructure

Status: exploratory architecture, not an implemented integration.

UDC integrates quantitative observations using explicit semantic schemas,
reviewed concordances, revision-pinned provenance and deterministic OLAP
execution. [Wikidata](https://www.wikidata.org/) is a collaboratively maintained
knowledge graph of concepts, entities, properties and referenced statements.
It can supply candidate semantic references and mappings; it cannot decide
which observations are statistically comparable or which mappings are safe.

This document complements [Semantic Web interoperability](semantic-web-interoperability.md).
RDF Data Cube and Cube Schema describe multidimensional exchange, OWL-Time
describes temporal entities, SKOS describes concepts and mappings, and QUDT
describes units and quantities. Wikidata provides populated entity identifiers
and relationships. Official statistical standards and source documentation
remain authoritative for their respective definitions and editions.

## Architecture and ownership

```mermaid
flowchart TD
    subgraph External["External semantic infrastructure"]
        WD["Wikidata"]
        Standards["Official classifications and source metadata"]
        Vocab["SKOS · QUDT · OWL-Time"]
    end
    subgraph Host["Host application / offline metadata tooling"]
        Discovery["Discover candidate mappings"]
        Review["Validate evidence and approve"]
        Catalog["Revision-pinned metadata catalog"]
        Discovery --> Review --> Catalog
    end
    subgraph UDC["UDC"]
        Schema["SemanticSchema"]
        Concordance["Reviewed Concordance"]
        Hierarchy["Approved Hierarchy"]
        Cube["CanonicalCube"]
        Query["OLAP execution"]
        Schema --> Cube
        Concordance --> Cube
        Cube --> Query
        Hierarchy --> Query
    end
    WD --> Discovery
    Standards --> Discovery
    Vocab --> Discovery
    Catalog --> Schema
    Catalog --> Concordance
    Catalog --> Hierarchy
    Data["Physical datasets"] --> Cube
    Query --> Result["Query result and provenance"]
    classDef external fill:#dbeafe,stroke:#2563eb,color:#172554
    class WD,Standards,Vocab external
```

The host owns network access, discovery, authorization, caching, verification,
approval, snapshot storage and refresh. UDC consumes local, reviewed inputs.
The same pinned inputs must produce the same result without a network
connection. No query should silently consult Wikidata, infer a mapping,
change a canonical ID or reinterpret a previously approved classification.

## Conceptual crosswalk

| UDC concept                             | Potential external reference                               | Qualification                                                             |
| --------------------------------------- | ---------------------------------------------------------- | ------------------------------------------------------------------------- |
| Dimension                               | Wikidata concept item                                      | Axis meaning and permitted representation remain local.                   |
| MeasureDefinition                       | Concept item, observation property, official indicator URI | Methodology, unit, scaling, qualifiers and aggregation remain explicit.   |
| Codelist                                | Classification item or official vocabulary URI             | Namespace, edition and code formatting must remain distinct.              |
| CodedMemberRef                          | Code statement on an item                                  | Validate the source vocabulary and revision, not just the string.         |
| Member                                  | Entity IRI                                                 | An annotation does not determine canonical identity.                      |
| Concordance / CodeMapping               | Shared external entity or reviewed mapping evidence        | Candidate only; exactness, temporal scope and conflicts require approval. |
| Hierarchy                               | Administrative or statistical relationships                | Validate the intended classification and rollup semantics separately.     |
| Unit                                    | QUDT unit or Wikidata unit item                            | No implicit conversion or dimensional compatibility inference.            |
| MeasureProvenance / HierarchyProvenance | Statement references and source snapshots                  | Preserve existing UDC lineage; external evidence supplements it.          |

These are conceptual correspondences, not formal OWL equivalences or
implemented RDF support.

```mermaid
flowchart LR
    subgraph UDC["UDC"]
        D["Dimension"]
        M["MeasureDefinition"]
        C["Codelist"]
        E["Member"]
        H["HierarchyEdge"]
    end
    subgraph WD["Wikidata"]
        Concept["Concept item"]
        Property["Observation property"]
        Standard["Classification item"]
        Entity["Entity item"]
        Statement["Qualified statement"]
    end
    D -.->|concept reference| Concept
    M -.->|concept reference| Concept
    M -.->|property reference| Property
    C -.->|classification reference| Standard
    E -.->|entity reference| Entity
    H -.->|candidate evidence| Statement
    classDef external fill:#dbeafe,stroke:#2563eb,color:#172554
    class Concept,Property,Standard,Entity,Statement external
```

## External semantic references

Consider a provider-neutral annotation rather than Wikidata-specific fields
on each type. An illustrative future representation is:

```ts
type SemanticReference = {
  uri: string;
  relationship: "exact" | "close" | "broader" | "narrower" | "related";
  provenance?: {
    source: string;
    revision?: string;
    retrievedAt?: string;
  };
};
```

This is a design sketch, not a public API. Relationship direction is from the
local concept toward the external target: broader means the local concept is
broader than the target. An exact annotation requires review and does not
assert owl:sameAs, create a concordance or enable a join. SKOS mapping
relationships are useful conceptual inspiration, not an automatic translation.
A future proposal must specify reference roles (concept, property, unit,
classification), evidence requirements, ownership, serialization and
revision semantics. Optional provenance in this sketch is not permission to
approve unevidenced mappings. Keep UDC IDs stable, including qualified
same-vocabulary identities. An external URI is not a replacement for a
dimension-scoped member ID, codelist revision or approved CodeMapping.

For example, a population-size measure may have a related reference to
[Q1613416](https://www.wikidata.org/wiki/Q1613416), but its local stock
observation semantics, unit, scale, geographic coverage, and per-axis
aggregation remain explicit. A reference to a property such as
[P1082](https://www.wikidata.org/wiki/Property:P1082) is a separate role.
Exact equivalence requires a match to the source's definition.

## Geographic concordance experiment

A targeted live query via a Wikidata MCP server returned the following
identifiers for the United States ([Q30](https://www.wikidata.org/wiki/Q30)).
The query is repeatable against the Wikidata Query Service, but results from
the mutable service are not a pinned dataset.

```sparql
SELECT ?alpha2 ?alpha3 ?numeric ?m49 WHERE {
  wd:Q30 wdt:P297 ?alpha2;
         wdt:P298 ?alpha3;
         wdt:P299 ?numeric;
         wdt:P2082 ?m49.
}
```

| Property | Vocabulary         | Returned code |
| -------- | ------------------ | ------------- |
| P297     | ISO 3166-1 alpha-2 | US            |
| P298     | ISO 3166-1 alpha-3 | USA           |
| P299     | ISO 3166-1 numeric | 840           |
| P2082    | UN M49             | 840           |

The full M49 statement returned normal rank and a reference to the
[UN Statistics Division M49 standard](https://unstats.un.org/unsd/methodology/m49/).
That official crosswalk is the preferred evidence for M49/ISO alignment.
Wikidata can help discover mappings and extend investigations to less
well-aligned vocabularies. A single verified example does not establish
complete coverage or correctness.

```mermaid
flowchart TD
    A["ISO alpha-2: US"] -.-> Q["Wikidata Q30"]
    B["ISO alpha-3: USA"] -.-> Q
    C["ISO numeric: 840"] -.-> Q
    D["UN M49: 840"] -.-> Q
    Q --> Evidence["Candidate concordance evidence"]
    Official["Official classification edition"] --> Evidence
    Evidence --> Review["Review identity, edition and scope"]
    Review --> Member["UDC canonical member"]
    classDef external fill:#dbeafe,stroke:#2563eb,color:#172554
    class Q external
```

Never equate code strings across vocabularies merely because they match.
Preserve leading zeros, territory definitions, obsolete codes, source edition
and effective dates. Regions and aggregates (including WPP-specific
classifications) are not necessarily ISO countries. A shared Wikidata item
does not by itself prove exact statistical coverage. Missing, multiple or
conflicting candidates must remain unresolved until reviewed. Do not
materialize artificial concordances for approved same-vocabulary identities.

## Statistical measures and dimensions

Targeted entity/property searches and direct statement retrieval established
these candidate references:

| Statistical concept  | Wikidata item    | Wikidata property | Caveat                                                        |
| -------------------- | ---------------- | ----------------- | ------------------------------------------------------------- |
| Population size      | Q1613416         | P1082             | Stock date, scope, population basis and units matter.         |
| Life expectancy      | Q188419          | P2250             | Not necessarily life expectancy at birth or a particular sex. |
| Population density   | Q22856           | Not established   | Area versus volume and denominator definition matter.         |
| Total fertility rate | Not investigated | P4841             | Verify indicator methodology and population scope.            |
| Age                  | Q185836          | Not proposed      | Age at observation, units and interval semantics matter.      |
| Sex or gender        | Q18382802        | Not proposed      | Demographic sex categories may have narrower semantics.       |
| UN M49               | Q7865431         | P2082             | Classification item and code property have different roles.   |

Q1613416 explicitly links to P1082, and Q188419 to P2250, using
[P1687](https://www.wikidata.org/wiki/Property:P1687) (main Wikidata property).
The concepts are not identical to their observation predicates. Male (Q6581097)
and female (Q6581072) are candidate references; a source's total, unknown,
other or combined categories must not be inferred from those items.
Native calendar and numeric axes retain their existing UDC normalization
and do not require a Wikidata entity or codelist for each coordinate.

For UN World Population Prospects 2022, discovery should assist with
Space, Age, Sex, measure concepts and classification references while the
2022 source documentation controls population projection variants, dates,
definitions, scaling and aggregation. Do not substitute Wikidata observations
for official WPP estimates or projections, or mix editions. A population
stock at July 1, annual births and life expectancy are different analytical
contracts even if all use a year coordinate.

## Hierarchy and unit candidates

Administrative containment (P131) and statistical containment (P8138) are
different Wikidata relationships. Searches identified these properties but
did not establish a complete hierarchy or validate rollup behavior.
An instance-of or subclass-of chain describes ontology classes, not a
geographic partition. Do not traverse arbitrary graph edges to compute
statistical totals. An approved hierarchy needs a defined dimension, edition,
effective scope, evidence, cycle checks, and coverage/non-overlap checks
appropriate to the rollup. Where multiple parents are legitimate, do not
assume the hierarchy is safe for additive aggregation.

Likewise, an external unit identifier may help discover a QUDT or official
unit definition. It does not authorize conversions, rounding, scale changes
or a join between incompatible numeric coordinate representations.
No unit conversion or new numerical capability is proposed here.

## Evidence, reproducibility and trust

Direct truthy predicates (wdt:) are useful for discovery but omit statement
qualifiers and references, and expose best-rank values rather than all ranks.
Use full statements (p:, ps:, pq:, prov:wasDerivedFrom, statement rank)
or entity JSON when evaluating candidates. A full population statement may
carry a point-in-time qualifier (P585), references, and competing values.

Live inspection of Q30/P1082 returned two different normal-rank values for
1820. One cited a US census publication and the other had no reference in
the returned statement. This illustrates why rank and year alone cannot
determine a canonical observation. The live
exploration did not capture entity revision IDs; these are illustrative
findings, not approved reproducible metadata snapshots.

For future experiments retain the source and entity/property IRIs,
statement identity, full typed values and qualifiers (including time
precision), references, ranks, retrieval time, entity revision or an
immutable captured payload with a digest, and the official classification
or indicator edition. Record the transformation version and review decision.
Do not treat a query timestamp alone as a pinned revision. Refresh creates
a new candidate snapshot; it must not change existing approved mappings.
Preserve unresolved, rejected and conflict outcomes and their evidence.
Wikidata structured data is CC0; linked sources can have separate terms.

The initial broad multi-country query returned an availability error while
targeted queries succeeded. Host-side discovery must handle timeouts,
bounded retries, rate limits, pagination, incomplete results and cache
staleness. An outage must not look like an empty authoritative classification.
Treat external content as untrusted data. Avoid transmitting private dataset
contents to external services; use minimal public semantic search terms.

## Agent-assisted discovery

An agent inspecting an unfamiliar dataset can search items and properties,
inspect statements and hierarchy candidates, then issue bounded SPARQL
queries using discovered identifiers. It should compare the results with
official metadata and the local registry, report ambiguity, and present
proposed mappings for review. Approval creates revision-pinned catalog
entries through the host's existing governance mechanisms.

The MCP server is a discovery interface, not a necessary UDC dependency
or an authority. The same workflow can use Wikidata APIs or a local
snapshot. No autonomous approval or write access is implied.

## Proposed experiments (not authorized implementation)

| Scope  | Suggested home         | Deliverable and validation                                                                                                             |
| ------ | ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| WD-00  | UDC                    | This docs-only exploration.                                                                                                            |
| WD-01  | UDC or host            | Decide whether portable external references are needed upstream; test role, direction, serialization and identity invariance.          |
| WD-02A | Host / offline fixture | Small edition-pinned geographic concordance pilot; check official crosswalks, leading zeros, territories, conflicts and missing codes. |
| WD-02B | Host / offline fixture | Annotate a small set of official demographic indicators; check units, scope, timing and aggregation remain unchanged.                  |
| WD-03A | Host / offline fixture | Compare statistical and administrative hierarchy candidates; test cycles, multiple parents, coverage and unsafe rollups.               |
| WD-03B | Host / offline fixture | Test unit and classification reference mappings without adding implicit conversion.                                                    |
| WD-04  | VizHub                 | Agent discovery, evidence display, approval, immutable catalog snapshots and refresh.                                                  |

```mermaid
flowchart TD
    WD00["WD-00 · Architecture"]
    WD01["WD-01 · Reference contract"]
    WD02A["WD-02A · Geographic pilot"]
    WD02B["WD-02B · Measure pilot"]
    WD03A["WD-03A · Hierarchy pilot"]
    WD03B["WD-03B · Unit/classification pilot"]
    WD04["WD-04 · Host workflow"]
    WD00 --> WD01
    WD01 --> WD02A
    WD01 --> WD02B
    WD02A --> WD03A
    WD02B --> WD03B
    WD03A --> WD04
    WD03B --> WD04
```

Dependencies represent proposed design sequencing, not committed work.
Host-only pilots may proceed without introducing an upstream API. Prefer
small static fixtures and pure validation; verify deterministic offline
execution, no change to existing canonical identities or query results,
explicit rejection of ambiguity, and preservation of provenance. Revisit
repository ownership after the pilots. RDF exchange experiments in the
umbrella document remain independent; a host-provided IRI resolver can
eventually consume approved annotations without requiring Wikidata.

## References

- [Wikidata data model](https://www.wikidata.org/wiki/Wikidata:Data_model)
- [Wikibase RDF dump format](https://www.mediawiki.org/wiki/Wikibase/Indexing/RDF_Dump_Format)
- [Wikidata Query Service](https://query.wikidata.org/)
- [Wikidata data access](https://www.wikidata.org/wiki/Wikidata:Data_access)
- [Wikidata licensing](https://www.wikidata.org/wiki/Wikidata:Licensing)
- [UN M49](https://unstats.un.org/unsd/methodology/m49/)
- [UN World Population Prospects 2022](https://www.un.org/development/desa/pd/content/World-Population-Prospects-2022)
- [SKOS reference](https://www.w3.org/TR/skos-reference/)
- [QUDT](https://qudt.org/)
- [Semantic Web interoperability](semantic-web-interoperability.md)
