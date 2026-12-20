# Declarative JSON queries (v1)

The query API composes the existing UDC operators without introducing a SQL
parser, evaluation of expression strings, a network loader, or a database.
The syntax is inspired by Cube's semantic JSON API and Druid's structured
arithmetic. The host supplies an authorized semantic catalog and an asynchronous
provider for immutable canonical source cubes.

```ts
import {
  describeQuerySource,
  validateQuery,
  planQuery,
  executeQuery,
  createInMemoryProvider,
} from "@vizhub/udc";

// gdp and population are revision-pinned CanonicalCubes from the host.
const query = {
  version: 1,
  dimensions: ["space", "time"],
  measures: ["gdp-per-capita"],
  filters: [{ dimensionId: "time", memberIds: ["2020", "2021"] }],
  calculatedMeasures: [
    {
      id: "gdp-per-capita",
      name: "GDP per capita",
      unit: "USD/person",
      expression: {
        kind: "binary",
        operator: "/",
        left: { kind: "measure", measureId: "gdp" },
        right: { kind: "measure", measureId: "population" },
      },
    },
  ],
  topN: { measureId: "gdp-per-capita", n: 10, partitionBy: ["time"] },
} as const;
validateQuery(query);
const plan = planQuery(query, {
  sources: [describeQuerySource(gdp), describeQuerySource(population)],
});
const result = await executeQuery(plan, {
  provider: createInMemoryProvider([gdp, population]),
});
```

The same query object can be supplied as JSON after runtime validation.
The plan contains source snapshot identities, semantic revision pins, selected
measure IDs and ordered operator steps; no rows, executable functions or loaders.
A catalog can be built from metadata without fetching rows. The convenience
function `describeQuerySource` derives that metadata from an existing canonical
cube. Each source must have one dataset snapshot with an immutable revision.

## Data providers (UDC 3.0)

`executeQuery` now always returns a promise. Replace
`executeQuery(plan, { cubes })` with
`await executeQuery(plan, { provider: createInMemoryProvider(cubes) })`.
For remote acquisition, implement `DataProvider` instead:

```ts
import type { DataProvider, QueryPlan } from "@vizhub/udc";

function providerFor(
  plan: QueryPlan,
  load: DataProvider["loadSource"],
): DataProvider {
  return {
    sources: plan.sources.map((entry) => entry.source),
    loadSource: load,
  };
}
```

The host must authorize every source it exposes. `sources` may be just the
plan's selected metadata or a whole authorized catalog: the plan must match a
fresh plan over `sources`, and only the selected sources are loaded. The
fallback loader must return complete canonical snapshots.
Each request includes revision-pinned source metadata, measure dependencies
(including hidden operands), and canonical dimension filters.

### Optional source pushdown

A provider may expose `pushdown: { capabilities(source), load(request) }`.
UDC negotiates exact source-local dimension filtering and measure projection,
and may request aggregation only for one source, no hierarchy rollups or
drill-down, no residual dimension filter, no aggregation overrides, and
supported measure operators (sum/count/average, plus explicitly negotiated min/max). Original
grain is retained for federation. All other operators stay in UDC.

The load request includes a backend-neutral `pushdown` plan: exact filters
(OR within an axis, AND across axes), measure IDs, and optional
`aggregateDimensions` (including [] for scalar). Return a discriminated
`subset` with a canonical cube, `aggregate` with an aggregated cube, or
`unsupported` to use the full loader. A subset retains the source dimensions,
snapshot, schema and concordance revisions, selected measure definitions and
original source-row provenance. It must contain every matching observation,
not a page or sample. Aggregation must exactly reproduce aggregateCube,
including null handling, count-derived measure IDs, sufficient statistics,
canonical contributor order and all contributing rows, including nulls.
An empty input returns no groups, even for scalar queries. Floating-point
reduction order must be equivalent; providers that cannot guarantee this
must decline aggregation. UDC verifies result metadata, coordinate grain,
filter membership for subsets, aggregate state and contributor structure;
it cannot prove remote completeness or verify values against unseen rows.

The provider owns revision consistency, canonical mappings, authorization and
resource bounds on remote work. Returned rows and aggregate lineage remain
bounded. Failures reject the query; only explicit unsupported permits fallback.
No SQL compilation, database drivers, connections or credentials live in UDC.
The provider and hierarchy inputs must remain immutable during execution.

## Query properties

| Field                | Meaning                                                                                                  |
| -------------------- | -------------------------------------------------------------------------------------------------------- |
| version              | Required literal 1                                                                                       |
| dimensions           | Retained axes, in output order; [] requests scalar grain                                                 |
| measures             | Nonempty requested output measures, in output order                                                      |
| filters              | Existing DiceSelection objects: OR within axis, AND across axes, before integration                      |
| rollups              | Explicit hierarchyKey, revision and targetMembers; one hierarchy per retained axis                       |
| drilldown            | Explicit hierarchyKey, revision and parentMemberId; one retained hierarchy axis                          |
| calculatedMeasures   | Multiple CalculatedMeasureDefinitions with acyclic dependencies, evaluated after rollups and aggregation |
| aggregationOverrides | Explicit base-measure aggregation operators for reductions                                               |
| measureFilter        | Existing structured MeasurePredicate evaluated at final grain                                            |
| join                 | inner (default), full, left or right                                                                     |
| joinAnchor           | Required for left/right; semantic required measure ID identifying the preserved source                   |
| topN                 | Existing TopNOptions, partitioned on retained axes                                                       |
| orderBy              | Ordered dimension or measure keys from the requested output                                              |
| limit                | Global nonnegative integer cap on returned observations (at most 10,000)                                 |

All identifiers are canonical semantic IDs. Member selections (including hierarchy parent and roll-up target members) accept Unicode canonical member IDs such as `足立区`; other IDs retain their existing ASCII rules. Matching is exact, without implicit Unicode normalization. Fixed native calendar members use the same filters and temporal ranges as column-derived members. Dimension ranges are not inferred
from IDs; enumerate canonical members explicitly. Numeric comparisons, ranges,
Boolean predicates and arithmetic use the existing structured operator types
(see [OLAP contracts](olap.md)). A count roll-up is requested as
`measure-id:count`, exactly as the existing reducer names its output.

## Ordering and limits

```json
{
  "version": 1,
  "dimensions": ["country", "year"],
  "measures": ["population", "gdp-usd"],
  "orderBy": [
    { "kind": "dimension", "dimensionId": "year", "direction": "asc" },
    { "kind": "measure", "measureId": "gdp-usd", "direction": "desc" }
  ],
  "limit": 100
}
```

Earlier keys take precedence. Dimensions compare canonical IDs lexically,
not display labels or inferred numeric or chronological values. Measures
compare numeric values; explicit nulls sort after numbers, and absent values
sort after nulls, in either direction. Equal keys fall back to ascending
canonical cell keys. Ordering keys must be unique selected output fields
(including a calculated measure or explicit derived count identity).
An omitted or empty ordering preserves the original default ordering,
including the existing top-N ordering. Explicit ordering is applied after
top-N and does not change which observations top-N selects.

The optional limit applies globally after ordering. Zero returns no observations
but preserves result metadata. A limit greater than the result size returns
all observations; values above the existing output bound are rejected.
Limits do not relax source or intermediate computational resource budgets.
They are not pagination or a replacement for partitioned top-N.

## Planning and execution

1. Validate bounded, versioned JSON syntax and gather all measure dependencies,
   including operands and measures referenced only by filtering or ranking.
2. Resolve each source measure to exactly one eligible catalog entry containing
   all requested and filtered axes. Reject competing providers; do not prefer
   a physical dataset or silently guess. Require identical canonical grain
   across selected sources. No cross-grain joins or implicit source union.
3. Project away unused input measures, filter dimensions, integrate sources,
   apply aggregation overrides, perform any hierarchy drill-down, apply
   hierarchical rollups in query order, and aggregate away extra axes.
   Only shared coordinates contribute to inner joins; this is not a guarantee
   of complete coverage. Explicit left/right/full joins retain sparse absence
   and cannot drill down, roll up or aggregate. N-way inner joins intersect all selected
   coordinates, full joins union them, and directional joins retain exactly
   the anchor source's coordinates.
4. Calculate derived measures in dependency order at final grain, apply the measure predicate,
   select top/bottom N, apply explicit ordering, apply the global limit, and
   project the requested output. Missing and null values retain existing operator
   semantics. Ranking ties use canonical keys.
5. Return a terminal QueryResult with requested dimensions and measures, cell
   keys, values, provenance, snapshots, hierarchy evidence and sparse flags.
   Hidden operands are excluded from output columns but remain in calculation
   lineage. Results are not implicitly reusable as canonical cubes.

The executor rebuilds the plan against the actual supplied metadata before
execution and rejects stale/tampered plans and missing sources. Extra provider
sources that the plan does not select are never loaded; extra sources that
change planning, such as a competing source for a measure, are rejected. Revision
pins are identities, not cryptographic content verification: the host must
guarantee immutability, authorization, compatible units, and approved
concordances/hierarchies. Hierarchy revisions must identify immutable definitions.
There is no implicit unit conversion or dimensional analysis.

## N-way sparse presence

Binary results retain the existing `presence.left` and `presence.right`.
For three or more selected sources, each sparse observation also includes
`presence.sources`, an ordered array of dataset IDs and Boolean presence.
Dataset revisions remain pinned in the result snapshots. The existing flags
summarize groups: left joins and full joins use first versus remaining sources;
right joins use preceding sources versus the last (anchor) source. A group
is present if any source in it is present. Use the per-source array for
unambiguous N-way presence. Source order is deterministic by dataset ID,
with the directional anchor moved to the preserved end.

## Initial limits and deliberate non-goals

The default UDC limits apply, and a host can override them for one query with
`QueryInputs.limits` (see [limits](limitations.md)): at most 100 selected measures/sources, 10,000
rows per source, 100,000 acquired input rows and 1,000,000 acquired measure
values across sources, 10,000 output observations, and bounded expression and
predicate trees. Provider-side work is still bounded by the host. Calculated measures
support forward references and acyclic chains; no arbitrary code. At most 100 definitions,
100 expression nodes per definition, 1,000 cumulative nodes, 10 million row-expression
node operations, and one million retained calculation contributor entries are allowed.
Base and calculated intermediate measures share the 100-column budget. Unused definitions,
duplicate identities, cycles and unresolved operands fail closed. No implicit aggregation of
sparse results, cross-grain joins, inferred source preferences,
independent rank metadata, sorting by hidden fields, physical loading, authentication, HTTP/MCP endpoints, or application UI.
Dataset coverage (which members appear in a dataset, with no measures) is a goal
delivered as a separate API, not as a measure-less query here; see
[coverage queries](coverage-queries.md). This query language still requires at
least one measure.
Existing lower-level operators remain public for these workflows. No new
production dependencies.

### Composable calculated measures

A measure expression can reference any declared calculated measure by ID, irrespective of declaration order. Requested output measures, measure predicates and ranking determine the roots; all intermediate dependencies must be reachable. The planner resolves only base operands against the source catalog. Calculations run once per row in deterministic topological order after rollups and aggregation and before measure predicates, ranking and projection. Missing operands remain absent and explicit nulls propagate. Each direct input retains transitive original source-row contributors, deduplicated across shared dependency paths within that input. Single-calculation results retain `definition`; multi-calculation results expose `definitions` in evaluation order. Query syntax remains version 1.

### Explicit aggregation overrides

```json
{
  "version": 1,
  "dimensions": ["country"],
  "measures": ["population"],
  "aggregationOverrides": [{ "measureId": "population", "operator": "max" }]
}
```

Overrides apply to selected base measures (including hidden operands) before any hierarchy rollup or dimensional reduction. Operators are sum, count, average, none, min and max; omitted overrides retain source defaults. Explicit overrides may supersede none; application-level semantic governance remains the host's responsibility. Overrides require a reduction, are unique per base measure, and cannot target calculated or unused measures. Count retains the existing derived `measureId:count` output identity. All reduction stages use the same effective operator, with counts subsequently summed. Source definitions and lineage are not mutated. Min/max ignore nulls and retain mergeable extrema plus non-null counts. Sparse outer-join aggregation remains unsupported.

Providers with legacy aggregate capability can execute sum/count/average only. Providers may explicitly opt into min/max via `aggregateOperators`; pushed extrema must return `state: { sum: 0, count, extremum }`, where extremum is null exactly when count is zero. Query overrides conservatively disable aggregation pushdown, but filter/project pushdown remains available. This avoids changing the existing provider request contract. Distinct count, weighted average, per-axis policies, and multiple operators per measure are deferred.

## Declarative drill-down

To expand a hierarchy parent into observed immediate-child totals, use the
optional `drilldown` object in query version 1:

```json
{
  "version": 1,
  "dimensions": ["geo", "year"],
  "measures": ["population", "gdp"],
  "drilldown": {
    "hierarchyKey": "development-geography",
    "revision": "v1",
    "parentMemberId": "usa"
  }
}
```

The example uses the fictional state-grain development fixture, not national
totals or official state statistics. The host supplies the authorized fine-grain
source catalog and the same immutable hierarchy revision at planning and
execution. Planning validates the hierarchy and non-leaf parent without
acquiring rows; source selection is still by semantic measure and dimension
IDs, not automatic hierarchy-level inference.

One drill-down is supported per query. Its axis must be retained and cannot
also have an explicit dimension filter or roll-up. Filters on other axes
remain valid. Execution filters and integrates at original grain, applies
query-local aggregation overrides, then uses `drilldownCube` before roll-ups
on other axes, any remaining dimensional reduction, and calculated measures.
Count uses the existing derived measure identity.

Only dense inputs are supported. Unknown members, parent or ancestor totals,
and mixed ancestor/descendant grain in the selected subtree fail closed.
Missing children are not synthesized; an empty selected subtree returns no
observations. Original source contributors and hierarchy evidence remain in
the result. Cross-grain joins and implicit source selection remain unsupported.

Providers may push exact dimension filters and measure projection but must
not aggregate away detail before drill-down. The executor revalidates the
serialized plan against the supplied catalog and hierarchy revision.

## Future planner research

The [proposed semantic query planner](planning/semantic-query-planner.md) explores evidence-bearing guarantees and safe cross-grain alignment. Its v2 sketch is not supported syntax; all current v1 validation and refusals remain in force.

## Opt-in comparability checks

Ordinary queries do not assert that two datasets are statistically comparable.
Add `comparability` to request specific checks, for example:

```json
{
  "version": 1,
  "dimensions": ["space"],
  "measures": ["education", "unemployment"],
  "comparability": {
    "mode": "report",
    "criteria": ["geographic-grain", "canonical-members", "observation-period"],
    "geographyDimensionId": "space"
  }
}
```

Report mode adds ordered `comparability` evidence to a successful result without
changing its rows. Require mode throws `QueryComparabilityError` (an
`INCOMPATIBLE` UDC error with the same typed evidence) for any requested
`MISMATCH` or `UNKNOWN`. Planning validates the option; checks that need
source values run during execution. Omitting the option preserves normal results,
errors, and pushdown. Opt-in uses full revision-checked source loads so an
optimized subset cannot hide evidence.

| Criterion            | Equality tested                                                                                                                                                                                            |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `geographic-grain`   | Explicit, reviewed `Dimension.geographicGrain` identities on the named axis (for example `us-county`).                                                                                                     |
| `canonical-members`  | Exact canonical member sets on that axis, not labels, code-list names, or joined output.                                                                                                                   |
| `observation-period` | Identical sets of explicit half-open intervals or instants from measure provenance. With a geography axis, compare member/time pairs. No date inference from labels, dataset names, or a shared time axis. |
| `measure-unit`       | Exact canonical units.                                                                                                                                                                                     |
| `measure-concept`    | Explicit, reviewed `MeasureDefinition.comparisonConcept` identities. Shared units alone do not establish semantic equivalence.                                                                             |

The two geography criteria require `geographyDimensionId`. Checks compare
selected source inputs and base-measure dependencies after dimension filters
but before joins, rollups, calculations, measure filters or limiting. A join can
be operationally valid with nonmatching coverage; request exact member equality
only when that matters. Absence of evidence or fewer than two contributing sources
is unknown, not compatible. Same-grain data can intentionally compare different
periods or measures: select only the criteria the analysis actually requires.
