# Scope, resource limits, and security

UDC is a typed, fixture-tested **virtual cube core**, not a complete online analytical database or VizHub dataset service.

## Resource bounds

The imported `UDC_LIMITS` are deliberately conservative:

| Budget                                  |      Value |
| --------------------------------------- | ---------: |
| Selected sources / measures             |        100 |
| Cumulative integration input rows       |    100,000 |
| Cumulative integration input values     |  1,000,000 |
| Rows per source cube                    |     10,000 |
| Columns per source                      |        100 |
| Output observations                     |     10,000 |
| Calculated measure definitions          |        100 |
| Cumulative calculation expression nodes |      1,000 |
| Row-expression node operations          | 10,000,000 |
| Calculation contributor entries         |  1,000,000 |
| Projected datasets per coverage query   |      1,000 |
| Projected coordinate contributions      |    100,000 |
| Coverage summary coordinates            |     20,000 |

Core operations reject over-budget row/column counts rather than silently truncating.

### Raising or lowering budgets

These are defaults, not fixed ceilings. A host that has the memory and time for larger sources can raise them, and a shared server can lower them:

```ts
// One query: merged over the defaults; other concurrent queries are unaffected.
await executeQuery(plan, {
  provider,
  limits: { rows: 1_000_000, outputObservations: 100_000 },
});

// Synchronous work, such as building or aggregating a cube:
const cube = withUdcLimits({ rows: 1_000_000 }, () =>
  createCube(rows, schema, snapshot),
);
```

Each override must be a positive safe integer or `Infinity` with a name from `UDC_LIMITS`. Positive infinity removes that resource ceiling; finite defaults remain unchanged, and actual counts must still be valid safe integers. Only trusted host code should opt out of budgets. `Infinity` is a JavaScript value, not a JSON number; if budgets cross a JSON boundary, use an explicit application-level representation and reconstruct `Infinity` in trusted host code. This does not remove physical memory or runtime constraints, or change the validation of serialized queries and data. `withUdcLimits` restores the previous budgets when its callback returns or throws, and rejects an asynchronous callback, because work after an `await` would escape the scope; use `QueryInputs.limits` for `executeQuery`. When the query itself exceeds a default, such as a `limit` above 10,000, also validate and plan it inside `withUdcLimits` with the same overrides, because the executor rebuilds the plan under the query's budgets and requires an exact match. `getUdcLimits()` returns the budgets in force. Pushed-down aggregates still carry one lineage entry per contributing source row, bounded by `rows`, so raising `rows` is what admits larger pushed aggregates; every value still holds its full provenance in memory. File byte limits and CSV/TSV parsing belong to callers. These limits are not a streaming guarantee or protection from all potentially expensive workloads.

## Not implemented

- Dataset HTTP fetching, downloadable semantic manifests or an automatic browser loader
- Joins with unequal dimensions, inferred dimension hierarchies, automatic numeric aggregation, or unit conversions
- Semantic inference, codelist auto-approval, hierarchy editing or persistent semantic governance
- Automatic hierarchy discovery or code-to-canonical resolution for hierarchy edges
- Public/private source authorization, access tokens, tenant policy or cross-origin proxying
- Sparse-join aggregation or implicit missing-measure fills (non-inner results require an explicit policy)
- Automatic ingestion, durable coverage indexing, database-specific adapters, large files or Arrow/Parquet parsing
- Persisted materialized cubes or remote registry/database APIs

## Security boundaries

**The calling application must enforce permissions before returning source bytes, schemas, mapping evidence or private provenance.** A dataset hash or snapshot ID alone is not sufficient authorization. Client code cannot keep private data secret after delivery to a browser. No library operation should infer global permission from a shared source identity.

Callers must explicitly approve mapping semantics and version pins; do not use unreviewed identifiers as exact matches. The package does not make network requests on its own. When fetching user-controlled URLs, validate domains, CORS, credentials and response size in the host.

Use this package for bounded datasets and reproducible visualizations. Large analytical jobs can use a server or database without changing the semantic model.

## Research and proposed extensions

The [dependency-aware roadmap](planning/roadmap.md) tracks proposed cross-grain joins (E01–E04), numeric/measure aggregation (B01–B04), unit semantics (D04), mapping governance (C01–C03), and optional providers (F01–F05). These remain subject to the limits above until corresponding implementation and tests land. Host authorization and physical storage remain outside core.
