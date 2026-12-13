import type {
  DatasetSnapshot,
  SemanticSchema,
  SourceCube,
  SourceFactTable,
  MeasureValue,
  SourceMemberRef,
} from "./types";
import { getCellKey } from "./coordinate";
import {
  compileConstantTemporalDimensions,
  sourceMember,
  type TemporalOptions,
} from "./temporal";
import { validateSemanticSchema } from "./semantic-schema";
import { compileMeasureQualifiers } from "./measure-qualifiers";
import { resolveObservationTime } from "./observation-time";
import { assertBound, assertId, getUdcLimits, UdcError } from "./limits";

const NUMERIC = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;
function numeric(
  input: unknown,
  scale: number,
  missingValueTokens: readonly string[] = [],
): number | null {
  if (input === "" || input === null || input === undefined) return null;
  if (typeof input === "string" && missingValueTokens.includes(input.trim()))
    return null;
  if (typeof input !== "string" || !NUMERIC.test(input.trim()))
    throw new UdcError("INVALID", "Invalid numeric value");
  const value = Number(input.trim()) * scale;
  if (!Number.isFinite(value))
    throw new UdcError("INVALID", "Non-finite measure value");
  return value;
}
/** No implicit field meaning, deduplication, or aggregation. */
function normalizeRows(
  rows: readonly Record<string, string>[],
  schema: SemanticSchema,
  snapshot: DatasetSnapshot,
  options: TemporalOptions,
  fact: boolean,
): Omit<SourceCube, "stage"> {
  if (!snapshot || typeof snapshot !== "object")
    throw new UdcError("INVALID", "Missing dataset snapshot");
  assertId(snapshot.datasetId, "dataset snapshot");
  for (const [name, value] of Object.entries(snapshot))
    if (value !== undefined) assertId(value, "snapshot " + name);
  assertBound(rows.length, getUdcLimits().rows, "input rows");
  const columns =
    "columns" in rows && Array.isArray(rows.columns)
      ? (rows.columns as string[])
      : Object.keys(rows[0] ?? {});
  validateSemanticSchema(schema, columns);
  const constants = compileConstantTemporalDimensions(
    schema.constantTemporalDimensions,
    schema.dimensions,
  );
  const compiled = compileMeasureQualifiers(schema);
  assertBound(
    rows.length * compiled.tuples.length,
    getUdcLimits().outputObservations,
    "normalized observations",
  );
  const seen = new Set<string>();
  const observations = rows.flatMap((row, index) => {
    if (!row || typeof row !== "object")
      throw new UdcError("INVALID", "Invalid tabular row");
    assertBound(
      Object.keys(row).length,
      getUdcLimits().columns,
      "input columns",
    );
    for (const mapping of [...schema.dimensions, ...schema.measures]) {
      if (!Object.prototype.hasOwnProperty.call(row, mapping.field))
        throw new UdcError("INVALID", "Mapped field missing from input row");
    }
    const members: SourceMemberRef[] = schema.dimensions.map((mapping) => {
      const code = row[mapping.field];
      if (typeof code !== "string" || !code.trim())
        throw new UdcError("INVALID", "Missing dimension code");
      return sourceMember(mapping, code, options);
    });
    for (const { member } of constants)
      members.push({ ...member, temporal: { ...member.temporal } });
    return compiled.tuples.map((tuple) => {
      const coordinate = { members: [...members, ...tuple.members] };
      const cellKey = getCellKey(coordinate);
      if (!fact && seen.has(cellKey))
        throw new UdcError("DUPLICATE", "Duplicate source coordinate");
      if (!fact) seen.add(cellKey);
      const entries: [string, MeasureValue][] = [];
      for (const {
        field,
        measure,
        scale,
        observationTime,
        missingValueTokens,
      } of tuple.fields) {
        entries.push([
          measure.id,
          {
            value: numeric(row[field], scale, missingValueTokens),
            provenance: {
              snapshot,
              sourceRow: index + 1,
              ...(compiled.qualified ? { sourceField: field } : {}),
              sourceCoordinate: coordinate,
              schemaId: schema.id,
              schemaRevision: schema.revision,
              measureId: measure.id,
              unit: measure.unit,
              ...(observationTime
                ? {
                    observationTime: resolveObservationTime(
                      observationTime,
                      row,
                      coordinate.members,
                    ),
                  }
                : {}),
            },
          },
        ]);
      }
      return { coordinate, cellKey, values: Object.fromEntries(entries) };
    });
  });
  return {
    dimensions: [
      ...schema.dimensions.map((x) =>
        x.temporal
          ? { ...x.dimension, temporalGranularity: x.temporal.granularity }
          : x.numeric
            ? { ...x.dimension, numericUnit: x.numeric.unit }
            : x.dimension,
      ),
      ...constants.map(({ dimension }) => dimension),
      ...compiled.dimensions,
    ],
    measures: compiled.measures,
    observations,
    snapshots: [snapshot],
    schemaRevisions: [schema.revision],
    concordanceRevisions: [],
  };
}

/** Strict cube coordinates remain unique. */
export function createCube(
  rows: readonly Record<string, string>[],
  schema: SemanticSchema,
  snapshot: DatasetSnapshot,
  options: TemporalOptions = {},
): SourceCube {
  if (schema?.factTable !== undefined)
    throw new UdcError("INVALID", "Fact schema requires createFactTable");
  return {
    stage: "source",
    ...normalizeRows(rows, schema, snapshot, options, false),
  };
}

/** Preserve physical source rows, including repeated dimension coordinates. */
export function createFactTable(
  rows: readonly Record<string, string>[],
  schema: SemanticSchema,
  snapshot: DatasetSnapshot,
  options: TemporalOptions = {},
): SourceFactTable {
  const declaration = schema?.factTable;
  if (!declaration)
    throw new UdcError("INVALID", "Missing fact table declaration");
  const normalized = normalizeRows(rows, schema, snapshot, options, true);
  const { observations, ...metadata } = normalized;
  return {
    ...metadata,
    stage: "source-fact",
    grain: declaration.grain,
    ...(declaration.coverage ? { coverage: declaration.coverage } : {}),
    rows: observations.map((observation, index) => ({
      ...observation,
      sourceRow: index + 1,
      attributes: Object.fromEntries(
        (declaration.attributes ?? []).map((field) => {
          const row = rows[index];
          if (
            !Object.prototype.hasOwnProperty.call(row, field) ||
            typeof row[field] !== "string"
          )
            throw new UdcError("INVALID", "Missing fact attribute");
          return [field, row[field]];
        }),
      ),
    })),
  };
}
