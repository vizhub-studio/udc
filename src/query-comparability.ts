import { UdcError } from "./limits";
import { normalizeInstant } from "./observation-time";
import type { ComparabilityEvidence, QueryComparability } from "./query-types";
import type { CanonicalCube, ObservationTime } from "./types";

/** A require-mode failure has the same evidence as the corresponding report. */
export class QueryComparabilityError extends UdcError {
  constructor(readonly evidence: readonly ComparabilityEvidence[]) {
    super(
      "INCOMPATIBLE",
      "Comparability requirements not met: " +
        evidence
          .filter((item) => item.status !== "PASS")
          .map((item) => `${item.criterion}=${item.status}`)
          .join(", "),
    );
    this.name = "QueryComparabilityError";
  }
}

const order = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

function timeSignature(time: ObservationTime | undefined): string | null {
  if (!time || time.referenceSystem !== "gregorian-utc") return null;
  try {
    if (time.kind === "instant")
      return JSON.stringify(["instant", normalizeInstant(time.at)]);
    if (time.kind === "interval") {
      const start = normalizeInstant(time.start);
      const end = normalizeInstant(time.end);
      return Date.parse(start) < Date.parse(end)
        ? JSON.stringify(["interval", start, end])
        : null;
    }
  } catch (error) {
    if (!(error instanceof UdcError)) throw error;
  }
  return null;
}

type Input = ComparabilityEvidence["inputs"][number] & {
  signature: string | null;
};

function valuesInput(
  base: Pick<Input, "datasetId" | "measureId">,
  values: readonly (string | null)[],
): Input {
  if (!values.length || values.includes(null))
    return { ...base, distinctCount: null, signature: null };
  const distinct = [...new Set(values as readonly string[])].sort(order);
  return {
    ...base,
    distinctCount: distinct.length,
    signature: JSON.stringify(distinct),
  };
}

function memberId(
  row: CanonicalCube["observations"][number],
  axis: string | undefined,
): string | null {
  return (
    row.coordinate.members.find((member) => member.dimensionId === axis)?.id ??
    null
  );
}

/** Compare only selected, dimension-filtered base-measure inputs, before joins. */
export function checkComparability(
  options: QueryComparability,
  sources: readonly CanonicalCube[],
): readonly ComparabilityEvidence[] {
  const axis = options.geographyDimensionId;
  return [...options.criteria].sort(order).map((criterion) => {
    const inputs: Input[] = [];
    for (const source of sources) {
      const datasetId = source.snapshots[0].datasetId;
      if (criterion === "geographic-grain") {
        const value =
          source.dimensions.find((d) => d.id === axis)?.geographicGrain ?? null;
        inputs.push({ datasetId, value, signature: value });
      } else if (criterion === "canonical-members") {
        inputs.push(
          valuesInput(
            { datasetId },
            source.observations.map((row) => memberId(row, axis)),
          ),
        );
      } else {
        for (const measure of source.measures) {
          const base = { datasetId, measureId: measure.id };
          if (criterion === "observation-period") {
            inputs.push(
              valuesInput(
                base,
                source.observations.map((row) => {
                  const time = timeSignature(
                    row.values[measure.id]?.provenance.observationTime,
                  );
                  if (time === null || axis === undefined) return time;
                  const member = memberId(row, axis);
                  return member === null
                    ? null
                    : JSON.stringify([member, time]);
                }),
              ),
            );
          } else {
            const value =
              (criterion === "measure-unit"
                ? measure.unit
                : measure.comparisonConcept) ?? null;
            inputs.push({ ...base, value, signature: value });
          }
        }
      }
    }
    inputs.sort(
      (a, b) =>
        order(a.datasetId, b.datasetId) ||
        order(a.measureId ?? "", b.measureId ?? ""),
    );
    const reason =
      sources.length < 2
        ? "needs-multiple-sources"
        : inputs.some((item) => item.signature === null)
          ? "missing-evidence"
          : new Set(inputs.map((item) => item.signature)).size > 1
            ? "different"
            : "equal";
    return {
      criterion,
      status:
        reason === "equal"
          ? "PASS"
          : reason === "different"
            ? "MISMATCH"
            : "UNKNOWN",
      reason,
      inputs: inputs.map(({ datasetId, measureId, value, distinctCount }) => ({
        datasetId,
        ...(measureId !== undefined ? { measureId } : {}),
        ...(value !== undefined ? { value } : {}),
        ...(distinctCount !== undefined ? { distinctCount } : {}),
      })),
    };
  });
}
