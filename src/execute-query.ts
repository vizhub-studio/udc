import { numericValueFromId, compareNumericIds } from "./numeric-dimension";
import { aggregateCube } from "./aggregate-cube";
import { rollupTemporalCube } from "./axis-aggregate";
import { integrateManyCubes } from "./integrate-cubes";
import { calculateMeasures, diceCube, rollupCube } from "./olap";
import {
  drilldownCube,
  filterCube,
  topNCube,
  type AnalyticalCube,
} from "./advanced-olap";
import { getCellKey } from "./coordinate";
import {
  assertBound,
  getUdcLimits,
  resolveUdcLimits,
  UdcError,
  withUdcLimits,
} from "./limits";
import { describeQuerySource, planQuery } from "./plan-query";
import type {
  QueryInputs,
  QueryOrder,
  QueryPlan,
  QueryResult,
  QueryPlanSource,
  QuerySourceRequest,
} from "./query-types";
import type { AggregatedCube, CanonicalCube } from "./types";
import { planSourcePushdown } from "./pushdown";
import {
  checkComparability,
  QueryComparabilityError,
} from "./query-comparability";
import { validatePeriod } from "./temporal";
import type { SourcePushdownPlan } from "./query-types";

// Canonical object key order for JSON round-tripped plans and metadata.
function stableJson(value: unknown): string {
  return JSON.stringify(value, (_key, item: unknown) => {
    if (item && typeof item === "object" && !Array.isArray(item)) {
      const record = item as Record<string, unknown>;
      return Object.fromEntries(
        Object.keys(record)
          .sort()
          .map((key) => [key, record[key]]),
      );
    }
    return item;
  });
}

function projectSource(
  cube: CanonicalCube,
  selected: QueryPlanSource,
): CanonicalCube {
  const ids = new Set(selected.measureIds);
  const declared = new Set(cube.measures.map((m) => m.id));
  const axes = new Set(cube.dimensions.map((d) => d.id));
  const temporal = new Map(
    cube.dimensions.flatMap((d) =>
      d.temporalGranularity ? [[d.id, d.temporalGranularity] as const] : [],
    ),
  );
  const seen = new Set<string>();
  assertBound(
    cube.observations.length,
    getUdcLimits().rows,
    "query source rows",
  );
  return {
    ...cube,
    measures: cube.measures
      .filter((m) => ids.has(m.id))
      .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)),
    observations: cube.observations.map((row) => {
      if (getCellKey(row.coordinate) !== row.cellKey || seen.has(row.cellKey))
        throw new UdcError("INVALID", "Invalid or duplicate source coordinate");
      seen.add(row.cellKey);
      for (const member of row.coordinate.members) {
        const g = temporal.get(member.dimensionId);
        if (g) validatePeriod(member.id, g);
        if (
          cube.dimensions.some(
            (d) => d.id === member.dimensionId && d.numericUnit !== undefined,
          )
        )
          numericValueFromId(member.id);
      }
      const actual = row.coordinate.members.map((m) => m.dimensionId);
      if (
        actual.length !== axes.size ||
        new Set(actual).size !== axes.size ||
        row.coordinate.members.some(
          (m) => m.kind !== "canonical" || !axes.has(m.dimensionId),
        )
      )
        throw new UdcError("INCOMPATIBLE", "Invalid source coordinate grain");
      if (
        Object.keys(row.values).length !== declared.size ||
        Object.keys(row.values).some((id) => !declared.has(id))
      )
        throw new UdcError("INCOMPATIBLE", "Invalid source measure set");
      for (const id of ids) {
        const value = row.values[id];
        if (
          !value ||
          (value.value !== null && !Number.isFinite(value.value)) ||
          !value.provenance
        )
          throw new UdcError("INVALID", "Invalid source measure value");
      }
      return {
        ...row,
        values: Object.fromEntries(
          Object.entries(row.values).filter(([id]) => ids.has(id)),
        ),
      };
    }),
  };
}

/** Validate projected metadata against the original full catalog declaration. */
function subsetSource(
  cube: CanonicalCube,
  selected: QueryPlanSource,
  pushdown: SourcePushdownPlan,
): CanonicalCube {
  const expected = {
    ...selected.source,
    measures: selected.source.measures.filter((m) =>
      pushdown.measureIds.includes(m.id),
    ),
  };
  if (stableJson(describeQuerySource(cube)) !== stableJson(expected))
    throw new UdcError("CONFLICT", "Pushed subset metadata mismatch");
  const projected = projectSource(cube, selected);
  if (
    diceCube(projected, pushdown.filters).observations.length !==
    projected.observations.length
  )
    throw new UdcError("INVALID", "Pushed subset violates requested filters");
  return projected;
}

/** Validate structure and sufficient statistics, not remote data completeness. */
function validatePushedAggregate(
  cube: AggregatedCube,
  selected: QueryPlanSource,
  pushdown: SourcePushdownPlan,
): AggregatedCube {
  if (cube.stage !== "aggregated" || cube.hierarchyRollups !== undefined)
    throw new UdcError("INCOMPATIBLE", "Expected source-local aggregate");
  const dimensions = pushdown.aggregateDimensions!;
  const original = selected.source.measures.filter((m) =>
    pushdown.measureIds.includes(m.id),
  );
  const measures = original.map((m) =>
    m.aggregation === "count"
      ? {
          id: m.id + ":count",
          name: m.name + " (count)",
          unit: "observations",
          aggregation: "sum" as const,
        }
      : m,
  );
  const expected = {
    ...selected.source,
    dimensions: [...dimensions].sort(),
    measures: [...measures].sort((a, b) => compareKey(a.id, b.id)),
  };
  if (
    stableJson(
      describeQuerySource({ ...cube, stage: "canonical", observations: [] }),
    ) !== stableJson(expected)
  )
    throw new UdcError("CONFLICT", "Pushed aggregate metadata mismatch");
  assertBound(
    cube.observations.length,
    getUdcLimits().outputObservations,
    "aggregate rows",
  );
  const groups = new Set<string>();
  const sourceRows = new Set<number>();
  for (const row of cube.observations) {
    const members = row.coordinate.members;
    if (
      getCellKey(row.coordinate) !== row.cellKey ||
      groups.has(row.cellKey) ||
      members.length !== dimensions.length ||
      new Set(members.map((m) => m.dimensionId)).size !== dimensions.length ||
      members.some(
        (m) => m.kind !== "canonical" || !dimensions.includes(m.dimensionId),
      ) ||
      Object.keys(row.values).length !== measures.length
    )
      throw new UdcError(
        "INVALID",
        "Invalid pushed aggregate coordinate or measures",
      );
    groups.add(row.cellKey);
    // Every measure has lineage for the same original rows, including nulls.
    let groupRows: Set<number> | undefined;
    for (const [i, measure] of measures.entries()) {
      const raw = original[i];
      const value = row.values[measure.id];
      if (!value || !value.state || !Array.isArray(value.contributors))
        throw new UdcError(
          "INVALID",
          "Missing pushed aggregate state or lineage",
        );
      const { sum, count } = value.state;
      const contributors = value.contributors;
      assertBound(
        contributors.length,
        getUdcLimits().rows,
        "aggregate lineage",
      );
      if (
        !contributors.length ||
        !Number.isFinite(sum) ||
        !Number.isSafeInteger(count) ||
        count < 0 ||
        count > contributors.length ||
        (count === 0 && sum !== 0)
      )
        throw new UdcError("INVALID", "Invalid pushed accumulator");
      const isExtremum = raw.aggregation === "min" || raw.aggregation === "max";
      const extremum = value.state.extremum;
      if (
        isExtremum &&
        (sum !== 0 ||
          extremum === undefined ||
          (count === 0
            ? extremum !== null
            : typeof extremum !== "number" || !Number.isFinite(extremum)))
      )
        throw new UdcError("INVALID", "Invalid pushed extremum accumulator");
      const expectedValue =
        raw.aggregation === "count"
          ? sum
          : count === 0
            ? null
            : isExtremum
              ? extremum
              : raw.aggregation === "average"
                ? sum / count
                : sum;
      if (
        value.value !== expectedValue ||
        (raw.aggregation === "count" &&
          (count !== 1 ||
            !Number.isSafeInteger(sum) ||
            sum < 0 ||
            sum > contributors.length))
      )
        throw new UdcError(
          "INVALID",
          "Pushed value disagrees with accumulator",
        );
      const rows = new Set<number>();
      for (const p of contributors) {
        if (
          !p ||
          !Number.isSafeInteger(p.sourceRow) ||
          p.sourceRow < 1 ||
          rows.has(p.sourceRow) ||
          p.measureId !== raw.id ||
          p.unit !== raw.unit ||
          stableJson(p.snapshot) !== stableJson(selected.source.snapshot) ||
          !p.sourceCoordinate
        )
          throw new UdcError("INVALID", "Invalid pushed contributor lineage");
        rows.add(p.sourceRow);
      }
      if (groupRows) {
        if (
          rows.size !== groupRows.size ||
          [...rows].some((id) => !groupRows!.has(id))
        )
          throw new UdcError(
            "INVALID",
            "Pushed measures disagree on contributing rows",
          );
      } else {
        groupRows = rows;
        for (const id of rows) {
          if (sourceRows.has(id))
            throw new UdcError(
              "INVALID",
              "Pushed aggregate repeats source row",
            );
          sourceRows.add(id);
        }
        assertBound(
          sourceRows.size,
          getUdcLimits().rows,
          "aggregate source rows",
        );
      }
    }
  }
  return cube;
}

type Observation = AnalyticalCube["observations"][number];

function compareKey(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function compareObservations(
  a: Observation,
  b: Observation,
  orderBy: readonly QueryOrder[],
  numericAxes: ReadonlySet<string>,
): number {
  for (const order of orderBy) {
    const direction = order.direction === "asc" ? 1 : -1;
    if (order.kind === "dimension") {
      const left = a.coordinate.members.find(
        (m) => m.dimensionId === order.dimensionId,
      )!;
      const right = b.coordinate.members.find(
        (m) => m.dimensionId === order.dimensionId,
      )!;
      const comparison =
        (numericAxes.has(order.dimensionId)
          ? compareNumericIds(left.id, right.id)
          : compareKey(left.id, right.id)) * direction;
      if (comparison) return comparison;
    } else {
      const left = a.values[order.measureId]?.value;
      const right = b.values[order.measureId]?.value;
      // Numbers first, then explicit null, then absent, in either direction.
      const category = (value: number | null | undefined) =>
        value === undefined ? 2 : value === null ? 1 : 0;
      const missing = category(left) - category(right);
      if (missing) return missing;
      if (typeof left === "number" && typeof right === "number") {
        const comparison =
          (left < right ? -1 : left > right ? 1 : 0) * direction;
        if (comparison) return comparison;
      }
    }
  }
  return compareKey(a.cellKey, b.cellKey);
}

/** Execute only against the revision-pinned inputs in the validated plan. */
export async function executeQuery(
  plan: QueryPlan,
  inputs: QueryInputs,
): Promise<QueryResult> {
  if (!plan || plan.version !== 1 || !Array.isArray(plan.sources))
    throw new UdcError("INVALID", "Invalid query plan");
  const { provider, hierarchies } = inputs;
  // Resolve once, then apply to every synchronous phase. Budgets never leak
  // across the awaits below, so concurrent queries keep their own budgets.
  const limits = resolveUdcLimits(inputs.limits);
  const run = <T>(fn: () => T): T => withUdcLimits(limits, fn);
  // Validate against declared metadata before starting any provider I/O.
  // The provider may describe a whole authorized catalog: planning selects
  // the sources, the plan must match, and unselected sources are never loaded.
  const fresh = run(() =>
    planQuery(plan.query, {
      sources: provider.sources,
      hierarchies,
    }),
  );
  if (stableJson(fresh) !== stableJson(plan))
    throw new UdcError(
      "CONFLICT",
      "Query plan does not match supplied source revisions or steps",
    );

  const query = fresh.query;
  const sources: CanonicalCube[] = [];
  let pushedAggregate: AggregatedCube | undefined;
  let inputRows = 0;
  let inputValues = 0;
  const accountSource = (cube: CanonicalCube) => {
    inputRows += cube.observations.length;
    inputValues += cube.observations.length * cube.measures.length;
    assertBound(
      inputRows,
      getUdcLimits().integrationInputRows,
      "query input rows",
    );
    assertBound(
      inputValues,
      getUdcLimits().integrationInputValues,
      "query input values",
    );
  };
  // Preserve plan order. Only opt-in providers can return planned subsets.
  for (const selected of fresh.sources) {
    const request = JSON.parse(
      JSON.stringify({ ...selected, filters: query.filters ?? [] }),
    ) as QuerySourceRequest;
    const adapter = query.comparability ? undefined : provider.pushdown;
    if (adapter) {
      const pushdown = run(() =>
        planSourcePushdown(
          fresh,
          selected,
          adapter.capabilities(request.source),
        ),
      );
      if (pushdown) {
        // The provider cannot mutate the executor's expected operation.
        const result = await adapter.load(
          JSON.parse(JSON.stringify({ ...request, pushdown })),
        );
        const handled = run(() => {
          if (
            result.kind === "subset" &&
            pushdown.aggregateDimensions === undefined
          ) {
            accountSource(result.cube);
            sources.push(
              diceCube(
                subsetSource(result.cube, selected, pushdown),
                query.filters ?? [],
              ),
            );
            return true;
          }
          if (
            result.kind === "aggregate" &&
            pushdown.aggregateDimensions !== undefined
          ) {
            pushedAggregate = validatePushedAggregate(
              result.cube,
              selected,
              pushdown,
            );
            return true;
          }
          if (result.kind !== "unsupported")
            throw new UdcError(
              "INCOMPATIBLE",
              "Unexpected pushdown result kind",
            );
          return false;
        });
        if (handled) continue;
      }
    }
    const loaded = await provider.loadSource(request);
    run(() => acceptSource(loaded, selected));
  }
  return run(() => finish());

  function acceptSource(cube: CanonicalCube, selected: QueryPlanSource): void {
    if (stableJson(describeQuerySource(cube)) !== stableJson(selected.source))
      throw new UdcError(
        "CONFLICT",
        "Provider returned different source metadata",
      );
    accountSource(cube);
    const projected = diceCube(
      projectSource(cube, selected),
      query.filters ?? [],
    );
    sources.push({
      ...projected,
      observations: projected.observations.filter(
        (row) =>
          (query.numericRanges ?? []).every((range) => {
            const member = row.coordinate.members.find(
              (m) => m.dimensionId === range.dimensionId,
            );
            if (!member) return false;
            const value = numericValueFromId(member.id);
            return (
              (range.start === undefined ||
                (range.includeStart === false
                  ? value > range.start
                  : value >= range.start)) &&
              (range.end === undefined ||
                (range.includeEnd === false
                  ? value < range.end
                  : value <= range.end))
            );
          }) &&
          (query.temporalRanges ?? []).every((range) => {
            const id = row.coordinate.members.find(
              (m) => m.dimensionId === range.dimensionId,
            )?.id;
            return (
              id !== undefined &&
              (range.start === undefined ||
                (range.includeStart === false
                  ? id > range.start
                  : id >= range.start)) &&
              (range.end === undefined ||
                (range.includeEnd === false ? id < range.end : id <= range.end))
            );
          }),
      ),
    });
  }

  function finish(): QueryResult {
    const comparability = query.comparability
      ? checkComparability(query.comparability, sources)
      : undefined;
    if (
      query.comparability?.mode === "require" &&
      comparability?.some((item) => item.status !== "PASS")
    )
      throw new QueryComparabilityError(comparability);
    let cube: AnalyticalCube =
      pushedAggregate ??
      (sources.length === 1
        ? sources[0]
        : integrateManyCubes(sources, {
            join: query.join ?? "inner",
          }));
    if (query.aggregationOverrides?.length) {
      if (cube.stage !== "canonical")
        throw new UdcError(
          "INCOMPATIBLE",
          "Aggregation overrides require dense raw input",
        );
      const overrides = new Map(
        query.aggregationOverrides.map(
          (o) => [o.measureId, o.operator] as const,
        ),
      );
      // Source metadata was verified above; change only query-local measure definitions.
      cube = {
        ...cube,
        measures: cube.measures.map((m) => ({
          ...m,
          aggregation: overrides.get(m.id) ?? m.aggregation,
        })),
      };
    }
    if (query.drilldown) {
      if (cube.stage !== "canonical" && cube.stage !== "aggregated")
        throw new UdcError("INCOMPATIBLE", "Drill-down requires dense input");
      const { hierarchyKey, revision, parentMemberId } = query.drilldown;
      const hierarchy = hierarchies!.find(
        (h) => h.key === hierarchyKey && h.revision === revision,
      )!;
      cube = drilldownCube(cube, hierarchy, parentMemberId);
    }
    for (const rollup of query.rollups ?? []) {
      if (cube.stage !== "canonical" && cube.stage !== "aggregated")
        throw new UdcError("INCOMPATIBLE", "Rollup requires dense input");
      const hierarchy = hierarchies!.find(
        (h) => h.key === rollup.hierarchyKey && h.revision === rollup.revision,
      )!;
      cube = rollupCube(cube, hierarchy, rollup.targetMembers);
    }
    for (const rollup of query.temporalRollups ?? []) {
      if (cube.stage !== "canonical" && cube.stage !== "aggregated")
        throw new UdcError(
          "INCOMPATIBLE",
          "Calendar rollup requires dense input",
        );
      cube = rollupTemporalCube(cube, rollup.dimensionId, rollup.to);
    }
    if (!pushedAggregate && fresh.steps.includes("aggregate")) {
      if (cube.stage !== "canonical" && cube.stage !== "aggregated")
        throw new UdcError("INCOMPATIBLE", "Aggregation requires dense input");
      cube = aggregateCube(cube, query.dimensions, query.reductionOrder);
    }
    if (query.calculatedMeasures?.length)
      cube = calculateMeasures(cube, query.calculatedMeasures);
    if (query.measureFilter) cube = filterCube(cube, query.measureFilter);
    if (query.topN) cube = topNCube(cube, query.topN);
    const measures = query.measures.map((id) => {
      const measure = cube.measures.find((m) => m.id === id);
      if (!measure)
        throw new UdcError(
          "INCOMPATIBLE",
          "Missing planned output measure: " + id,
        );
      return measure;
    });
    const orderBy = query.orderBy ?? [];
    const numericAxes = new Set(
      cube.dimensions
        .filter((d) => d.numericUnit !== undefined)
        .map((d) => d.id),
    );
    const ordered = orderBy.length
      ? [...cube.observations].sort((a, b) =>
          compareObservations(a, b, orderBy, numericAxes),
        )
      : query.topN
        ? cube.observations
        : [...cube.observations].sort((a, b) =>
            compareKey(a.cellKey, b.cellKey),
          );
    const rows =
      query.limit === undefined ? ordered : ordered.slice(0, query.limit);
    return {
      stage: "query-result",
      ...(comparability ? { comparability } : {}),
      inputStage: cube.stage,
      dimensions: query.dimensions.map((id) =>
        cube.dimensions.find((d) => d.id === id)!,
      ),
      measures,
      observations: rows.map((row) => ({
        coordinate: {
          members: query.dimensions.map((id) =>
            row.coordinate.members.find((m) => m.dimensionId === id)!,
          ),
        },
        cellKey: row.cellKey,
        values: Object.fromEntries(
          query.measures
            .filter((id) => Object.hasOwn(row.values, id))
            .map((id) => [id, row.values[id]]),
        ),
        ...("presence" in row && row.presence
          ? { presence: row.presence }
          : {}),
      })),
      snapshots: cube.snapshots,
      schemaRevisions: cube.schemaRevisions,
      concordanceRevisions: cube.concordanceRevisions,
      ...("hierarchyRollups" in cube
        ? { hierarchyRollups: cube.hierarchyRollups }
        : {}),
      ...("join" in cube ? { join: cube.join } : {}),
      ...(cube.stage === "calculated"
        ? cube.definitions
          ? { definitions: cube.definitions }
          : { definition: cube.definition }
        : {}),
    };
  }
}
