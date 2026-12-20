import { describe, expect, it, vi } from "vitest";
import {
  canonicalMember,
  codedRef,
  createInMemoryProvider,
  describeQuerySource,
  executeQuery,
  getCellKey,
  planQuery,
  QueryComparabilityError,
  validateQuery,
  type AggregationOperator,
  type CanonicalCube,
  type ComparabilityCriterion,
  type ObservationTime,
  type QuerySpec,
} from "../src";

type Row = readonly [string, string, number | null];
const populationRows: readonly Row[] = [
  ["a", "2020", 10],
  ["b", "2020", 30],
  ["c", "2020", 90],
  ["a", "2021", 20],
  ["b", "2021", null],
];
function source(
  id: string,
  rows: readonly Row[] = populationRows,
  datasetId = id,
  aggregation: AggregationOperator = "sum",
): CanonicalCube {
  const snapshot = { datasetId, revision: "v1" };
  return {
    stage: "canonical",
    dimensions: [
      { id: "space", name: "Space" },
      { id: "time", name: "Year" },
    ],
    measures: [{ id, name: id, unit: "units", aggregation }],
    snapshots: [snapshot],
    schemaRevisions: ["schema-v1"],
    concordanceRevisions: ["concordance-v1"],
    observations: rows.map(([country, year, value], i) => {
      const coordinate = {
        members: [
          canonicalMember("space", country),
          canonicalMember("time", year),
        ],
      };
      return {
        coordinate,
        cellKey: getCellKey(coordinate),
        values: {
          [id]: {
            value,
            provenance: {
              snapshot,
              sourceRow: i + 1,
              schemaId: "schema",
              schemaRevision: "v1",
              measureId: id,
              unit: "units",
              sourceCoordinate: {
                members: [
                  codedRef("space", "countries", "v1", country),
                  codedRef("time", "years", "v1", year),
                ],
              },
            },
          },
        },
      };
    }),
  };
}

const educationPeriod: ObservationTime = {
  kind: "interval",
  start: "2018-01-01T00:00:00Z",
  end: "2023-01-01T00:00:00Z",
  referenceSystem: "gregorian-utc",
};
const jobsPeriod: ObservationTime = {
  kind: "interval",
  start: "2016-08-01T00:00:00Z",
  end: "2016-09-01T00:00:00Z",
  referenceSystem: "gregorian-utc",
};

function county(
  id: string,
  options: {
    codes?: string[];
    grain?: string | null;
    period?: ObservationTime | null;
    unit?: string;
    concept?: string | null;
  } = {},
): CanonicalCube {
  const cube = source(
    id,
    (options.codes ?? ["01001", "01003"]).map((code) => [
      code,
      "label-not-time",
      4,
    ]),
  );
  const grain = options.grain === undefined ? "us-county" : options.grain;
  const period =
    options.period === undefined ? educationPeriod : options.period;
  const concept =
    options.concept === undefined ? "share-of-adults" : options.concept;
  const unit = options.unit ?? "%";
  return {
    ...cube,
    dimensions: cube.dimensions.map((d) =>
      d.id === "space" && grain !== null ? { ...d, geographicGrain: grain } : d,
    ),
    measures: cube.measures.map((m) => ({
      ...m,
      unit,
      ...(concept === null ? {} : { comparisonConcept: concept }),
    })),
    observations: cube.observations.map((row) => ({
      ...row,
      values: {
        [id]: {
          ...row.values[id],
          provenance: {
            ...row.values[id].provenance,
            unit,
            ...(period === null ? {} : { observationTime: period }),
          },
        },
      },
    })),
  };
}

const query: QuerySpec = {
  version: 1,
  dimensions: ["space", "time"],
  measures: ["education", "jobs"],
};
const education = county("education");
function spec(
  mode: "report" | "require",
  ...criteria: ComparabilityCriterion[]
): QuerySpec {
  return {
    ...query,
    comparability: { mode, criteria, geographyDimensionId: "space" },
  };
}
function execute(q: QuerySpec, cubes: readonly CanonicalCube[]) {
  const provider = createInMemoryProvider(cubes);
  return executeQuery(planQuery(q, { sources: provider.sources }), {
    provider,
  });
}

describe("native compare criteria", () => {
  it.each([
    null,
    true,
    {},
    { mode: "reason", criteria: ["measure-unit"] },
    { mode: "report", criteria: [] },
    { mode: "report", criteria: ["unknown"] },
    { mode: "require", criteria: ["measure-unit", "measure-unit"] },
    { mode: "report", criteria: ["geographic-grain"] },
    { mode: "report", criteria: ["measure-unit"], extra: true },
  ])("rejects malformed JSON option %j", (comparability) => {
    expect(() => validateQuery({ ...query, comparability })).toThrow();
  });

  it("omission preserves query results and native failures", async () => {
    const jobs = county("jobs", { period: jobsPeriod });
    const baseline = await execute(query, [education, jobs]);
    expect(baseline).not.toHaveProperty("comparability");
    expect(baseline.observations).toHaveLength(2);
    const report = await execute(spec("report", "observation-period"), [
      education,
      jobs,
    ]);
    const { comparability, ...rest } = report;
    expect(rest).toEqual(baseline);
    expect(comparability?.[0].status).toBe("MISMATCH");
    expect(() =>
      planQuery(query, { sources: [describeQuerySource(education)] }),
    ).toThrow();
  });

  it.each([
    ["geographic-grain", { grain: "us-state" }, { grain: null }],
    ["canonical-members", { codes: ["02001"] }, { codes: [] }],
    ["observation-period", { period: jobsPeriod }, { period: null }],
    ["measure-unit", { unit: "people" }, null],
    ["measure-concept", { concept: "unemployment-rate" }, { concept: null }],
  ] as const)(
    "%s report and require honor only requested evidence",
    async (criterion, bad, missing) => {
      const pass = await execute(spec("require", criterion), [
        education,
        county("jobs"),
      ]);
      expect(pass.comparability?.[0].status).toBe("PASS");
      const mismatchOptions = {
        ...bad,
        ...("codes" in bad ? { codes: [...bad.codes] } : {}),
      };
      const different = [
        education,
        county("jobs", mismatchOptions as Parameters<typeof county>[1]),
      ] as const;
      const q =
        criterion === "canonical-members" ? ({ join: "full" } as const) : {};
      expect(
        (await execute({ ...spec("report", criterion), ...q }, different))
          .comparability?.[0].status,
      ).toBe("MISMATCH");
      await expect(
        execute({ ...spec("require", criterion), ...q }, different),
      ).rejects.toMatchObject({
        code: "INCOMPATIBLE",
        evidence: [expect.objectContaining({ criterion, status: "MISMATCH" })],
      });
      if (missing !== null) {
        const absent = [
          education,
          county("jobs", missing as Parameters<typeof county>[1]),
        ] as const;
        expect(
          (await execute({ ...spec("report", criterion), ...q }, absent))
            .comparability?.[0].status,
        ).toBe("UNKNOWN");
        await expect(
          execute({ ...spec("require", criterion), ...q }, absent),
        ).rejects.toBeInstanceOf(QueryComparabilityError);
      }
    },
  );

  it("keeps ordered evidence identical when inputs and criteria are reversed", async () => {
    const jobs = county("jobs", { period: jobsPeriod, concept: null });
    const criteria = [
      "observation-period",
      "canonical-members",
      "measure-concept",
    ] as const;
    const a = await execute(spec("report", ...criteria), [education, jobs]);
    const b = await execute(spec("report", ...[...criteria].reverse()), [
      jobs,
      education,
    ]);
    expect(a.comparability).toEqual(b.comparability);
    expect(a.comparability?.map((e) => e.status)).toEqual([
      "PASS",
      "UNKNOWN",
      "MISMATCH",
    ]);
  });

  it("compares dimension-filtered members before the join/limit", async () => {
    const jobs = county("jobs", { codes: ["01001", "02001"] });
    const q = spec("require", "canonical-members");
    await expect(
      execute({ ...q, limit: 1 }, [education, jobs]),
    ).rejects.toBeInstanceOf(QueryComparabilityError);
    const got = await execute(
      { ...q, filters: [{ dimensionId: "space", memberIds: ["01001"] }] },
      [education, jobs],
    );
    expect(got.comparability?.[0].status).toBe("PASS");
  });

  it("checks source dependencies of calculated results", async () => {
    const q: QuerySpec = {
      ...spec("require", "observation-period"),
      measures: ["ratio"],
      calculatedMeasures: [
        {
          id: "ratio",
          name: "Ratio",
          unit: "1",
          expression: {
            kind: "binary",
            operator: "/",
            left: { kind: "measure", measureId: "education" },
            right: { kind: "measure", measureId: "jobs" },
          },
        },
      ],
    };
    await expect(
      execute(q, [education, county("jobs", { period: jobsPeriod })]),
    ).rejects.toBeInstanceOf(QueryComparabilityError);
  });

  it("rejects strict plan reuse and does not call opt-in pushdown", async () => {
    const provider = createInMemoryProvider([
      education,
      county("jobs", { period: jobsPeriod }),
    ]);
    const capabilities = vi.fn(() => ({ project: true }));
    const load = vi.fn(async () => ({ kind: "unsupported" }) as const);
    const options = {
      provider: { ...provider, pushdown: { capabilities, load } },
    };
    const q = spec("require", "observation-period");
    const plan = planQuery(q, { sources: provider.sources });
    await expect(
      executeQuery(JSON.parse(JSON.stringify(plan)), options),
    ).rejects.toBeInstanceOf(QueryComparabilityError);
    await expect(
      executeQuery({ ...plan, steps: [] }, options),
    ).rejects.toMatchObject({ code: "CONFLICT" });
    expect(capabilities).not.toHaveBeenCalled();
    expect(load).not.toHaveBeenCalled();
    await executeQuery(
      planQuery(query, { sources: provider.sources }),
      options,
    );
    expect(capabilities).toHaveBeenCalled();
  });

  it("marks a single selected source as unknown, even when metadata exists", async () => {
    const q = { ...spec("report", "measure-unit"), measures: ["education"] };
    const r = await execute(q, [education, county("jobs")]);
    expect(r.comparability?.[0]).toMatchObject({
      status: "UNKNOWN",
      reason: "needs-multiple-sources",
    });
  });
});
