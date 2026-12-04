import type { SemanticSchema } from "./types";
import { validateDimensionRepresentation } from "./temporal";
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
  UDC_LIMITS,
  UdcError,
} from "./limits";
export function validateSemanticSchema(
  schema: SemanticSchema,
  columns?: readonly string[],
): void {
  assertId(schema.id, "schema");
  assertId(schema.revision, "schema revision");
  if (!schema.dimensions.length || !schema.measures.length)
    throw new UdcError("INVALID", "A cube needs dimensions and measures");
  assertBound(
    schema.dimensions.length + schema.measures.length,
    UDC_LIMITS.columns,
    "mapped columns",
  );
  const fields = new Set<string>(),
    dims = new Set<string>(),
    measures = new Set<string>();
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
      : m.dimension,
  );
  for (const mapping of schema.measures) {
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
    if (!Number.isFinite(mapping.scale) || mapping.scale === 0)
      throw new UdcError("INVALID", "Invalid scale");
    if (measures.has(mapping.measure.id))
      throw new UdcError("DUPLICATE", "Duplicate measure");
    measures.add(mapping.measure.id);
    if (fields.has(mapping.field))
      throw new UdcError("DUPLICATE", "Duplicate field");
    fields.add(mapping.field);
  }
  if (columns) {
    assertBound(columns.length, UDC_LIMITS.columns, "input columns");
    if (new Set(columns).size !== columns.length)
      throw new UdcError("DUPLICATE", "Duplicate input column");
    for (const field of fields)
      if (!columns.includes(field))
        throw new UdcError("INVALID", "Missing mapped column");
  }
}
