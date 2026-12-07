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
