import type { SemanticSchema } from "./types";
import { compileMeasureQualifiers } from "./measure-qualifiers";
import {
  compileConstantTemporalDimensions,
  validateDimensionRepresentation,
} from "./temporal";
import {
  observationTimeFields,
  validateMeasureSemantics,
  validateObservationMapping,
} from "./observation-time";
import {
  assertBound,
  assertFieldName,
  assertId,
  assertUnit,
  getUdcLimits,
  UdcError,
} from "./limits";
export function validateSemanticSchema(
  schema: SemanticSchema,
  columns?: readonly string[],
): void {
  assertId(schema.id, "schema");
  assertId(schema.revision, "schema revision");
  if (
    !schema.measures.length ||
    (!schema.dimensions.length &&
      !schema.constantTemporalDimensions?.length &&
      !schema.measures.some((m) => m.qualifiers?.length))
  )
    throw new UdcError("INVALID", "A cube needs dimensions and measures");
  assertBound(
    schema.dimensions.length +
      (schema.constantTemporalDimensions?.length ?? 0) +
      schema.measures.length,
    getUdcLimits().columns,
    "mapped columns",
  );
  const fields = new Set<string>(),
    dims = new Set<string>();
  for (const mapping of schema.dimensions) {
    assertFieldName(mapping.field, "field");
    assertId(mapping.dimension.id, "dimension");
    validateDimensionRepresentation(mapping);
    if (!mapping.dimension.name.trim())
      throw new UdcError("INVALID", "Empty dimension name");
    if (dims.has(mapping.dimension.id))
      throw new UdcError("DUPLICATE", "Duplicate dimension");
    dims.add(mapping.dimension.id);
    if (fields.has(mapping.field))
      throw new UdcError("DUPLICATE", "Duplicate field");
    fields.add(mapping.field);
  }
  const dimensions = schema.dimensions.map((m) =>
    m.temporal
      ? { ...m.dimension, temporalGranularity: m.temporal.granularity }
      : m.numeric
        ? { ...m.dimension, numericUnit: m.numeric.unit }
        : m.dimension,
  );
  const constants = compileConstantTemporalDimensions(
    schema.constantTemporalDimensions,
    schema.dimensions,
  );
  const compiled = compileMeasureQualifiers(schema);
  for (const { dimension } of constants)
    if (compiled.dimensions.some((d) => d.id === dimension.id))
      throw new UdcError("DUPLICATE", "Duplicate dimension");
  dimensions.push(
    ...constants.map(({ dimension }) => dimension),
    ...compiled.dimensions,
  );
  for (const measure of compiled.measures)
    validateMeasureSemantics(measure, dimensions);
  for (const mapping of schema.measures) {
    // Validate the raw definition as well; normalization cannot hide invalid metadata.
    validateMeasureSemantics(mapping.measure, dimensions);
    if (mapping.observationTime) {
      validateObservationMapping(mapping.measure, mapping.observationTime);
      const timingFields = observationTimeFields(
        mapping.observationTime,
        dimensions,
      );
      if (columns && timingFields.some((field) => !columns.includes(field)))
        throw new UdcError("INVALID", "Missing observation time column");
    }
    assertFieldName(mapping.field, "field");
    assertId(mapping.measure.id, "measure");
    assertUnit(mapping.measure.unit, "unit");
    if (
      !["sum", "count", "average", "none", "min", "max"].includes(
        mapping.measure.aggregation,
      )
    )
      throw new UdcError("INVALID", "Invalid or missing aggregation operator");
    if (!mapping.measure.name.trim())
      throw new UdcError("INVALID", "Empty measure name");
    const tokens = mapping.missingValueTokens;
    if (tokens !== undefined) {
      if (!Array.isArray(tokens) || tokens.length > 32)
        throw new UdcError("INVALID", "Invalid missing-value tokens");
      const seen = new Set<string>();
      for (const token of tokens) {
        if (
          typeof token !== "string" ||
          !token ||
          token !== token.trim() ||
          token.length > 128 ||
          Number.isFinite(Number(token)) ||
          seen.has(token)
        )
          throw new UdcError("INVALID", "Invalid missing-value token");
        seen.add(token);
      }
    }
    if (!Number.isFinite(mapping.scale) || mapping.scale === 0)
      throw new UdcError("INVALID", "Invalid scale");
    if (fields.has(mapping.field))
      throw new UdcError("DUPLICATE", "Duplicate field");
    fields.add(mapping.field);
  }
  if (columns) {
    assertBound(columns.length, getUdcLimits().columns, "input columns");
    if (new Set(columns).size !== columns.length)
      throw new UdcError("DUPLICATE", "Duplicate input column");
    for (const field of fields)
      if (!columns.includes(field))
        throw new UdcError("INVALID", "Missing mapped column");
  }
}
