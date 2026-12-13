import { readFileSync } from "node:fs";
import { csvParse } from "d3-dsv";
import { describe, expect, it } from "vitest";
import {
  canonicalMember,
  canonicalizeCube,
  codedRef,
  createCube,
  createFactTable,
  resolveConcordance,
  validateSemanticSchema,
  withUdcLimits,
  type SemanticSchema,
  type SourceCube,
  type TemporalOptions,
} from "../src";

const fixture = (name: string) =>
  csvParse(
    readFileSync(new URL("./fixtures/" + name, import.meta.url), "utf8"),
  );
const penguins = fixture("palmer-penguins.csv");
const wealth = fixture("richest-ten-2025.csv");
const snapshot = { datasetId: "fixture:fact", revision: "v1" };
const time = { id: "time", name: "Time" };
const space = { id: "space", name: "Space" };
const options: TemporalOptions = {
  temporalParser: (value) =>
    /^\d{4}$/.test(value) ? { year: Number(value) } : null,
};

const penguinSchema: SemanticSchema = {
  id: "penguins",
  revision: "v1",
  factTable: {
    grain: "One penguin observation per row",
    coverage: {
      years: { start: 2007, end: 2009 },
      geographicArea: "Palmer Archipelago, Antarctica",
    },
  },
  dimensions: [
    ...["species", "island", "sex"].map((field) => ({
      field,
      dimension: { id: field, name: field },
      codelist: { id: "penguins-" + field, revision: "v1" },
    })),
    {
      field: "year",
      dimension: time,
      temporal: { granularity: "year", format: "%Y" },
    },
  ],
  measures: [
    ["bill_length_mm", "mm"],
    ["bill_depth_mm", "mm"],
    ["flipper_length_mm", "mm"],
    ["body_mass_g", "g"],
  ].map(([field, unit]) => ({
    field,
    measure: { id: field, name: field, unit, aggregation: "average" },
    scale: 1,
    missingValueTokens: ["NA"],
  })),
};

const wealthSchema: SemanticSchema = {
  id: "wealth",
  revision: "v1",
  factTable: {
    grain: "One ranked entry on the observation date",
    attributes: ["name", "rank", "source_nationalities"],
    coverage: { geographicArea: "Worldwide" },
  },
  dimensions: [
    {
      field: "citizenship",
      dimension: space,
      codelist: { id: "iso-alpha3", revision: "2014" },
    },
  ],
  constantTemporalDimensions: [
    { dimension: time, granularity: "day", period: "day:2025-03-07" },
  ],
  measures: [
    {
      field: "net_worth_billions",
      measure: {
        id: "wealth",
        name: "Estimated net worth",
        unit: "USD",
        aggregation: "none",
      },
      scale: 1_000_000_000,
    },
  ],
};

describe("source fact tables", () => {
  it("preserves repeated penguin coordinates, values, missingness and provenance", () => {
    const table = createFactTable(penguins, penguinSchema, snapshot, options);
    expect(table.stage).toBe("source-fact");
    expect(table.rows).toHaveLength(6);
    expect(table.dimensions.map((d) => d.id)).toEqual([
      "species",
      "island",
      "sex",
      "time",
    ]);
    expect(table.rows[1].cellKey).toBe(table.rows[2].cellKey);
    expect(table.rows[1].values.body_mass_g.value).toBe(3800);
    expect(table.rows[2].values.body_mass_g.value).toBe(3250);
    expect(table.rows.map((r) => r.sourceRow)).toEqual([1, 2, 3, 4, 5, 6]);
    for (const row of table.rows) {
      for (const v of Object.values(row.values)) {
        expect(v.provenance).toMatchObject({
          sourceRow: row.sourceRow,
          snapshot,
          sourceCoordinate: row.coordinate,
          schemaId: penguinSchema.id,
        });
      }
    }
    expect(Object.values(table.rows[3].values).map((v) => v.value)).toEqual([
      null,
      null,
      null,
      null,
    ]);
    expect(
      table.rows[3].coordinate.members.find((m) => m.dimensionId === "sex")
        ?.code,
    ).toBe("NA");
    expect(
      table.rows.map((r) =>
        r.coordinate.members.find((m) => m.dimensionId === "time"),
      ),
    ).toEqual(
      [2007, 2007, 2007, 2007, 2008, 2009].map((year) =>
        expect.objectContaining({ kind: "temporal", period: "year:" + year }),
      ),
    );
    expect(
      table.rows[0].coordinate.members.find((m) => m.dimensionId === "island")
        ?.code,
    ).toBe("Torgersen");
    expect(table.coverage).toEqual(penguinSchema.factTable?.coverage);
    expect(table).not.toHaveProperty("observations");
  });

  it("preserves all ten snapshot entries without extra date columns or grouping by attributes", () => {
    const table = createFactTable(wealth, wealthSchema, snapshot);
    expect(table.rows).toHaveLength(10);
    expect(table.dimensions.map((d) => d.id)).toEqual(["space", "time"]);
    expect(table.measures.map((m) => m.id)).toEqual(["wealth"]);
    expect(table.rows[0].values.wealth.value).toBe(342_000_000_000);
    expect(table.rows[0].cellKey).toBe(table.rows[1].cellKey);
    expect(table.rows[4].attributes.name).toBe("Bernard Arnault & family");
    expect(table.rows[0].attributes.source_nationalities).toBe(
      "South Africa; Canada; United States",
    );
    expect(table.rows.map((r) => r.attributes.rank)).toEqual(
      wealth.map((r) => r.rank),
    );
    expect(table.rows.map((r) => r.values.wealth.value)).toEqual(
      wealth.map((r) => Number(r.net_worth_billions) * 1e9),
    );
    const concordance = resolveConcordance(
      ["USA", "FRA", "ESP"].map((code) => ({
        source: codedRef("space", "iso-alpha3", "2014", code),
        canonical: canonicalMember("space", "country:" + code),
        relationship: "exact" as const,
        verified: true,
        revision: "v1",
        provenance: "ISO alpha-3 fixture",
      })),
      { revision: "v1" },
    );
    for (const row of table.rows) {
      const country = row.coordinate.members.find(
        (m) => m.dimensionId === "space",
      );
      if (country?.kind !== "coded") throw new Error("Expected coded country");
      expect(concordance.resolve(country)).toMatchObject({
        status: "resolved",
        member: canonicalMember("space", "country:" + country.code),
      });
      expect(row.coordinate.members).toContainEqual(
        expect.objectContaining({ kind: "temporal", period: "day:2025-03-07" }),
      );
      expect(row.values.wealth.provenance.sourceRow).toBe(
        Number(row.attributes.rank),
      );
    }
    expect(wealth.columns).not.toContain("date");
    expect(table.coverage).toEqual({ geographicArea: "Worldwide" });
  });

  it.each([
    [penguins, penguinSchema],
    [wealth, wealthSchema],
  ] as const)("treats coverage as optional metadata only", (rows, schema) => {
    const original = createFactTable(rows, schema, snapshot, options);
    const without = createFactTable(
      rows,
      {
        ...schema,
        factTable: {
          grain: schema.factTable!.grain,
          attributes: schema.factTable!.attributes,
        },
      },
      snapshot,
      options,
    );
    expect(without).not.toHaveProperty("coverage");
    expect(without.rows).toEqual(original.rows);
    expect(without.dimensions).toEqual(original.dimensions);
  });

  it("keeps cube creation strict and rejects fact tables in canonicalization", () => {
    const cubeSchema = { ...wealthSchema, factTable: undefined };
    expect(() =>
      validateSemanticSchema(cubeSchema, wealth.columns),
    ).not.toThrow();
    expect(createCube(wealth.slice(0, 1), cubeSchema, snapshot).stage).toBe(
      "source",
    );
    expect(() => createCube(wealth, cubeSchema, snapshot)).toThrow(
      /Duplicate source coordinate/,
    );
    expect(() =>
      createCube(wealth.slice(0, 1), wealthSchema, snapshot),
    ).toThrow(/Fact schema/);
    expect(() => createFactTable(wealth, cubeSchema, snapshot)).toThrow(
      /declaration/,
    );
    expect(() =>
      canonicalizeCube(
        createFactTable(
          wealth,
          wealthSchema,
          snapshot,
        ) as unknown as SourceCube,
      ),
    ).toThrow(/Expected SourceCube/);
  });

  it("rejects invalid coverage, dates, grain, attribute fields and qualifiers", () => {
    const fact = wealthSchema.factTable!;
    for (const coverage of [
      { years: { start: 2009, end: 2007 } },
      { years: { start: 2007.5, end: 2009 } },
      { years: { start: 0, end: 2009 } },
      { geographicArea: " " },
    ]) {
      expect(() =>
        validateSemanticSchema({
          ...wealthSchema,
          factTable: { ...fact, coverage },
        }),
      ).toThrow();
    }
    for (const changed of [
      { ...fact, grain: " " },
      { ...fact, attributes: ["name", "name"] },
      { ...fact, attributes: ["citizenship"] },
      { ...fact, attributes: ["net_worth_billions"] },
      { ...fact, attributes: ["missing"] },
    ]) {
      expect(() =>
        validateSemanticSchema(
          { ...wealthSchema, factTable: changed },
          wealth.columns,
        ),
      ).toThrow();
    }
    expect(() =>
      createFactTable(
        wealth,
        {
          ...wealthSchema,
          constantTemporalDimensions: [
            { dimension: time, granularity: "day", period: "day:2025-02-29" },
          ],
        },
        snapshot,
      ),
    ).toThrow();
    expect(() =>
      createFactTable(
        wealth,
        {
          ...wealthSchema,
          measures: wealthSchema.measures.map((m) => ({
            ...m,
            qualifiers: [
              {
                dimension: { id: "scenario", name: "Scenario" },
                codelist: { id: "scenarios", revision: "v1" },
                code: "actual",
              },
            ],
          })),
        },
        snapshot,
      ),
    ).toThrow(/unqualified/);
    const incomplete = wealth.map((r, i) =>
      i === 1 ? { ...r, name: undefined } : r,
    );
    expect(() =>
      createFactTable(
        incomplete as unknown as Record<string, string>[],
        wealthSchema,
        snapshot,
      ),
    ).toThrow(/attribute/);
  });

  it("preserves identical physical rows and honors existing budgets", () => {
    const duplicated = [wealth[0], wealth[0]];
    const table = createFactTable(duplicated, wealthSchema, snapshot);
    expect(table.rows).toHaveLength(2);
    expect(table.rows.map((r) => r.sourceRow)).toEqual([1, 2]);
    expect(table.rows[0].cellKey).toBe(table.rows[1].cellKey);
    expect(() =>
      withUdcLimits({ rows: 1 }, () =>
        createFactTable(duplicated, wealthSchema, snapshot),
      ),
    ).toThrow();
    expect(() =>
      withUdcLimits({ outputObservations: 1 }, () =>
        createFactTable(duplicated, wealthSchema, snapshot),
      ),
    ).toThrow();
  });
});
