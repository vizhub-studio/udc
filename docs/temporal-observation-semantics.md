# Temporal observation semantics

This API builds on native calendar members. It borrows the conceptual separation of
Instant, ProperInterval, DateTimeInterval, TemporalDuration, and temporal reference
systems from [OWL-Time](https://www.w3.org/TR/owl-time/). It does not implement an
RDF reasoner. Gregorian UTC is the only currently supported reference system.

Calendar membership and measurement timing are independent: a population
observation in year:2024 may have an instant on July 1, while annual births
represent the half-open interval beginning January 1 and ending the next January 1.
An arbitrary interval can be mapped from start and end columns. UTC ISO instants
are validated and normalized to millisecond precision. Calendar boundaries are
Gregorian UTC; interval endpoints must be representable as four-digit years.

Declare a measure's temporalObservation as stock, intervalTotal, intervalAverage,
duration, or ratio. A duration remains a number and a unit (e.g. seconds); calendar
months are not fixed elapsed seconds. The source measure field mapping may provide
observationTime as {kind:"instant",field:"asOf"}, {kind:"interval",startField:"start",
endField:"end"}, {kind:"calendarPeriod",dimensionId:"time"}, or
{kind:"calendarInstant",dimensionId:"time",month:7,day:1}. This is optional
for backwards compatibility; when supplied it becomes immutable source lineage.

A calendar instant uses a native annual dimension and explicit integer month and
day, with midnight Gregorian UTC as the reference convention. For year:2024,
month:7 and day:1 resolve to 2024-07-01T00:00:00.000Z without a source date
column. The annual coordinate is unchanged. Impossible dates are rejected at
schema validation; February 29 is allowed by the schema but fails on non-leap
year rows. Nonannual dimensions are not supported by this mapping. Stocks accept
instant or calendarInstant timing; interval totals and averages reject both.
Ratios and measures with no temporal observation kind may also carry instants.

Example population definition:

```ts
{
  id: "population", name: "Population", unit: "people",
  aggregation: "sum",
  temporalObservation: "stock",
  aggregationByDimension: { time: "lastNonEmpty" }
}
```

The default aggregation applies to unspecified non-temporal axes. Stocks,
interval averages and ratios default to none across native time and cannot
explicitly declare temporal sum. Interval totals with time sum require
non-overlapping interval provenance. Equal intervals from an earlier spatial
reduction are counted once for overlap detection. This validates overlap within
each reduced series, not whether a source covers the full target period.

first/last select the first/last observed calendar member, including explicit
nulls. firstNonEmpty/lastNonEmpty skip nulls. They do not impute data and do not
choose by arbitrary instant timestamp within a cell. Ordered selection retains
only the chosen cell's contributors; if all cells are empty it retains the
examined null contributors. Numeric reductions retain their contributing lineage.

Use aggregateCube(cube, retainedAxes, reductionOrder) for explicitly staged
reductions. A query can declare reductionOrder, listing every dropped axis once.
For differing or ordered operators, multiple dropped dimensions require an
explicit order. For homogeneous policies the order is deterministic. An average
retains sufficient statistics when repeating the same operator. Changing
operators consumes the prior cell value, not its old accumulator.
Legacy measures with no new metadata retain the legacy reducer.

Use rollupTemporalCube(cube, "time", "year") or query temporalRollups:
[{dimensionId:"time",to:"year"}]. Calendar rollups coarsen a retained time
axis; each measure must declare an explicit policy on it. Filtering happens
before calendar rollup, then dropped axes are reduced, then calculated measures
are evaluated. The output grain changes without rewriting source lineage.

Limits: no interpolation, automatic fiscal calendars, arbitrary interval joins,
calendar-duration arithmetic, weighted averages, ratio recomputation, or inference
of stock timestamps. Legacy global overrides, count, hierarchy reductions and
source pushdown are conservatively rejected/disabled on staged axis-aware paths;
outer joins cannot be reduced. Use calculated measures from explicitly aggregated
numerators and denominators for ratios. Never assume a last-nonempty total across
countries represents all countries at the same instant when data are incomplete.

No new production dependencies.

## Fixed calendar coordinates for a dataset snapshot

Use `constantTemporalDimensions` on a `SemanticSchema` or
`CodedCoverageSchema` when every source row shares a known calendar coordinate
but the source file has no corresponding column:

```ts
constantTemporalDimensions: [
  {
    dimension: { id: "time", name: "Time" },
    granularity: "day",
    period: "day:2020-10-01",
  },
];
```

The period must already be canonical for the declared granularity. Fixed
coordinates require no parser or physical input column and have the same
member identity and query semantics as column-derived periods. A dimension
cannot have both a source column and a constant. Use a new schema revision
when changing a reviewed fixed period; the dataset bytes need not change.
Coverage only reports coordinates from actual rows. A fixed calendar day
does not assert an observation instant, change a measure's aggregation policy,
or encode an ingestion or publication date.

The four canonical forms are `year:2020`, `quarter:2020-Q4`, `month:2020-10`
and `day:2020-10-01`. Gregorian validity, padding and granularity must agree.
The same axis cannot also be a measure qualifier or another fixed binding.
An empty physical dimension list is allowed when a fixed dimension is present.

For example, the Tokyo census fixture has 23 ward rows without a date column.
A filter `{ dimensionId: "time", memberIds: ["day:2020-10-01"] }` retaining
ward and time selects all 23 rows (total population 9,733,276); the next day
selects none. Filtering the ward axis by the canonical member ID `足立区`
selects Adachi (695,043). The original Japanese source code, row index,
snapshot and schema revision remain in lineage. Coverage projected onto time
counts one member with 23 contributing rows. The fixed temporal reference
contains the period and calendar token, not an original date-column value.

A compatible explicit observation-time mapping can refer to a fixed native
period, but timing is not inferred automatically. Empty input never creates
a coverage member. Duplicate value coordinates remain errors.
