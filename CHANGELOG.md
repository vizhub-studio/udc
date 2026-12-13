# Change log

## Unreleased

### Catalog providers and configurable budgets

- `executeQuery` accepts a provider that describes a whole authorized catalog. Planning still selects the sources, the supplied plan must still match a fresh plan exactly, and only the planned sources are loaded. Previously the provider had to hold exactly the planned sources, so a host needed a new provider per query, and a catalog was capped at `UDC_LIMITS.cubes` (100) sources; it is now bounded by the planner's catalog budget (`coverageDatasets`, 1,000).
- Add `QueryInputs.limits` to override resource budgets for one query, merged over `UDC_LIMITS`. Budgets apply to each synchronous phase of the query, so concurrent queries with different budgets stay isolated.
- Add `withUdcLimits`, `getUdcLimits`, `resolveUdcLimits` and the `UdcLimits` type for synchronous work such as `createCube`, `canonicalizeCube` and `aggregateCube`. Overrides must be positive safe integers or `Infinity` with known names; positive infinity disables that resource ceiling without changing finite defaults. Asynchronous callbacks are rejected.
- Behaviour change: a provider with extra, unplanned sources no longer fails with `CONFLICT`. A provider whose extra sources change planning (for example, a competing source for the same measure) is still rejected before any load.
- Defaults are unchanged. No migration and no production dependencies.

### Source fact tables

- Add an opt-in source fact-table API. Declare `factTable: { grain, attributes?, coverage? }` on a `SemanticSchema` and build rows with `createFactTable(rows, schema, snapshot, options)`, which returns a `SourceFactTable` with stage `source-fact`.
- Preserve every physical source row, including repeated dimension coordinates, with one-based `sourceRow` identity and descriptive string `attributes`. Keep missing measures missing, and keep collection-level `coverage` descriptive rather than an observation coordinate.
- Reuse existing dimension mappings, measure scales, missing-value tokens, provenance and constant temporal dimensions. `createCube` rejects fact declarations, cube canonicalization does not accept the stage, and measure-column qualifiers are unsupported in fact mode. Aggregation, fact-to-cube conversion and cross-fact joins remain deferred. No production dependencies.

### Release tooling

- Modernize the npm trusted-publishing workflow and remove the automated npm publishing step from CI.

## 3.9.0 — 2026-12-09

### Explicit source measure missing-value tokens

- Add optional `missingValueTokens` to a physical `MeasureFieldMapping`. Exact, case-sensitive matches after trimming source text become a present null measure value with normal source provenance; empty cells keep their existing behavior and undeclared malformed values still fail.
- Tokens must be nonempty, trimmed, unique, nonnumeric strings (at most 32 tokens, each at most 128 characters). The policy is per field, including qualified fields, and the schema author must change the schema revision when it changes. Null is neither zero nor an absent coordinate, and existing aggregation rules apply.
- Additive: no migration required and no production dependencies.

### Fixed calendar coordinates and Unicode canonical members

- Add optional `constantTemporalDimensions` to `SemanticSchema` and `CodedCoverageSchema`. A revision-pinned year, quarter, month or day attaches to each real row without a physical date column, parser or codelist. Reject incompatible periods and duplicate axes; preserve value and coverage semantics and measurement timing.
- Accept international canonical member identifiers such as `足立区` in coordinate construction, concordance, queries, hierarchy traversal, and OLAP selection. `assertMemberId` permits Unicode letters, numbers and combining marks with the existing separators and 128 UTF-16 code-unit bound. Identities are exact, with no case folding or Unicode normalization; other semantic/resource IDs retain their existing ASCII contract.
- Add Tokyo ward snapshot regression coverage, including querying a Japanese canonical identifier, native temporal coverage, and parity with a physical date column. No production dependencies or mandatory schema migration.

### Research and formal foundations

- Add an academic LaTeX monograph on the Universal Data Cube, with a tracked compiled PDF and reproducible Docker build.
- Extend the planetary UDC research and roadmap with formal foundations and verifiable semantic execution, covariance fixtures, Wikidata interoperability and the wider semantic interoperability landscape. These are proposals, not descriptions of implemented capabilities.
- Add the historical research archive (original prototype, proposal and defense material), excluded from Prettier and not part of the published package.

## 3.7.0 — 2026-12-07

### Native numeric dimension coordinates

- Declare a physical numeric dimension independently of a measure, code list or calendar via `{ field, dimension, numeric: { unit } }`. Add `parseNumericCoordinate`, `numericMemberId`, `numericValueFromId`, `numericRef`, `compareNumericIds` and `guardNumericReduction`.
- Values are finite JavaScript numbers with safe-integer checks and underflow rejection. Equivalent spellings share a coordinate, canonical IDs use the exact case-sensitive unit, and source spelling and row provenance are retained.
- Add `numericRanges` query filters (inclusive by default) and numeric, rather than lexicographic, ordering for explicit dimensions and coverage members. Sources with different numeric units or representations cannot join; a numeric axis can only be removed after selecting a single coordinate, and direct reductions of multiple distinct numeric coordinates fail.
- Source pushdown is disabled for numeric sources in this release. Intervals, unit conversion, automatic binning, numeric constant qualifiers and quantitative rollups remain deferred.

### Constant measure qualifiers

- Add explicit source-coded `qualifiers` on `MeasureFieldMapping` so wide columns that publish the same reviewed measure (for example population by sex) normalize into ordinary source observations. No column-name inference or new canonical identity is introduced.
- Extend canonicalization and slicing conservatively; no migration required.

### Calendar instant observation times

- Add `{ kind: "calendarInstant", dimensionId, month, day }` to `ObservationTimeMapping`, deriving a stock instant from a native annual dimension member with midnight Gregorian UTC as the reference convention. For `year:2024`, `month:7` and `day:1` resolve to `2024-07-01T00:00:00.000Z` without a source date column.
- Reject impossible dates at schema validation; February 29 is allowed by the schema but fails on non-leap year rows. Nonannual dimensions are not supported by this mapping. The annual coordinate is unchanged and the timing remains immutable source lineage.

### Same-vocabulary code resolution

- Add opt-in `resolveConcordance(..., { unmapped: "identity" })` and `derivedCanonicalMember` for approved coded vocabularies: without a reviewed exact anchor the canonical ID is a bounded, deterministic `udc-code-v1:` SHA-256 digest of the qualified coded identity.
- Applicable verified exact mappings may replace the derived identity with an explicit anchor or a deterministic representative of the equivalence class. Non-exact and unverified edges never equate identities; ambiguous or conflicting evidence still fails. The default strict mode is unchanged and the host must authorize sources and approve vocabulary bindings.

### Semantic Web interoperability

- Document a conceptual crosswalk with RDF Data Cube, Cube Schema and OWL-Time. This is interoperability guidance, not an RDF implementation, and adds no production dependency.

## 3.6.0 — 2026-12-04

### Native temporal dimension mappings

- Extend `DimensionFieldMapping` with an additive `temporal` variant (`{ granularity, format, version?, locale? }`) alongside the existing `codelist` form. A mapping must name exactly one representation; existing categorical schemas and query specs remain valid.
- Parse a versioned POSIX-style directive subset (`%Y`, `%m`, `%b`, `%B`, `%d`, `%%` and the documented non-POSIX `%q`) into canonical ISO-style calendar-period member IDs for year, quarter, month and day granularities, restricted to Gregorian years 0001–9999. The host injects the parser; `d3-time-format` remains development-only.
- Different physical spellings of the same period join without reviewed code mappings, and annual and daily observations at January 1 never collide. Source provenance retains the raw value, format/granularity and mapping/schema revision; leap days and malformed, contradictory or ambiguous inputs fail deterministically.

### Temporal observation semantics and semi-additive measures

- Model measurement timing independently of calendar membership with `ObservationTime` (`instant` or `interval`), `ObservationTimeMapping` (`instant`, `interval` or `calendarPeriod`) and `TemporalObservationKind` (`stock`, `intervalTotal`, `intervalAverage`, `duration` or `ratio`). Optional timing is retained in `MeasureProvenance` as immutable source lineage.
- Add ordered axis-aware aggregation with `AxisAggregation` operators (`first`, `last`, `firstNonEmpty` and `lastNonEmpty` in addition to `sum`, `average`, `none`, `min` and `max`), explicit temporal rollups and query reduction order.
- Reject instants on interval totals and averages where unsupported; a duration stays a number with a unit rather than a timestamp. No production dependencies.

### Symbolic measure units

- Accept nonblank unit labels such as `%`, `°C`, `kg/m²`, and `$` throughout semantic schema validation, query planning, aggregation, integration and calculated measures. Units are limited to 128 UTF-16 code units, without surrounding whitespace or control characters, and preserved exactly.
- Keep identifier validation strict and unit compatibility comparisons unchanged. No migration, implicit conversion or new dependency is required.

### Documentation and dependencies

- Introduce the UDC ontology and architecture diagrams in the README.
- Upgrade development dependencies and apply Prettier and lint cleanups.

## 3.5.0 — 2026-11-30

### Source column headers as field names

- Mapped `field` values are physical column headers, not identifiers. Add `assertFieldName` and use it for dimension and measure fields in `validateSemanticSchema` and `createCodedCoverageSource`, so published headers such as `FIPS Code` or `Percent of adults, 2018-22` are accepted. Previously `assertId` rejected them with `INVALID`, so a dataset whose bindings were fully approved could still not be read.
- A header must be a non-blank string of at most 512 characters with no control characters, and not `__proto__`. Headers are still matched exactly against the input columns.
- Identifiers (datasets, dimensions, code lists, measures, revisions, snapshot fields) keep the strict `assertId` rules.
- Loosens validation and adds one export; no migration required and no production dependencies.

## 3.4.0 — 2026-11-28

### Dataset coverage queries

- Add a separate, versioned coverage API (`CoverageQuerySpec`, `validateCoverageQuery`, `planCoverageQuery`, `executeCoverageQuery`) that lists the coded members of one or more dimensions of a single, explicitly named dataset, without measures.
- Add `createCodedCoverageSource` and `describeCodedCoverageSource` for measure-less datasets. Every dimension must name a code list; repeated source rows are counted, not rejected.
- Add optional `resolveCoverageMembers` (coded to canonical members through a concordance, with diagnostics for unmapped or conflicting codes) and `associateGeographicMembers` (canonical members to geometry, reporting unmatched geometries).
- Handle empty coverage explicitly, enforce the coverage output budget, and carry coverage completeness into geographic associations.
- Make dataset coverage a goal of the query API, delivered as a separate API. `QuerySpec` is unchanged and still requires at least one measure. See `docs/coverage-queries.md`.
- Additive: no migration required and no production dependencies.
- Consolidate the README into an entry point and extract specialized guides into `docs/`.
- Remove the issue-first requirement from `CONTRIBUTING.md`.

## 3.3.0 — 2026-11-27

### Geographic datasets and semantic geometry mappings

- Add first-class geographic datasets: validate a `GeographicDatasetSchema` over already-parsed GeoJSON or TopoJSON, canonicalize geometry references with `canonicalizeGeographicDataset`, and associate statistical query results with geometry through `associateGeographicQuery` and `associateGeographicMembers`.
- Link statistical and geographic sources by canonical member identity through an existing approved concordance, reporting unmatched geometries. UDC never decodes geometry, performs spatial operations or adds dependencies.

## 3.2.0 — 2026-11-27

### Declarative hierarchy drill-down

- Add an optional `drilldown` object to query version 1 (`hierarchyKey`, `revision`, `parentMemberId`) that expands an observed hierarchy parent into immediate-child totals.
- Validate the parent as a non-leaf against the pinned hierarchy revision at plan time without acquiring rows. One drill-down is supported per query, on a retained axis with no explicit dimension filter or roll-up.
- Execute filters, integration and query-local aggregation overrides at original grain, then `drilldownCube`, before roll-ups on other axes, remaining dimensional reduction and calculated measures. Result provenance retains original source contributors and hierarchy evidence.
- Fail closed on unknown members, ancestor or parent totals and mixed ancestor/descendant grain; missing children are never synthesized and an empty selected subtree returns no observations.
- Providers may push exact dimension filters and measure projection but must not aggregate away detail before drill-down; the executor revalidates the serialized plan against the supplied catalog and hierarchy revision.
- No production dependencies.

## 3.1.0 — 2026-11-26

Version recorded in the package manifest and lockfile. Registry publication is
not tracked by this changelog.

### Six-dataset development acceptance

- Exercise five country-grain sources and a separate fictional US state-grain dataset, including real historical population, GDP and rounded CO2 observations.
- Check independent numerical references, transitive provenance, hierarchy drill-down and reconciliation, extrema overrides, missingness and filter/project provider parity.
- Document fixture attribution and limitations; the fixtures are development evidence, not live registry data. No production dependencies.

### Explicit aggregation overrides and extrema

- Add query-local base-measure aggregation overrides and min/max default policies.
- Merge extrema across rollups with null handling and provenance; preserve existing accumulator shapes.
- Negotiate extrema pushdown explicitly; keep overrides local while retaining safe filter/project pushdown.
- Extend validation, docs and regression tests without production dependencies.

### Composable calculated measures

- Resolve multiple structured calculated measures, including hidden intermediates, forward references and acyclic dependencies.
- Evaluate in deterministic dependency order after aggregation, with transitive source-row provenance and explicit sparse/null semantics.
- Preserve single-calculation APIs and metadata; expose ordered definitions for multi-calculation results.
- Bound total expression complexity, intermediate columns, evaluation work and contributor expansion; add graph, randomized reference, OLAP and provider parity regression tests. No production dependencies.

### N-way semantic integration

- Resolve multiple revision-pinned sources and integrate at identical canonical grain with inner, full and anchored directional joins.
- Add `integrateManyCubes` and per-source sparse presence while preserving binary results and provenance.
- Bound cumulative input rows and measure values, selected measures and output observations; retain source-local pushdown and prevent premature aggregation.
- Add seeded reference-join, five-source OLAP, provider-parity, revision and resource-bound regression tests. No production dependencies.

## 3.0.0 — asynchronous data providers

The following sections record capabilities present in the 3.0.0 source baseline;
they do not assert the first npm version in which each capability appeared.

- Breaking: `executeQuery` returns `Promise<QueryResult>` and accepts `{ provider, hierarchies? }` instead of `{ cubes, hierarchies? }`.
- Add `DataProvider`, `QuerySourceRequest`, and `createInMemoryProvider`. Metadata-only planning and pure OLAP operations remain synchronous; there is no legacy synchronous executor.
- Verify the exact plan before acquisition and recheck the returned source metadata before applying existing operators. Preserve revision pins, row limits and lineage.
- Add optional source capability negotiation, dimension filter and measure projection pushdown, and guarded single-source aggregation with validated metadata and lineage. No SQL, driver or authentication implementation.

### Declarative JSON queries

- Add a versioned semantic QuerySpec, bounded JSON validation, deterministic source planning, and execution through existing OLAP operators.
- Preserve lineage, revision pins and explicit sparse join semantics; reject ambiguous providers and incompatible grains.
- Add golden workflows, regression tests, and a query language reference. No application integration.

### Advanced OLAP queries

- Add provenance-preserving drill-down from explicitly supplied finer-grained data and deterministic hierarchy children/descendants navigation.
- Add bounded measure predicates with three-valued numeric logic and separate null and absence checks.
- Add partitioned ranking metadata (ordinal, competition, dense) and top/bottom-N with deterministic cutoff ties.
- Allow dice, filtering and ranking on calculated results while retaining the aggregation barrier.
- Include extensive regression, seeded permutation, resource-limit and end-to-end GDP-per-capita tests.
- No production dependencies or application integration.

### Coordinate projection and dataset coverage

- Add `projectDatasetCoverage` to deduplicate the projection of a single canonical dataset's observed coordinates, independently of measures or aggregation policies.
- Support measure-less `CanonicalCoordinateDataset` sources and retain dataset snapshots and semantic revision pins.
- Add `countDatasetCoverage` for deterministic distinct-dataset counts and contributing dataset IDs across different input grains sharing the selected output axes.
- Reject incompatible, uncanonicalized, duplicate, over-budget or revision-conflicting inputs without silently truncating or inventing coordinate coverage.
- No changes to existing joins or HTTP/MCP query endpoints.

### Explicit sparse outer joins

- Add left, right, and full joins to `integrateCubes`, retaining the default dense inner-join return contract.
- Introduce distinct `SparseIntegratedCube` and `SparseIntegratedObservation` results with left/right coordinate-presence flags and absent measure keys, preserving observed nulls and source-row provenance.
- Allow `sliceCube` to retain sparse join semantics; no outer-join aggregation, cross-grain joining, or coverage query is introduced.

### Breaking removal of CSV/TSV parser

- Remove `parseTabular`, `TabularRows`, and the parser-only `UDC_LIMITS.fileBytes` from the public API. Callers now pass pre-parsed records to `createCube`.
- Move `d3-dsv` to development-only use in tests and the example; UDC has zero production dependencies.
- **Migration note:** Removing public exports is a breaking change; callers must provide pre-parsed records.

## 1.2.0 — historical source milestone (breaking aggregation metadata)

- Declare `aggregation` mandatory on every measure; existing `1.0.0` consumers need explicit migrations.
- Add explicit, provenance-preserving `aggregateCube` with composable averages and derived counts.
- Add `AggregatedCube` as a distinct result stage with original per-value lineage and sufficient statistics.
- Require a measure aggregation policy: `sum`, `count`, `average`, or `none`; reject undeclared or unsupported operators without silently aggregating.
- Keep canonical measure `unit` mandatory; changing schemas is required for consumers.
- Build `dist/` during `prepublishOnly` so the published tarball always matches the verified source.
- Update package release metadata and add a reproducible manual/tag release workflow.

## 1.1.0 — Published

- Published package metadata update. The published artifact did not include the aggregation-aware API; later source baselines include these features.

## 1.0.0 — Published

- First standalone npm release of the modern TypeScript ESM core.

## 0.1.0 — Unreleased

- Modern TypeScript ESM reimplementation of Universal Data Cube extracted from VizHub AI Studio.
- Typed SourceCube/CanonicalCube, versioned concordance, deterministic cell keys, strict inner join, slicing, and measure provenance.
- Record-aware CSV and TSV parsing using d3-dsv with bounded inputs.
- Ported golden UN population and World Bank GDP tests and integration edge suites.
- Provider-neutral dataset snapshot support and standalone package tooling.
- This is **not** backward source-compatible with the 2014 AMD implementation.
