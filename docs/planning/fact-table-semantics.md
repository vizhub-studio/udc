# Fact table semantics

Proposed for one future implementation PR. This document makes no runtime changes.

A fact table describes what each source row represents. Two penguins can share species, island, sex and year. Both measurements must survive even when every dimension value matches. A dimension describes a row without necessarily identifying it.

## Smallest compatible change

1. Start with the two fixtures below. Reuse [SemanticSchema and its field mappings](../../src/types.ts), existing codelists, units and constant temporal coordinates. Record what the existing schema already expresses before adding fields.
2. Add an opt-in fact table declaration with a short description of the row grain. Keep existing schemas and cube validation unchanged. Preserve each source row and its provenance without inventing an ID dimension or collapsing repeated coordinates.
3. Allow descriptive attributes such as name and rank to pass through without making them grouping keys or measures. Reuse existing source fields where possible.
4. Allow optional dataset coverage metadata for a year range and a geographic area. Coverage describes the collection as a whole. It must never supply missing row values or expand a row across years. A known observation date shared by all rows uses the existing [fixed calendar coordinate](../temporal-observation-semantics.md#fixed-calendar-coordinates-for-a-dataset-snapshot).

## Fixture A — Palmer Penguins

Use a small, source-attributed extract of [Palmer Penguins](https://allisonhorst.github.io/palmerpenguins/articles/intro.html) with at least two observations sharing the same dimension values and differing in a measurement.

| Concept | Mapping |
| --- | --- |
| Grain | One penguin observation per row |
| Dimensions | Species, island, sex and observation year |
| Measures | Bill length, bill depth and flipper length in millimeters, body mass in grams |
| Temporal coverage | 2007 through 2009 inclusive for the source dataset |
| Geographic coverage | Palmer Archipelago, Antarctica |

Assert that both matching rows retain their original measurements and source row references. Verify the year remains specific to each row and the collection area coexists with island. Preserve missing measurements as missing.

## Fixture B — World's ten richest entries

Freeze the ten entries from the [2025 Wikipedia ranking](https://en.wikipedia.org/wiki/The_World%27s_Billionaires#2025). Use the [Forbes valuation date](https://www.forbes.com/sites/chasewithorn/2025/04/01/forbes-39th-annual-worlds-billionaires-list-more-than-3000-worth-16-trillion/). Preserve source labels, including family entries.

| Concept | Mapping |
| --- | --- |
| Grain | One ranked entry on the observation date |
| Dimension | Citizenship mapped to Space through an existing country codelist |
| Measure | Estimated net worth in USD, applying the source billions scale once |
| Attributes | Display name and ordinal rank |
| Observation date | March 7, 2025, constant at day granularity across all ten rows |
| Geographic coverage | Worldwide |

Assert that all ten entries survive, including multiple entries with the same citizenship. Verify country codes resolve, ranks remain intact and rank one represents 342 billion USD. Supply the date once in the schema. Omit publication date and birthplace.

## Acceptance and boundaries

- Check in deterministic fixtures with source attribution. Tests run offline.
- Verify each fixture with coverage present and omitted. Reject reversed year ranges and invalid calendar dates.
- Confirm existing schemas still validate unchanged and existing cube duplicate-coordinate checks still pass. Fact rows must never enter a cube path implicitly.
- Defer aggregation, fact-to-cube conversion, cross-fact joins, query planner changes and VizHub integration.
