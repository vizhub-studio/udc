import { describe, expect, it } from "vitest";
import { createCube } from "../src/create-cube";
import type { SemanticSchema } from "../src/types";

const schema: SemanticSchema = {
  id: "fixture",
  revision: "v1",
  dimensions: [
    {
      field: "location",
      dimension: { id: "space", name: "Space" },
      codelist: { id: "locations", revision: "v1" },
    },
  ],
  measures: [
    {
      field: "population",
      measure: {
        id: "population",
        name: "Population",
        unit: "people",
        aggregation: "sum",
      },
      scale: 1000,
    },
    {
      field: "doubling",
      measure: {
        id: "doubling",
        name: "Doubling time",
        unit: "years",
        aggregation: "none",
      },
      scale: 1,
      missingValueTokens: ["..."],
    },
  ],
};
const snapshot = { datasetId: "fixture" };
describe("explicit source missing-value tokens", () => {
  it("preserves null, zero, scaled numeric values and provenance independently", () => {
    const cube = createCube(
      [
        { location: "A", population: "1.25", doubling: " ... " },
        { location: "B", population: "0", doubling: "12" },
      ],
      schema,
      snapshot,
    );
    expect(cube.observations[0].values.population.value).toBe(1250);
    expect(cube.observations[0].values.doubling.value).toBeNull();
    expect(cube.observations[0].values.doubling.provenance.sourceRow).toBe(1);
    expect(cube.observations[1].values.population.value).toBe(0);
    expect(cube.observations[1].values.doubling.value).toBe(12);
  });
  it("rejects undeclared tokens, including in a different field", () => {
    expect(() =>
      createCube(
        [{ location: "A", population: "...", doubling: "..." }],
        schema,
        snapshot,
      ),
    ).toThrow("Invalid numeric value");
    expect(() =>
      createCube(
        [{ location: "A", population: "1", doubling: "bad" }],
        schema,
        snapshot,
      ),
    ).toThrow("Invalid numeric value");
  });
  it("rejects ambiguous token configurations", () => {
    for (const tokens of [["0"], ["...", "..."], [" ... "], [""]]) {
      const invalid = {
        ...schema,
        measures: [
          schema.measures[0],
          { ...schema.measures[1], missingValueTokens: tokens },
        ],
      };
      expect(() =>
        createCube(
          [{ location: "A", population: "1", doubling: "2" }],
          invalid,
          snapshot,
        ),
      ).toThrow("Invalid missing-value token");
    }
  });
});
