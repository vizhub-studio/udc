import {
  numericMemberId,
  validateNumericRef,
  validateNumericDimension,
} from "./numeric-dimension";
import type { SourceCube, CanonicalCube } from "./types";
import type { Concordance } from "./types";
import { getCellKey, canonicalMember } from "./coordinate";
import { validatePeriod } from "./temporal";
import { assertBound, getUdcLimits, UdcError } from "./limits";
/** Strict translation; coordinate collisions are not implicit aggregation. */
export function canonicalizeCube(
  source: SourceCube,
  concordance?: Concordance,
): CanonicalCube {
  if (source.stage !== "source")
    throw new UdcError("INCOMPATIBLE", "Expected SourceCube");
  for (const dimension of source.dimensions)
    validateNumericDimension(dimension);
  const seen = new Set<string>();
  const observations = source.observations.map((observation) => {
    const mappingRevisions = new Set<string>();
    const members = observation.coordinate.members.map((ref) => {
      const axis = source.dimensions.find((d) => d.id === ref.dimensionId);
      if (ref.kind === "numeric") {
        validateNumericRef(ref);
        if (axis?.numericUnit !== ref.numeric.unit)
          throw new UdcError("INCOMPATIBLE", "Numeric unit mismatch");
        return canonicalMember(ref.dimensionId, numericMemberId(ref.value));
      }
      if (axis?.numericUnit !== undefined)
        throw new UdcError("INCOMPATIBLE", "Nonnumeric member on numeric axis");
      if (ref.kind === "temporal") {
        const grain = source.dimensions.find(
          (d) => d.id === ref.dimensionId,
        )?.temporalGranularity;
        if (grain !== ref.temporal.granularity)
          throw new UdcError("INCOMPATIBLE", "Temporal grain mismatch");
        validatePeriod(ref.period, ref.temporal.granularity);
        return canonicalMember(ref.dimensionId, ref.period);
      }
      if (
        source.dimensions.find((d) => d.id === ref.dimensionId)
          ?.temporalGranularity
      )
        throw new UdcError("INCOMPATIBLE", "Coded member on temporal axis");
      if (!concordance)
        throw new UdcError("UNRESOLVED", "Categorical concordance required");
      const result = concordance.resolve(ref);
      if (result.status !== "resolved")
        throw new UdcError(
          result.status === "conflict" ? "CONFLICT" : "UNRESOLVED",
          "Cannot canonicalize coordinate",
        );
      for (const revision of result.mappingRevisions)
        mappingRevisions.add(revision);
      if (result.member.dimensionId !== ref.dimensionId)
        throw new UdcError("INCOMPATIBLE", "Wrong canonical dimension");
      return result.member;
    });
    const coordinate = { members },
      cellKey = getCellKey(coordinate);
    if (seen.has(cellKey))
      throw new UdcError("CONFLICT", "Canonical coordinate collision");
    seen.add(cellKey);
    const values = Object.fromEntries(
      Object.entries(observation.values).map(([id, v]) => [
        id,
        {
          value: v.value,
          provenance: {
            ...v.provenance,
            ...(concordance
              ? { concordanceRevision: concordance.revision }
              : {}),
            mappingRevisions: [...mappingRevisions].sort(),
          },
        },
      ]),
    );
    return { coordinate, cellKey, values };
  });
  assertBound(
    observations.length,
    getUdcLimits().outputObservations,
    "canonical observations",
  );
  return {
    ...source,
    stage: "canonical",
    observations,
    concordanceRevisions: concordance ? [concordance.revision] : [],
  };
}
