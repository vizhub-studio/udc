# Query walkthrough

## Declarative JSON queries

Ask for **what data you want**, not which datasets to join or which operators
to call. A query names canonical dimensions and measures; UDC resolves the
necessary sources from a catalog supplied by the application.

The query API is inspired by Cube's JSON query format and Apache Druid's
structured arithmetic. Queries are plain, versioned JSON: suitable for saving,
sharing, building in a UI, or generating programmatically.

### 1. Select dimensions and measures

Return observed population by country and year:

```json
{
  "version": 1,
  "dimensions": ["country", "year"],
  "measures": ["population"]
}
```

Dimensions determine the output grain; measures determine the output columns.
The identifiers refer to your semantic catalog, not CSV column names.

### 2. Execute a query

The application supplies canonical cubes (see [creating cubes](quickstart.md)).
The following example assumes `populationCube` is a revision-pinned canonical
cube using the identifiers from the bundled population/GDP example.

```ts
import {
  describeQuerySource,
  validateQuery,
  planQuery,
  executeQuery,
  createInMemoryProvider,
} from "@vizhub/udc";
import type { QuerySpec } from "@vizhub/udc";

const query: QuerySpec = {
  version: 1,
  dimensions: ["country", "year"],
  measures: ["population"],
};

const catalog = { sources: [describeQuerySource(populationCube)] };

validateQuery(query);
const plan = planQuery(query, catalog);
const result = await executeQuery(plan, {
  provider: createInMemoryProvider([populationCube]),
});

console.log(plan.steps);
console.log(result.observations);
```

For JSON received from an external caller, use `validateQuery` on the decoded
value before planning. The planner can operate on catalog metadata alone,
without loading observation rows. The executor accepts a host-supplied async
`DataProvider` that may expose a whole authorized catalog; only the snapshots
selected by the plan are loaded. For local cubes use `createInMemoryProvider`. UDC has one async execution API; pure
planning and OLAP operators remain synchronous.

Each result observation contains a canonical coordinate, a cell key, and
measure values with provenance. For example, extract the country, year and
numeric population for a chart:

```ts
const rows = result.observations.map((row) => ({
  country: row.coordinate.members.find((m) => m.dimensionId === "country")?.id,
  year: row.coordinate.members.find((m) => m.dimensionId === "year")?.id,
  population: row.values.population?.value,
}));
```

The projection above is for presentation only; the original result retains
source provenance, snapshot identities, and semantic revision information.

### 3. Slice and dice

Select a particular year and country, while retaining both dimensions:

```json
{
  "version": 1,
  "dimensions": ["country", "year"],
  "measures": ["population"],
  "filters": [
    { "dimensionId": "year", "memberIds": ["year:1960"] },
    { "dimensionId": "country", "memberIds": ["country:usa"] }
  ]
}
```

Member IDs are canonical IDs, not display labels or inferred ranges. Multiple
members within a filter are OR-ed; filters across dimensions are AND-ed.
The identifiers here match the bundled example's concordance.

### 4. Aggregate

Keep only the year dimension to sum population across observed countries:

```json
{
  "version": 1,
  "dimensions": ["year"],
  "measures": ["population"]
}
```

Omitted axes are aggregated according to each measure's declared policy
(`sum`, `count`, `average`, `none`, `min`, or `max`). The empty dimensions array requests
a scalar result. A count aggregation uses the explicit output identity
`measure-id:count`. Queries may override a base measure's default for a
reduction using `aggregationOverrides`, for example:

```json
{
  "version": 1,
  "dimensions": ["country"],
  "measures": ["population"],
  "aggregationOverrides": [{ "measureId": "population", "operator": "max" }]
}
```

Aggregation is over observations present in the selected data, not a guarantee
of complete global coverage. Avoid mixing country and pre-aggregated regional
totals in the source.

### 5. Integrate datasets

Request population and GDP together without naming either physical dataset:

```json
{
  "version": 1,
  "dimensions": ["country", "year"],
  "measures": ["population", "gdp-usd"],
  "filters": [{ "dimensionId": "year", "memberIds": ["year:1960"] }]
}
```

Supply both canonical sources in the catalog:

```ts
const catalog = {
  sources: [describeQuerySource(populationCube), describeQuerySource(gdpCube)],
};
const plan = planQuery(query, catalog);
const result = await executeQuery(plan, {
  provider: createInMemoryProvider([populationCube, gdpCube]),
});
```

Here and in the subsequent examples, `query` is the corresponding JSON
object after validation. UDC resolves the required measures and joins at
equivalent canonical coordinates. The default inner join keeps shared
observations only. Full, left and right joins are also available; directional
joins require a semantic `joinAnchor` measure. Inner joins intersect all
selected sources, full joins union them, and directional joins retain the
anchor's coordinates. N-way sparse rows expose `presence.sources`. Sparse outer-join results
cannot be implicitly aggregated.

### 6. Roll up a hierarchy

Aggregate countries to continents using a host-supplied, versioned geography
hierarchy:

```json
{
  "version": 1,
  "dimensions": ["country", "year"],
  "measures": ["population"],
  "rollups": [
    {
      "hierarchyKey": "geography",
      "revision": "v1",
      "targetMembers": ["africa", "asia", "europe", "americas", "oceania"]
    }
  ]
}
```

This is an illustrative hierarchy contract, not a hierarchy bundled with UDC.
Its target IDs must exist, be disjoint and cover all observed members. Supply
the same approved hierarchy definition in `catalog.hierarchies` and
`inputs.hierarchies`. Roll-up replaces members on the existing country axis;
it does not introduce a new dimension. See [canonical dimension hierarchies](olap.md).

### 7. Calculate, filter and rank

Find the ten highest observed GDP-per-capita values per year, among countries
with at least one million people, using the two canonical source cubes from
step 5:

```json
{
  "version": 1,
  "dimensions": ["country", "year"],
  "measures": ["gdp-per-capita"],
  "calculatedMeasures": [
    {
      "id": "gdp-per-capita",
      "name": "GDP per capita",
      "unit": "USD/person",
      "expression": {
        "kind": "binary",
        "operator": "/",
        "left": { "kind": "measure", "measureId": "gdp-usd" },
        "right": { "kind": "measure", "measureId": "population" }
      }
    }
  ],
  "measureFilter": {
    "kind": "compare",
    "measureId": "population",
    "operator": "gte",
    "value": 1000000
  },
  "topN": {
    "measureId": "gdp-per-capita",
    "direction": "desc",
    "partitionBy": ["year"],
    "n": 10,
    "ties": "exact"
  }
}
```

Arithmetic is a structured expression tree, never an executable string. The
planner discovers the hidden GDP and population operands even though the output
contains only GDP per capita. Their source provenance remains available.
Calculated measures can reference other calculated measures by ID, including forward references. UDC resolves the dependency graph, rejects cycles and evaluates each definition once per observation in deterministic dependency order. Intermediate definitions may be omitted from the output. Derived measures are evaluated after aggregation, so a regional ratio is the
ratio of totals, not an unweighted average of country ratios. Null operands
or division by zero yield null; absent operands in sparse data remain absent.

### 8. Order and limit results

```json
{
  "version": 1,
  "dimensions": ["country", "year"],
  "measures": ["population", "gdp-usd"],
  "orderBy": [
    { "kind": "dimension", "dimensionId": "year", "direction": "asc" },
    { "kind": "measure", "measureId": "population", "direction": "desc" }
  ],
  "limit": 100
}
```

Ordering uses selected output fields, canonical member IDs for dimensions,
and numeric values for measures. Null and absent measures sort last, with
canonical cell keys breaking ties. The global limit applies after top-N and
ordering, without relaxing computational resource limits.

### How queries work

```mermaid
flowchart TD
    A[JSON QuerySpec] --> B[Validate and plan]
    C[Authorized semantic catalog] --> B
    B --> D[Revision-pinned QueryPlan]
    D --> E[Execute]
    F[Selected canonical cubes and hierarchies] --> E
    E --> G[QueryResult with provenance]
```

Execution applies dimension filters, integration, hierarchy roll-ups,
aggregation, calculations, measure filters, top-N, ordering, limits and output projection in
that order, skipping unnecessary steps. Ambiguous source providers,
incompatible grains, invalid expressions and stale plans fail with typed errors
rather than being guessed or silently corrected.

The v1 query API supports multiple selected source cubes at identical canonical
grain and multiple composable calculated measures. Source, measure, cumulative input and output
budgets apply. It does not fetch data on its own, authorize access, convert units, infer hierarchy
relationships or support sorting by hidden fields. The host
must supply authorized, immutable inputs and compatible units. Declarative
hierarchy drill-down is supported with explicitly supplied finer-grained sources;
coverage queries remain available through the lower-level operators.

Read the [complete query language reference](query-language.md) for every
field, the execution contract, resource limits and missing-data semantics.
