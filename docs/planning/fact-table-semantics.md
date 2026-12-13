# Fact table semantics

Implemented through the opt-in source fact-table API in this PR.

A fact table describes what each source row represents. Two penguins can share species, island, sex and year. Both measurements must survive even when every dimension value matches. A dimension describes a row without necessarily identifying it.

## Smallest compatible change

1. Start with the two fixtures below. Reuse [SemanticSchema and its field mappings](../../src/types.ts), existing codelists, units and constant temporal coordinates. Record what the existing schema already expresses before adding fields.
2. Add an opt-in fact table declaration with a short description of the row grain. Keep existing schemas and cube validation unchanged. Preserve each source row and its provenance without inventing an ID dimension or collapsing repeated coordinates.
3. Allow descriptive attributes such as name and rank to pass through without making them grouping keys or measures. Reuse existing source fields where possible.
4. Allow optional dataset coverage metadata for a year range and a geographic area. Coverage describes the collection as a whole. It must never supply missing row values or expand a row across years. A known observation date shared by all rows uses the existing [fixed calendar coordinate](../temporal-observation-semantics.md#fixed-calendar-coordinates-for-a-dataset-snapshot).

## Fixture A — Palmer Penguins

Use a small, source-attributed extract of [Palmer Penguins](https://allisonhorst.github.io/palmerpenguins/articles/intro.html) with at least two observations sharing the same dimension values and differing in a measurement.

| Concept             | Mapping                                                                       |
| ------------------- | ----------------------------------------------------------------------------- |
| Grain               | One penguin observation per row                                               |
| Dimensions          | Species, island, sex and observation year                                     |
| Measures            | Bill length, bill depth and flipper length in millimeters, body mass in grams |
| Temporal coverage   | 2007 through 2009 inclusive for the source dataset                            |
| Geographic coverage | Palmer Archipelago, Antarctica                                                |

Assert that both matching rows retain their original measurements and source row references. Verify the year remains specific to each row and the collection area coexists with island. Preserve missing measurements as missing.

## Fixture B — World's ten richest entries

Freeze the ten entries from the [2025 Wikipedia ranking](https://en.wikipedia.org/wiki/The_World%27s_Billionaires#2025). Use the [Forbes valuation date](https://www.forbes.com/sites/chasewithorn/2025/04/01/forbes-39th-annual-worlds-billionaires-list-more-than-3000-worth-16-trillion/). Preserve source labels, including family entries.

| Concept             | Mapping                                                             |
| ------------------- | ------------------------------------------------------------------- |
| Grain               | One ranked entry on the observation date                            |
| Dimension           | Citizenship mapped to Space through an existing country codelist    |
| Measure             | Estimated net worth in USD, applying the source billions scale once |
| Attributes          | Display name and ordinal rank                                       |
| Observation date    | March 7, 2025, constant at day granularity across all ten rows      |
| Geographic coverage | Worldwide                                                           |

Assert that all ten entries survive, including multiple entries with the same citizenship. Verify country codes resolve, ranks remain intact and rank one represents 342 billion USD. Supply the date once in the schema. Omit publication date and birthplace.

## Acceptance and boundaries

- Check in deterministic fixtures with source attribution. Tests run offline.
- Verify each fixture with coverage present and omitted. Reject reversed year ranges and invalid calendar dates.
- Confirm existing schemas still validate unchanged and existing cube duplicate-coordinate checks still pass. Fact rows must never enter a cube path implicitly.
- Defer aggregation, fact-to-cube conversion, cross-fact joins, query planner changes and VizHub integration.

## OLAP terminology and design rationale

[Kimball’s definition of grain](https://www.kimballgroup.com/2007/07/keep-to-the-grain-in-dimensional-modeling/) asks what one record represents. Answer that question before choosing keys or aggregation rules.

- **Atomic fact.** Each penguin observation is at the finest grain supplied by the source. Two rows with identical dimension values still contribute two observations to a future mean body mass calculation.
- **Snapshot fact.** Each ranked entry records estimated wealth on March 7, 2025. Rank can change and a label can include a family, so neither rank nor display name establishes persistent person identity across snapshots.
- **Conformed dimension.** Citizenship can support comparisons across datasets when the country members and definitions agree. A shared Space codelist alone does not make citizenship equivalent to residence or birthplace.
- **Semi-additive measure.** Net worth can be summed across non-overlapping holdings on the same date. Summing successive snapshots would count the same wealth repeatedly. A future query must specify how to select or summarize dates. See [Analysis Services on semi-additive measures](https://learn.microsoft.com/en-us/analysis-services/multidimensional-models/define-semiadditive-behavior).

## Semantic Web alignment

These mappings guide future interchange. They do not require a new runtime dependency, identifier migration or RDF support in the first implementation.

| UDC concept       | Potential representation                                                                                                                                                                                                                             |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Semantic identity | Mint stable URIs for dimensions, measures, members and identifiable entities. Keep an observation distinct from the entity observed. Link to Wikidata only after checking identity, especially for family entries.                                   |
| Codelist          | Use a [SKOS](https://www.w3.org/TR/skos-reference/) concept scheme for a controlled vocabulary and concepts for its entries. Preserve source codes as notations. Reserve exact matches for verified equivalence between concepts.                    |
| Dataset coverage  | Map the penguin collection interval to [DCAT 3](https://www.w3.org/TR/vocab-dcat-3/) temporal coverage (`dcterms:temporal`) and the archipelago to spatial coverage (`dcterms:spatial`). The wealth snapshot date remains an observation coordinate. |
| Cube observation  | [RDF Data Cube IC-12](https://www.w3.org/TR/vocab-data-cube/#ic-12) requires unique complete dimension coordinates within a dataset. Distinct row URIs alone cannot satisfy this constraint when coordinates repeat.                                 |

For example, preserve individual penguin rows in the fact table. A future export could group by species and year, compute mean body mass and publish one cube observation per observed pair. Validate the resulting cube before RDF serialization. SPARQL access could follow separately. Neither fixture requires a graph store or endpoint.

## Implementation contract

Existing dimension field mappings, measure scales, missing-value tokens, measure provenance and fixed temporal dimensions are reused unchanged. The only schema addition is optional `factTable: { grain, attributes?, coverage? }`. Attributes are source-column names and retain their original string values. Coverage is descriptive and optional (`years: { start, end }` inclusive and/or `geographicArea`).

Use `createFactTable(rows, schema, snapshot, options)` explicitly. It returns a `SourceFactTable` with stage `source-fact`, ordered `rows`, and the shared semantic definitions. Each row has a one-based source row number; its coordinate key is not unique. `createCube` rejects fact declarations even if all coordinates happen to be unique. Cube canonicalization does not accept this stage. Measure-column qualifiers are intentionally unsupported in fact mode because they could expand one source row into multiple coordinate tuples.

The wealth fixture retains Wikipedia's multiple nationality labels separately, but uses the single country assigned by Forbes for its ranking as the Space coordinate. This avoids duplicating wealth across citizenships. The penguin fixture retains the source's NA sex token as a coded unknown and maps NA measures to null. See the fixture README for sources and row selections.
