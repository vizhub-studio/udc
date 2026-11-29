# Dataset coverage queries (v1)

A coverage query answers one question: **which members of these dimensions
appear in this dataset?** It never returns measure values and needs no
measures. It is a separate API from the [declarative value queries](query-language.md),
which still require at least one measure.

UDC remains pure computation. The host parses rows, supplies an authorized
catalog, and owns authorization, revision consistency and resource bounds.

## Example: the members of the G7

A one-column dataset lists seven ISO 3166-1 alpha-3 country codes.

```ts
import {
  createCodedCoverageSource,
  describeCodedCoverageSource,
  planCoverageQuery,
  executeCoverageQuery,
} from "@vizhub/udc";

const source = createCodedCoverageSource(
  rows, // [{ iso3: "CAN" }, { iso3: "FRA" }, ...]
  {
    id: "g7-schema",
    revision: "v1",
    dimensions: [
      {
        field: "iso3",
        dimension: { id: "country", name: "Country" },
        codelist: { id: "alpha3", revision: "v1" },
      },
    ],
  },
  { datasetId: "g7-members", revision: "2026-11" },
);

const plan = planCoverageQuery(
  { version: 1, source: "g7-members", dimensions: ["country"] },
  { sources: [describeCodedCoverageSource(source)] },
);
const result = executeCoverageQuery(plan, [source]);
// result.members: seven coded coordinates (CAN, DEU, FRA, GBR, ITA, JPN, USA).
// No values, no measures, no canonical identity.
```

## Design rules

- **Coded members only.** Each member is the raw code plus the code list it
  belongs to. The core query never changes shape depending on whether anyone
  has reviewed a concordance.
- **Every dimension names a code list.** There are no half-mapped dimensions,
  so every code in a column has a specific meaning. A schema without a code
  list is rejected.
- **The source is explicit.** Coverage never selects a dataset implicitly, so a
  dataset that shares a dimension with others is never chosen by accident.
  Duplicate or missing catalog entries fail closed.
- **Existence, not values.** Repeated source rows are counted in
  `sourceCoordinateCount`, never rejected and never turned into a value.
- **What coverage means.** A member appears in the dataset. The dataset's
  identity, not UDC, carries any further meaning such as "is a G7 member".

## Query properties

| Field      | Meaning                                                             |
| ---------- | ------------------------------------------------------------------- |
| version    | Required literal 1                                                  |
| source     | Dataset identity naming exactly one catalog source                  |
| dimensions | Nonempty retained dimensions; the source must declare all of them   |
| limit      | Optional cap on returned members, applied after deterministic order |

Members are ordered by canonical cell key, so results are deterministic and
independent of the order in which dimensions were requested. `totalMembers`
and `truncated` report what a limit removed.

The plan is rebuilt against the supplied source metadata before execution, so a
stale or tampered plan (changed revision, changed steps, missing source) is
rejected with `CONFLICT` or `UNRESOLVED`.

## Optional: canonical members

Canonical identity is a separate, optional step. `resolveCoverageMembers`
resolves the coded members of one retained dimension through a reviewed
concordance:

```ts
const resolved = resolveCoverageMembers(result, "country", concordance);
// resolved.members: distinct canonical members, sorted by identifier
// resolved.diagnostics: coded members without exact evidence (kind: unmapped | conflict)
```

Nothing is invented. Codes without exact, verified evidence are omitted and
reported. If the result was truncated, only the returned members are resolved.

## Composing with value queries

Resolved canonical identifiers can be used as an ordinary dimension filter, for
example the GDP of only the G7 countries:

```ts
const spec = {
  version: 1,
  dimensions: ["country"],
  measures: ["gdp-usd"],
  filters: [
    { dimensionId: "country", memberIds: resolved.members.map((m) => m.id) },
  ],
};
```

## Drawing on a map

`associateGeographicMembers` matches canonical members to the geometries of one
collection from `canonicalizeGeographicDataset`. Geometry is often keyed by a
different code system (for example ISO numeric) from the dataset (alpha-3); the
concordance bridges them. Members without geometry are preserved, and
geometries without a member are returned as `unmatchedGeometries`, which is
what a map can draw greyed out.

## Errors

| Code         | Raised when                                                                   |
| ------------ | ----------------------------------------------------------------------------- |
| INVALID      | Malformed query, schema or rows; a dimension without a code list              |
| DUPLICATE    | Repeated dimension or field                                                   |
| UNRESOLVED   | The named source is not in the catalog                                        |
| CONFLICT     | Several catalog snapshots for one dataset, or a stale or tampered plan        |
| INCOMPATIBLE | The source lacks a requested dimension, or a member does not match its schema |
| LIMIT        | More than 10,000 input rows or an over-budget limit                           |

## Non-goals

No joins or set operations across datasets (use `countDatasetCoverage` on
canonical sources for cross-dataset counts), no source pushdown or
asynchronous provider yet, and no HTTP, MCP or application UI. Execution is
over host-supplied in-memory sources.
