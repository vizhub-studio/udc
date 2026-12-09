# Quick start

UDC is a **pure computation library**. It accepts structured rows and does not fetch URLs, discover catalogs, or parse CSV/TSV. Parse data in the calling application with any library you prefer.

```ts
import { csvParse } from "d3-dsv"; // optional application dependency
import { createCube } from "@vizhub/udc";

const response = await fetch("/data/population.csv");
if (!response.ok) throw new Error("Dataset unavailable");
const rows = csvParse(await response.text());

const cube = createCube(
  rows,
  {
    id: "population-schema",
    revision: "v1",
    dimensions: [
      {
        field: "country",
        dimension: { id: "country", name: "Country" },
        codelist: { id: "iso-alpha3", revision: "v1" },
      },
    ],
    measures: [
      {
        field: "population",
        measure: {
          id: "population",
          name: "Population",
          unit: "persons",
          aggregation: "sum",
        },
        scale: 1,
      },
    ],
  },
  { datasetId: "population-2026", revision: "2026-01" },
);
```

`d3-dsv` in this example is installed by the application, not by UDC. You can instead pass data from another parser, an API, or a database directly to `createCube`.

The resulting `SourceCube` retains original **coded** members. For integration:

1. Approve the source dimension and code-list vocabulary/revision in the host. Provide reviewed exact `CodeMapping` records only where equivalence or explicit anchoring is needed.
2. Build a concordance using `resolveConcordance(mappings, { revision, unmapped: "identity" })` for qualified-code identity fallback, optionally specifying `at` for effective-dated mappings. With an empty mapping list, two sources sharing the same dimension, code list, vocabulary revision and literal code can join directly. Omit `unmapped` to retain strict explicit-anchor resolution.
3. Call `canonicalizeCube(source, concordance)` for each source.
4. Call `integrateCubes(a, b)` for strict inner-join integration, or pass `{ join: "left" | "right" | "full" }` to retain coordinates missing from one side. All joins still require identical canonical dimension sets and grain. `sliceCube(result, member)` preserves either result stage.

For a dated snapshot where every row shares a reviewed calendar day, add
this optional property to the schema above:

```ts
constantTemporalDimensions: [
  {
    dimension: { id: "time", name: "Time" },
    granularity: "day",
    period: "day:2020-10-01",
  },
];
```

No date column or parser is needed. Use the actual reviewed reference period,
not a date guessed from the filename. Query the member as `day:2020-10-01`
and keep measure timing and aggregation policy explicit. See
[temporal observation semantics](temporal-observation-semantics.md).

A non-inner join returns `SparseIntegratedCube`, not `CanonicalCube`. At every coordinate, inspect `presence.left`/`presence.right` to identify source availability and check whether `values` has a measure key. An absent measure has no key or provenance; a present measure may legitimately have a null `value`. These sparse results may be sliced but not implicitly rolled up.

```ts
import { projectDatasetCoverage, countDatasetCoverage } from "@vizhub/udc";

// Two canonical single-source cubes may have different original dimensions.
const popCoverage = projectDatasetCoverage(popCube, ["country", "year"]);
const gdpCoverage = projectDatasetCoverage(gdpCube, ["country", "year"]);
const coverage = countDatasetCoverage(
  [popCoverage, gdpCoverage],
  [
    { id: "country", name: "Country" },
    { id: "year", name: "Year" },
  ],
);
// coverage.observations[]: { cellKey, coordinate, datasetCount, datasetIds }
```

The coverage example assumes `popCube` and `gdpCube` were independently canonicalized with reviewed exact mappings. For dimension-only datasets, pass `{ stage: "coordinate-dataset", snapshot, dimensions, coordinates }` with pre-canonicalized coordinates to `projectDatasetCoverage`. Counts represent coordinate _presence_, including rows with null measures. A country-only dataset cannot be projected onto Country × Year.

Run `npm run example` for a real UN population × World Bank GDP example, including two different country-code systems.

### Browser delivery

The library works with ordinary `fetch`, `d3.csv`, or an application's existing authenticated dataset proxy. The hosting application owns access control and CORS behavior. Do not put secrets or private data in a publicly published JavaScript bundle. UDC currently has **no** first-party `loadCube(url)` API; a separate client SDK can provide that contract later.
