# Constant measure qualifiers

A wide table may publish separate columns for population by sex. Map them
to the same reviewed measure definition and supply explicit source-coded
coordinates on each column. UDC normalizes the columns into ordinary source
observations; no column-name inference or new canonical identity is introduced.

```ts
const sex = { id: "sex", name: "Sex" };
const codes = { id: "wpp-sex", revision: "2022" };
const population = {
  id: "population",
  name: "Population",
  unit: "persons",
  aggregation: "sum" as const,
};
const mapping = (field: string, code: string) => ({
  field,
  measure: population,
  scale: 1000,
  qualifiers: [{ dimension: sex, codelist: codes, code }],
});
const schema = {
  id: "wpp",
  revision: "v1",
  dimensions: [
    {
      field: "location",
      dimension: { id: "space", name: "Space" },
      codelist: { id: "wpp-location", revision: "2022" },
    },
  ],
  measures: [
    mapping("male", "M"),
    mapping("female", "F"),
    mapping("total", "T"),
  ],
};
```

One source row becomes three observations. The resulting cube has Space and
Sex dimensions and exactly one Population measure. Each value retains its
original row number, physical sourceField, source-coded coordinate, unit,
schema revision and snapshot. Existing observation-time mapping and scale
are evaluated per physical column. Canonicalization still requires reviewed
concordance evidence for every coded coordinate.

## Minimal contract

- Each qualified field declares a complete tuple on the same set of new
  categorical axes. A qualifier cannot overlap an ordinary dimension field.
- Every tuple has exactly the same set of measure IDs and identical semantic
  definitions for each ID; a missing mapping is not a reported null.
- Multiple measures can share a tuple. Duplicate measure/tuple combinations,
  repeated physical fields, duplicate coordinates, incompatible vocabularies,
  or canonical collisions fail closed.
- The qualified axes are automatically assigned aggregation policy none.
  Explicit non-none policies are rejected. This is deliberately conservative:
  a published total overlaps its component categories. Select a single
  qualifier member before dropping that axis, or retain the axis.
- Existing row and output-observation limits apply before expansion.
  Legacy schemas without qualifiers retain their original measure and
  provenance shape.

## Boundaries

Mixed qualified/unqualified fields and nonrectangular measure sets are
rejected rather than silently synthesizing observations. Use separate
schemas/cubes at different grains. Numeric ranges, temporal constants,
hierarchy rollups with axis-aware policies, and qualified measure coverage
queries are not included in this first release. Existing staged-reduction
restrictions (including global overrides, count, and hierarchy rollups)
remain in effect. Host SQL pushdown must not infer wide-column mappings.
No production dependencies are introduced.
