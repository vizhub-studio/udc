# Native temporal dimension mappings

Status: proposed implementation scope. This document does not itself change runtime behavior.

## Motivation

The UN World Population Prospects 2022 snapshot and the global mental-health dataset both contain a Year column. A year is a temporal period, not an enumerated external vocabulary. The existing schema requires a revision-pinned codelist for every dimension, and canonicalization currently resolves every source member through a concordance. Do not work around this by supplying a fictitious reference for the Year code list.

## Public contract

Extend the existing DimensionFieldMapping as an additive union: retain the current {field, dimension, codelist} form unchanged, and introduce {field, dimension, temporal: {granularity, format, ...}}. Reject mappings containing both representations or neither. Existing categorical schemas and query specs remain valid. Proposed temporal metadata:

```ts
{
  field: "Year",
  dimension: { id: "time", name: "Time" },
  temporal: { granularity: "year", format: "%Y" }
}
```

The format is a versioned UDC-defined subset of POSIX-style strptime directives, not an arbitrary implementation-specific pattern. Define initial grammar version 1 (an omitted version means 1). Supported directives initially: %Y (four-digit year), %m (numeric month), %b and %B (abbreviated and full month names), %d (day), %% (literal percent), and the documented non-POSIX %q extension (quarter). Literal text and separators are supported. Validate that directives specify precisely the chosen granularity; reject missing, contradictory, unsupported or ambiguous directives, including two-digit years and locale-dependent compound formats. Document case and padding rules, default locale (English), and optional explicit locale configuration. Restrict supported Gregorian years to a documented range, initially 0001–9999.

| Granularity | Source     | Format   | Canonical member ID |
| ----------- | ---------- | -------- | ------------------- |
| year        | 2024       | %Y       | year:2024           |
| year        | Year 2024  | Year %Y  | year:2024           |
| quarter     | Q1 2024    | Q%q %Y   | quarter:2024-Q1     |
| month       | Jan 2024   | %b %Y    | month:2024-01       |
| month       | 2024-01    | %Y-%m    | month:2024-01       |
| day         | 15/01/2024 | %d/%m/%Y | day:2024-01-15      |

Canonical identities include the existing dimension ID plus granularity and period. Different physical representations of the same period join without reviewed code mappings. Annual and daily observations at January 1 never collide. Canonical IDs are ISO-style calendar-period strings, not timestamps.

## Parsing adapter and packaging

Keep UDC free of production dependencies. Expose an explicit, synchronous, host-supplied parser adapter; pass it to cube/coverage creation through an optional options parameter. Prefer an adapter returning parsed calendar fields (or a UTC Date with documented round-trip validation) and enough information to distinguish malformed or overflowing source dates. UDC owns grammar validation, calendar validity, canonical period construction and error semantics. The adapter must not choose member IDs or silently normalize invalid values. Require a parser for temporal schemas; never fall back to Date.parse or host-local timezone. Define deterministic UTC Gregorian behavior, immutable locale selection and bounded input/format lengths.

Add d3-time-format and @types/d3-time-format as devDependencies with a consistent lockfile. Use actual utcParse/utcFormat in reference examples and tests (including overflow detection; D3 parsing alone can normalize invalid dates). Do not import D3 from runtime code. Test built package and package metadata to preserve zero runtime dependencies.

## Engine work

- src/types.ts: model temporal mappings and source temporal references explicitly; preserve existing categorical member identity and exports. Include the raw value, format/granularity and mapping/schema revision in source provenance. Do not pretend temporal members have a codelist.
- src/semantic-schema.ts: validate the mapping union, grammar, locale and granularity; retain existing field/dimension uniqueness and resource bounds.
- src/create-cube.ts and src/coordinate.ts: parse once per source value, construct typed temporal references, preserve source coordinates and duplicate detection; keep the source/canonical stage distinction.
- src/canonicalize-cube.ts: canonicalize temporal references deterministically without concordance; categorical references still require reviewed concordance. Permit a temporal-only cube without fabricated concordance evidence, while preserving compatibility for existing callers. Reject duplicate canonical coordinates even if distinct raw strings normalize to the same period.
- src/integrate-cubes.ts, query-types.ts, plan-query.ts, execute-query.ts and provider validation: carry explicit temporal grain through source descriptions and provenance. Reject incompatible grains before join, including sparse joins; no implicit resampling. Compare temporal values chronologically. Add bounded inclusive/exclusive range filters with a documented JSON-only contract and retain member-ID selection. Maintain stable ordering and verify pushdown equivalence or use full-load fallback.
- src/coverage-query.ts and geographic/coverage consumers: enable native temporal coverage without code lists, preserve row counts and blank diagnostics, reject invalid nonblank values consistently, and retain legacy categorical coverage contracts. Geographic binding remains categorical where required.
- Rollups: no implicit conversion between year, quarter, month, and day; reject incompatible grain unless a future explicit temporal rollup contract is selected. Do not silently sum stock measures (population) across time. Existing explicit aggregation behavior remains compatible; document the distinction between spatial and temporal aggregation.
- Update src/index.ts exports, docs/api.md, docs/concepts.md, docs/quickstart.md, docs/query-language.md, docs/coverage-queries.md, docs/limitations.md, CHANGELOG.md and package export checks. Document new behavior with working examples and migration notes.

## Acceptance tests

Use real D3 adapters in fixtures; no production dependency and no fake parser as the primary acceptance evidence.

- Annual, quarter, monthly and daily pattern equivalence, literal text, English month names and explicit locale.
- Leap days, invalid dates/overflow, out-of-range months and quarters, wrong granularity, unsupported directives, blank and malformed inputs; deterministic errors and bounds.
- UTC and multiple process TZ settings produce identical identities.
- Year vs quarter vs month vs day never collide; incompatible grain joins rejected even when period starts coincide.
- Same-grain cross-source join with different physical formats and no temporal concordance; mixed categorical/temporal cube retains categorical concordance and provenance.
- Canonical coordinate collisions are rejected, not silently aggregated.
- Chronological sorting and range filtering, inclusive/exclusive bounds, query validation and provider grain/revision checks.
- Temporal-only and mixed-dimension coverage, counts, blank diagnostics, no source URL requirement.
- Snapshot, raw temporal input, schema/mapping revision and lineage survive normalization and query execution.
- Existing categorical API, joins, coverage, hierarchy and geography suites pass unchanged.
- Synthetic population-by-country-and-year fixture (ISO alpha-3 categorical dimension, %Y temporal dimension, source thousands scaled by 1000, sum across countries within one year). Include non-country aggregate rows as a host-filtering concern and assert no double counting. Include a second source with a differently formatted year. No live production data in unit tests.
- npm run check and package smoke test; verify no production dependencies and no D3 runtime import.

## Follow-up in VizHub (not part of this PR)

Persist and edit temporal mappings in the dataset admin UI and its MCP APIs; include temporal metadata in profile/schema evidence revisions; adapt the host's cube/coverage assembly, readiness and authorization contracts; provide the D3 parser adapter; migrate existing Year mappings for UN population and mental-health datasets without a fabricated code-list reference. Handle aggregate rows and population stock semantics explicitly. Validate live queries only after the published UDC package is adopted.

## Non-goals

Fiscal calendars, week and sub-day granularities, named time zones, natural-language parsing, heuristic format inference, implicit rollups/resampling, adding arbitrary runtime dependencies, and changes to production registry records in UDC.

## References

- https://pubs.opengroup.org/onlinepubs/9799919799/functions/strptime.html
- https://d3js.org/d3-time-format
- https://www.w3.org/TR/tabular-data-model/

The symbolic measure-unit validation PR (#37) is separate; do not duplicate its changes. Target main independently.
