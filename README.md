# Universal Data Cube (UDC)

A framework-independent TypeScript library for **semantic data integration and declarative OLAP queries**. Query measures across datasets using shared canonical dimensions, explicit concordances and revision-pinned provenance.

[Watch the presentation](https://youtu.be/69E7t4gpCzk) · [npm package](https://www.npmjs.com/package/@vizhub/udc)

<img width="1783" height="583" alt="image" src="https://github.com/user-attachments/assets/e5121df2-fc72-4235-9590-ebad8354f66a" />

## Install

Node.js 22+, ESM. No runtime dependencies.

```sh
npm install @vizhub/udc
```

## Query data

Describe what you want, not which datasets to join. The host provides authorized canonical source cubes and their metadata.

```ts
import {
  describeQuerySource,
  validateQuery,
  planQuery,
  executeQuery,
  createInMemoryProvider,
} from "@vizhub/udc";
import type { QuerySpec } from "@vizhub/udc";

// populationCube is a host-supplied, revision-pinned CanonicalCube.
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
console.log(result.observations);
```

Create cubes from already-parsed rows, canonicalize members with reviewed mappings, then plan and execute queries. Each result preserves value provenance and snapshot identities.

UDC supports multi-source integration, explicit aggregation policies and overrides, slice/dice, hierarchy roll-up and drill-down, calculated measures, filters, ranking, ordering and limits. Geographic datasets can associate query observations with versioned GeoJSON or TopoJSON references without decoding geometry.

Dataset coverage queries identify observed coded members in a named dataset without requiring a measure. Resolve those members through a reviewed concordance and associate them with geographic references; incomplete coverage must not be interpreted as absence.

The host owns fetching, parsing, authorization, units, reviewed mappings and rendering. UDC does not infer hierarchy relations, resolve incompatible units or execute arbitrary expression strings.

## Run the example

```sh
git clone https://github.com/vizhub-studio/udc.git
cd udc
npm ci
npm run example
npm run check
```

The [population/GDP example](https://github.com/vizhub-studio/udc/blob/main/examples/population-gdp.mjs) uses bundled historical CSV samples and explicit concordances; the tests check results and provenance. These fixtures are not live or officially approved data.

## Documentation

- [Quick start](https://github.com/vizhub-studio/udc/blob/main/docs/quickstart.md) — create and canonicalize cubes
- [Query walkthrough](https://github.com/vizhub-studio/udc/blob/main/docs/query-walkthrough.md) · [Query language reference](https://github.com/vizhub-studio/udc/blob/main/docs/query-language.md)
- [Dataset coverage queries](https://github.com/vizhub-studio/udc/blob/main/docs/coverage-queries.md) — query dimension-only coverage and resolve canonical members
- [Geographic datasets](https://github.com/vizhub-studio/udc/blob/main/docs/geographic-datasets.md) — map canonical members to geometry references
- [Concepts](https://github.com/vizhub-studio/udc/blob/main/docs/concepts.md) · [API](https://github.com/vizhub-studio/udc/blob/main/docs/api.md) · [OLAP contracts](https://github.com/vizhub-studio/udc/blob/main/docs/olap.md)
- [Limits and security](https://github.com/vizhub-studio/udc/blob/main/docs/limitations.md) · [Migration from UDC 2014](https://github.com/vizhub-studio/udc/blob/main/docs/migration-from-2014.md)
- [Contributing](https://github.com/vizhub-studio/udc/blob/main/CONTRIBUTING.md) · [Security reporting](https://github.com/vizhub-studio/udc/blob/main/SECURITY.md) · [Change log](https://github.com/vizhub-studio/udc/blob/main/CHANGELOG.md)

## History and license

This is the modern continuation of the original 2014 Universal Data Cube project by Curran Kelleher; it is usable without VizHub. The legacy implementation is preserved on the [historical branch](https://github.com/curran/udc/tree/gh-pages).

MIT — see [LICENSE](https://github.com/vizhub-studio/udc/blob/main/LICENSE) and [NOTICE](https://github.com/vizhub-studio/udc/blob/main/NOTICE.md).
