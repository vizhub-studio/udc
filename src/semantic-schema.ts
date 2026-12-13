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
  if (schema.factTable !== undefined) {
    const fact = schema.factTable;
    if (!fact || typeof fact.grain !== "string" || !fact.grain.trim())
      throw new UdcError("INVALID", "Missing fact row grain");
    if (compiled.tuples.length !== 1 || compiled.qualified)
      throw new UdcError(
        "INVALID",
        "Fact tables require one unqualified tuple per row",
      );
    if (fact.attributes !== undefined && !Array.isArray(fact.attributes))
      throw new UdcError("INVALID", "Invalid fact attributes");
    for (const field of fact.attributes ?? []) {
      assertFieldName(field, "attribute");
      if (fields.has(field))
        throw new UdcError("DUPLICATE", "Duplicate fact field");
      fields.add(field);
    }
    assertBound(
      fields.size + (schema.constantTemporalDimensions?.length ?? 0),
      getUdcLimits().columns,
      "mapped columns",
    );
    const coverage = fact.coverage;
    if (coverage !== undefined) {
      if (!coverage || typeof coverage !== "object" || Array.isArray(coverage))
        throw new UdcError("INVALID", "Invalid fact coverage");
      const years = coverage.years;
      if (
        years !== undefined &&
        (!years ||
          !Number.isInteger(years.start) ||
          !Number.isInteger(years.end) ||
          years.start < 1 ||
          years.end > 9999 ||
          years.start > years.end)
      )
        throw new UdcError("INVALID", "Invalid coverage years");
      if (
        coverage.geographicArea !== undefined &&
        (typeof coverage.geographicArea !== "string" ||
          !coverage.geographicArea.trim())
      )
        throw new UdcError("INVALID", "Invalid geographic coverage");
    }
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
