import { describe, expect, it } from "vitest";
import {
  aggregateCube,
  canonicalMember,
  codedRef,
  createInMemoryProvider,
  describeQuerySource,
  executeQuery,
  getCellKey,
  getUdcLimits,
  planQuery,
  resolveUdcLimits,
  UDC_LIMITS,
  withUdcLimits,
  type CanonicalCube,
  type DataProvider,
  type QuerySpec,
  type UdcLimits,
} from "../src";

/** A canonical cube with `rows` distinct (space, time) coordinates. */
function cube(measureId: string, rows: number, datasetId = measureId) {
  const snapshot = { datasetId, revision: "v1" };
  return {
    stage: "canonical",
    dimensions: [
      { id: "space", name: "Space" },
      { id: "time", name: "Year" },
    ],
    measures: [
      { id: measureId, name: measureId, unit: "units", aggregation: "sum" },
    ],
    snapshots: [snapshot],
    schemaRevisions: ["schema-v1"],
    concordanceRevisions: ["concordance-v1"],
    observations: Array.from({ length: rows }, (_, i) => {
      const space = "s" + i;
      const coordinate = {
        members: [
          canonicalMember("space", space),
          canonicalMember("time", "2020"),
        ],
      };
      return {
        coordinate,
        cellKey: getCellKey(coordinate),
        values: {
          [measureId]: {
            value: i,
            provenance: {
              snapshot,
              sourceRow: i + 1,
              schemaId: "schema",
              schemaRevision: "v1",
              measureId,
              unit: "units",
              sourceCoordinate: {
                members: [
                  codedRef("space", "spaces", "v1", space),
                  codedRef("time", "years", "v1", "2020"),
                ],
              },
            },
          },
        },
      };
    }),
  } satisfies CanonicalCube as CanonicalCube;
}

const query: QuerySpec = {
  version: 1,
  dimensions: ["time"],
  measures: ["population"],
};
const plan = (cubes: readonly CanonicalCube[], q: QuerySpec = query) =>
  planQuery(q, { sources: cubes.map(describeQuerySource) });
const big = cube("population", UDC_LIMITS.rows + 1);
const larger = { rows: 20_000, outputObservations: 20_000 };

describe("host-supplied resource budgets", () => {
  it("defaults to UDC_LIMITS", () => {
    expect(getUdcLimits()).toBe(UDC_LIMITS);
    expect(resolveUdcLimits(undefined)).toBe(UDC_LIMITS);
    expect(resolveUdcLimits({ rows: 5 })).toEqual({ ...UDC_LIMITS, rows: 5 });
  });

  it("rejects unknown names and non-positive or fractional budgets", () => {
    for (const bad of [
      { rows: 0 },
      { rows: -1 },
      { rows: 1.5 },
      { rows: Number.NEGATIVE_INFINITY },
      { rows: Number.NaN },
      { rows: Number.MAX_SAFE_INTEGER + 1 },
      { rows: "10" },
      { nope: 1 },
      null,
      [],
    ])
      expect(() => resolveUdcLimits(bad as never)).toThrow(
        expect.objectContaining({ code: "INVALID" }),
      );
  });

  it("scopes synchronous work and restores budgets, even on error", () => {
    expect(() => aggregateCube(big, ["time"])).toThrow(
      expect.objectContaining({ code: "LIMIT" }),
    );
    const total = withUdcLimits(larger, () => aggregateCube(big, ["time"]));
    expect(total.observations).toHaveLength(1);
    expect(getUdcLimits()).toBe(UDC_LIMITS);
    expect(() =>
      withUdcLimits(larger, () => {
        throw new Error("boom");
      }),
    ).toThrow("boom");
    expect(getUdcLimits()).toBe(UDC_LIMITS);
  });

  it("nests scopes over the budgets in force", () => {
    withUdcLimits({ rows: 50 }, () => {
      withUdcLimits({ columns: 7 }, () => {
        expect(getUdcLimits().rows).toBe(50);
        expect(getUdcLimits().columns).toBe(7);
      });
      expect(getUdcLimits().columns).toBe(UDC_LIMITS.columns);
    });
  });

  it("refuses asynchronous callbacks, whose awaits would escape the scope", () => {
    expect(() => withUdcLimits(larger, async () => 1)).toThrow(
      expect.objectContaining({ code: "INVALID" }),
    );
    expect(() =>
      withUdcLimits(larger, () =>
        executeQuery(plan([big]), {
          provider: createInMemoryProvider([big]),
        }),
      ),
    ).toThrow(expect.objectContaining({ code: "INVALID" }));
    expect(getUdcLimits()).toBe(UDC_LIMITS);
  });

  it("executes a query over a larger source only with raised query budgets", async () => {
    const provider = createInMemoryProvider([big]);
    await expect(executeQuery(plan([big]), { provider })).rejects.toThrow(
      expect.objectContaining({ code: "LIMIT" }),
    );
    const result = await executeQuery(plan([big]), {
      provider,
      limits: larger,
    });
    const expected =
      ((big.observations.length - 1) * big.observations.length) / 2;
    expect(result.observations).toHaveLength(1);
    expect(result.observations[0].values.population?.value).toBe(expected);
    expect(getUdcLimits()).toBe(UDC_LIMITS);
  });

  it("plans and executes a query whose own limit exceeds a default", async () => {
    const q: QuerySpec = {
      version: 1,
      dimensions: ["space", "time"],
      measures: ["population"],
      limit: UDC_LIMITS.outputObservations + 1,
    };
    expect(() => plan([big], q)).toThrow(
      expect.objectContaining({ code: "LIMIT" }),
    );
    const p = withUdcLimits(larger, () => plan([big], q));
    const result = await executeQuery(p, {
      provider: createInMemoryProvider([big]),
      limits: larger,
    });
    expect(result.observations).toHaveLength(UDC_LIMITS.outputObservations + 1);
    await expect(
      executeQuery(p, { provider: createInMemoryProvider([big]) }),
    ).rejects.toThrow(expect.objectContaining({ code: "LIMIT" }));
  });

  it("can lower budgets for one query", async () => {
    const small = cube("population", 3);
    await expect(
      executeQuery(plan([small]), {
        provider: createInMemoryProvider([small]),
        limits: { rows: 2 },
      }),
    ).rejects.toThrow(expect.objectContaining({ code: "LIMIT" }));
  });

  it("keeps budgets isolated between concurrent queries", async () => {
    const inner = createInMemoryProvider([big]);
    const slow: DataProvider = {
      sources: inner.sources,
      async loadSource(request) {
        await new Promise((resolve) => setTimeout(resolve, 5));
        return inner.loadSource(request);
      },
    };
    const p = plan([big]);
    const [raised, standard] = await Promise.allSettled([
      executeQuery(p, { provider: slow, limits: larger }),
      executeQuery(p, { provider: slow }),
    ]);
    expect(raised.status).toBe("fulfilled");
    expect(standard).toMatchObject({
      status: "rejected",
      reason: { code: "LIMIT" },
    });
    expect(getUdcLimits()).toBe(UDC_LIMITS);
  });

  it("rejects invalid query budgets before any provider I/O", async () => {
    let loads = 0;
    const provider: DataProvider = {
      sources: [big].map(describeQuerySource),
      async loadSource() {
        loads++;
        return big;
      },
    };
    await expect(
      executeQuery(plan([big]), { provider, limits: { rows: 0 } }),
    ).rejects.toThrow(expect.objectContaining({ code: "INVALID" }));
    expect(loads).toBe(0);
  });
});

describe("catalog providers", () => {
  it("serve a catalog larger than one query's source budget, loading only planned sources", async () => {
    const population = cube("population", 5);
    const others = Array.from({ length: UDC_LIMITS.cubes + 50 }, (_, i) =>
      cube("measure-" + i, 2),
    );
    const catalog = createInMemoryProvider([population, ...others]);
    const loaded: string[] = [];
    const provider: DataProvider = {
      sources: catalog.sources,
      async loadSource(request) {
        loaded.push(request.source.snapshot.datasetId);
        return catalog.loadSource(request);
      },
    };
    const p = plan([population, ...others]);
    const result = await executeQuery(p, { provider });
    expect(loaded).toEqual(["population"]);
    expect(result.observations[0].values.population?.value).toBe(10);
    // The same provider serves the next query, too.
    const next = await executeQuery(
      plan([population, ...others], { ...query, measures: ["measure-3"] }),
      { provider },
    );
    expect(loaded).toEqual(["population", "measure-3"]);
    expect(next.observations[0].values["measure-3"]?.value).toBe(1);
  });

  it("still rejects a plan made against a different catalog", async () => {
    const population = cube("population", 5);
    const p = plan([population]);
    await expect(
      executeQuery(p, {
        provider: createInMemoryProvider([
          population,
          cube("population", 5, "population-alt"),
        ]),
      }),
    ).rejects.toThrow(expect.objectContaining({ code: "CONFLICT" }));
  });
});

describe("unbounded host-supplied resource budgets", () => {
  const unlimited = Object.fromEntries(
    Object.keys(UDC_LIMITS).map((key) => [key, Infinity]),
  ) as UdcLimits;

  it("accepts positive infinity for every resource budget independently", () => {
    for (const key of Object.keys(UDC_LIMITS) as (keyof UdcLimits)[]) {
      expect(resolveUdcLimits({ [key]: Infinity })).toEqual({
        ...UDC_LIMITS,
        [key]: Infinity,
      });
    }
    expect(resolveUdcLimits(unlimited)).toEqual(unlimited);
    expect(resolveUdcLimits(undefined)).toBe(UDC_LIMITS);
  });

  it("scopes unbounded synchronous aggregation and restores finite defaults", () => {
    expect(() => aggregateCube(big, ["time"])).toThrow(
      expect.objectContaining({ code: "LIMIT" }),
    );
    const result = withUdcLimits(unlimited, () => {
      expect(getUdcLimits()).toEqual(unlimited);
      withUdcLimits({ rows: 1 }, () => {
        expect(getUdcLimits().rows).toBe(1);
        expect(getUdcLimits().columns).toBe(Infinity);
      });
      expect(getUdcLimits()).toEqual(unlimited);
      return aggregateCube(big, ["time"]);
    });
    const expected =
      ((big.observations.length - 1) * big.observations.length) / 2;
    expect(result.observations).toHaveLength(1);
    expect(result.observations[0].values.population?.value).toBe(expected);
    expect(getUdcLimits()).toBe(UDC_LIMITS);
    expect(() =>
      withUdcLimits(unlimited, () => {
        throw new Error("boom");
      }),
    ).toThrow("boom");
    expect(getUdcLimits()).toBe(UDC_LIMITS);
  });

  it("plans and executes an unbounded query without truncating output", async () => {
    const q: QuerySpec = {
      ...query,
      dimensions: ["space", "time"],
    };
    const p = withUdcLimits(unlimited, () => plan([big], q));
    const result = await executeQuery(p, {
      provider: createInMemoryProvider([big]),
      limits: unlimited,
    });
    expect(result.observations).toHaveLength(big.observations.length);
    expect(
      result.observations
        .map((row) => row.values.population?.value)
        .sort((a, b) => Number(a) - Number(b)),
    ).toEqual(big.observations.map((row) => row.values.population?.value));
    expect(getUdcLimits()).toBe(UDC_LIMITS);
  });

  it("supports catalogs above the default ceiling without loading unrelated sources", async () => {
    const population = cube("population", 5);
    const cubes = [
      population,
      ...Array.from({ length: UDC_LIMITS.coverageDatasets }, (_, i) =>
        cube("measure-" + i, 1),
      ),
    ];
    expect(() => plan(cubes)).toThrow(
      expect.objectContaining({ code: "LIMIT" }),
    );
    const p = withUdcLimits(unlimited, () => plan(cubes));
    const inner = withUdcLimits(unlimited, () => createInMemoryProvider(cubes));
    const loaded: string[] = [];
    const provider: DataProvider = {
      sources: inner.sources,
      async loadSource(request) {
        loaded.push(request.source.snapshot.datasetId);
        return inner.loadSource(request);
      },
    };
    const result = await executeQuery(p, { provider, limits: unlimited });
    expect(loaded).toEqual(["population"]);
    expect(result.observations[0].values.population?.value).toBe(10);
    expect(getUdcLimits()).toBe(UDC_LIMITS);
  });

  it("isolates unbounded execution from concurrent default-budget execution", async () => {
    const inner = createInMemoryProvider([big]);
    const provider: DataProvider = {
      sources: inner.sources,
      async loadSource(request) {
        await new Promise((resolve) => setTimeout(resolve, 5));
        return inner.loadSource(request);
      },
    };
    const p = plan([big]);
    const [unbounded, standard] = await Promise.allSettled([
      executeQuery(p, { provider, limits: unlimited }),
      executeQuery(p, { provider }),
    ]);
    expect(unbounded.status).toBe("fulfilled");
    expect(standard).toMatchObject({
      status: "rejected",
      reason: { code: "LIMIT" },
    });
    expect(getUdcLimits()).toBe(UDC_LIMITS);
  });

  it("preserves catalog conflict checks under unbounded budgets", async () => {
    const population = cube("population", 5);
    const p = plan([population]);
    await expect(
      executeQuery(p, {
        provider: createInMemoryProvider([
          population,
          cube("population", 5, "population-alt"),
        ]),
        limits: unlimited,
      }),
    ).rejects.toThrow(expect.objectContaining({ code: "CONFLICT" }));
  });
});
