import { describe, expect, it } from "vitest";
import {
  UdcError,
  assertFieldName,
  assertId,
  createCodedCoverageSource,
  createCube,
  describeCodedCoverageSource,
  executeCoverageQuery,
  planCoverageQuery,
  validateSemanticSchema,
  type CodedCoverageSchema,
  type CoverageQuerySpec,
  type SemanticSchema,
} from "../src/index";

// Real headers from the USDA ERS county education file: a space, a comma and
// an apostrophe are ordinary in a published column name.
const fipsHeader = "FIPS Code";
const shareHeader =
  "Percent of adults with a bachelor's degree or higher, 2018-22";

const space = { id: "space", name: "Space" };
const fips = { id: "fips", revision: "v1" };
const snapshot = { datasetId: "education", revision: "v1" };

const coverageSchema: CodedCoverageSchema = {
  id: "education-schema",
  revision: "v1",
  dimensions: [{ field: fipsHeader, dimension: space, codelist: fips }],
};
const coverageRows = [
  { [fipsHeader]: "00000" },
  { [fipsHeader]: "01001" },
  { [fipsHeader]: "01001" },
];
const coverageQuery: CoverageQuerySpec = {
  version: 1,
  source: "education",
  dimensions: ["space"],
};

const nativeSchema: SemanticSchema = {
  id: "education-schema",
  revision: "v1",
  dimensions: [{ field: fipsHeader, dimension: space, codelist: fips }],
  measures: [
    {
      field: shareHeader,
      measure: {
        id: "bachelors-share",
        name: "Adults with a bachelor's degree or higher",
        unit: "percent",
        aggregation: "average",
      },
      scale: 1,
    },
  ],
};

function fail(fn: () => unknown, expected: UdcError["code"]) {
  let thrown: unknown;
  try {
    fn();
  } catch (error) {
    thrown = error;
  }
  expect(thrown).toBeInstanceOf(UdcError);
  expect((thrown as UdcError).code).toBe(expected);
}

describe("source column headers as field names", () => {
  it("accepts ordinary published headers", () => {
    const accepted = [
      fipsHeader,
      shareHeader,
      "GDP (current US$)",
      "País / región",
      "名前",
      " padded ",
      "x".repeat(512),
    ];
    for (const header of accepted) {
      expect(() => assertFieldName(header)).not.toThrow();
    }
  });

  it("rejects headers that cannot safely key a row", () => {
    const rejected = [
      "",
      "   ",
      "__proto__",
      "tab\there",
      "line\nbreak",
      "nul\u0000byte",
      "del\u007fchar",
      "x".repeat(513),
    ];
    for (const header of rejected) {
      fail(() => assertFieldName(header), "INVALID");
    }
    fail(() => assertFieldName(5 as unknown as string), "INVALID");
  });

  it("keeps identifiers strict", () => {
    fail(() => assertId(fipsHeader), "INVALID");
    fail(
      () =>
        createCodedCoverageSource(
          coverageRows,
          {
            ...coverageSchema,
            dimensions: [
              {
                field: fipsHeader,
                dimension: { id: "my space", name: "Space" },
                codelist: fips,
              },
            ],
          },
          snapshot,
        ),
      "INVALID",
    );
  });

  it("lists the members of a dataset whose code column has a spaced header", () => {
    const source = createCodedCoverageSource(
      coverageRows,
      coverageSchema,
      snapshot,
    );
    const plan = planCoverageQuery(coverageQuery, {
      sources: [describeCodedCoverageSource(source)],
    });
    const result = executeCoverageQuery(plan, [source]);
    expect(
      result.members.map((m) => m.coordinate.members.map((ref) => ref.code)),
    ).toEqual([["00000"], ["01001"]]);
    expect(result.members.map((m) => m.sourceCoordinateCount)).toEqual([1, 2]);
    expect(result.totalMembers).toBe(2);
  });

  it("accepts an empty table that still declares the spaced header", () => {
    const rows = Object.assign([] as Record<string, string>[], {
      columns: [fipsHeader],
    });
    const source = createCodedCoverageSource(rows, coverageSchema, snapshot);
    expect(source.coordinates).toEqual([]);
  });

  it("builds a native cube from spaced dimension and measure headers", () => {
    expect(() =>
      validateSemanticSchema(nativeSchema, [fipsHeader, shareHeader]),
    ).not.toThrow();
    const cube = createCube(
      [{ [fipsHeader]: "01001", [shareHeader]: "29.5" }],
      nativeSchema,
      snapshot,
    );
    expect(cube.observations).toHaveLength(1);
    expect(cube.observations[0].values["bachelors-share"].value).toBe(29.5);
  });

  it("still matches headers exactly and rejects duplicate fields", () => {
    fail(
      () =>
        createCodedCoverageSource(
          coverageRows,
          {
            ...coverageSchema,
            dimensions: [
              { field: "fips code", dimension: space, codelist: fips },
            ],
          },
          snapshot,
        ),
      "INVALID",
    );
    fail(
      () =>
        validateSemanticSchema({
          ...nativeSchema,
          dimensions: [
            nativeSchema.dimensions[0],
            {
              field: fipsHeader,
              dimension: { id: "other", name: "Other" },
              codelist: fips,
            },
          ],
        }),
      "DUPLICATE",
    );
  });
});
