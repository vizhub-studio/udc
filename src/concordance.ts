import type {
  CodeMapping,
  Concordance,
  CodedMemberRef,
  Member,
  Resolution,
} from "./types";
import { canonicalMember, memberIdentity } from "./coordinate";
import { identityDigest } from "./identity-digest";
import { assertId, UdcError } from "./limits";

export interface ConcordanceContext {
  revision: string;
  at?: string;
  /** Opt in to namespace-qualified identities for codes without an exact anchor. */
  unmapped?: "identity";
}

const derivedPrefix = "udc-code-v1:";

/** Stable singleton identity; a reviewed equivalence may replace it. */
export function derivedCanonicalMember(ref: CodedMemberRef): Member {
  if (ref.kind !== "coded")
    throw new UdcError("INVALID", "Expected coded member");
  return canonicalMember(
    ref.dimensionId,
    derivedPrefix + identityDigest(memberIdentity(ref)),
  );
}

function identityResolution(
  dimensionId: string,
  key: string,
  mappingRevisions: string[],
): Resolution {
  return {
    status: "resolved",
    member: canonicalMember(dimensionId, derivedPrefix + identityDigest(key)),
    mappingRevisions,
  };
}
const isoDate = (x: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(x)) return false;
  const timestamp = Date.parse(x + "T00:00:00Z");
  return (
    Number.isFinite(timestamp) &&
    new Date(timestamp).toISOString().slice(0, 10) === x
  );
};
/** Deterministic exact-equivalence closure; unverified/fuzzy edges do not union. */
export function resolveConcordance(
  mappings: readonly CodeMapping[],
  context: ConcordanceContext,
): Concordance {
  assertId(context.revision, "concordance revision");
  if (context.unmapped !== undefined && context.unmapped !== "identity")
    throw new UdcError("INVALID", "Invalid unmapped policy");
  const derive = context.unmapped === "identity";
  if (context.at && !isoDate(context.at))
    throw new UdcError("INVALID", "Invalid effective date");
  const parent = new Map<string, string>();
  const anchor = new Map<string, Member[]>();
  const revisions = new Map<string, Set<string>>();
  const conflicted = new Set<string>();
  const find = (key: string): string => {
    if (!parent.has(key)) parent.set(key, key);
    const p = parent.get(key)!;
    if (p !== key) parent.set(key, find(p));
    return parent.get(key)!;
  };
  const merge = (a: string, b: string) => {
    const x = find(a),
      y = find(b);
    if (x === y) return;
    const first = x < y ? x : y,
      second = x < y ? y : x;
    parent.set(second, first);
    anchor.set(first, [
      ...(anchor.get(first) ?? []),
      ...(anchor.get(second) ?? []),
    ]);
    revisions.set(
      first,
      new Set([
        ...(revisions.get(first) ?? []),
        ...(revisions.get(second) ?? []),
      ]),
    );
    if (conflicted.has(second) || conflicted.has(first)) conflicted.add(first);
  };
  // Stable ordering ensures union and diagnostics are independent of fixture order.
  const sorted = [...mappings].sort((a, b) => {
    const left = JSON.stringify(a),
      right = JSON.stringify(b);
    return left < right ? -1 : left > right ? 1 : 0;
  });
  for (const mapping of sorted) {
    const source = memberIdentity(mapping.source);
    assertId(mapping.revision, "mapping revision");
    if (!mapping.provenance.trim())
      throw new UdcError("INVALID", "Missing mapping provenance");
    if ((mapping.target ? 1 : 0) + (mapping.canonical ? 1 : 0) !== 1)
      throw new UdcError("INVALID", "Mapping must have one target");
    if (
      mapping.target &&
      mapping.target.dimensionId !== mapping.source.dimensionId
    )
      throw new UdcError("INCOMPATIBLE", "Cross-dimension mapping");
    if (
      mapping.canonical &&
      mapping.canonical.dimensionId !== mapping.source.dimensionId
    )
      throw new UdcError(
        "INCOMPATIBLE",
        "Cross-dimension canonical assignment",
      );
    if (mapping.target) memberIdentity(mapping.target);
    if (mapping.canonical) {
      memberIdentity(mapping.canonical);
      if (derive && mapping.canonical.id.startsWith(derivedPrefix))
        throw new UdcError("INVALID", "Reserved derived member namespace");
    }
    if (
      (mapping.effectiveFrom && !isoDate(mapping.effectiveFrom)) ||
      (mapping.effectiveTo && !isoDate(mapping.effectiveTo))
    )
      throw new UdcError("INVALID", "Invalid effective bounds");
    if (
      mapping.effectiveFrom &&
      mapping.effectiveTo &&
      mapping.effectiveFrom > mapping.effectiveTo
    )
      throw new UdcError("INCOMPATIBLE", "Inverted effective bounds");
    if (!mapping.verified || mapping.relationship !== "exact") continue;
    if (mapping.effectiveFrom || mapping.effectiveTo) {
      if (!context.at) {
        conflicted.add(find(source));
        if (derive && mapping.target)
          conflicted.add(find(memberIdentity(mapping.target)));
        continue;
      }
      if (
        (mapping.effectiveFrom && context.at < mapping.effectiveFrom) ||
        (mapping.effectiveTo && context.at > mapping.effectiveTo)
      )
        continue;
    }
    find(source);
    if (mapping.target) merge(source, memberIdentity(mapping.target));
    const root = find(source);
    if (mapping.canonical)
      anchor.set(root, [...(anchor.get(root) ?? []), mapping.canonical]);
    revisions.set(
      root,
      new Set([...(revisions.get(root) ?? []), mapping.revision]),
    );
  }
  // Build a snapshot of all roots. Never let path compression mutate resolution results.
  const resolutions = new Map<string, Resolution>();
  for (const key of parent.keys()) {
    const root = find(key);
    const ids = new Map(
      (anchor.get(root) ?? []).map((m) => [memberIdentity(m), m]),
    );
    const resolution: Resolution = conflicted.has(root)
      ? { status: "conflict", reason: "Ambiguous mapping scope" }
      : ids.size > 1
        ? { status: "conflict", reason: "Conflicting canonical assignments" }
        : ids.size === 0
          ? derive
            ? identityResolution(
                (JSON.parse(root) as string[])[1],
                root,
                [...(revisions.get(root) ?? [])].sort(),
              )
            : { status: "unresolved", reason: "No canonical member assignment" }
          : {
              status: "resolved",
              member: [...ids.values()][0],
              mappingRevisions: [...(revisions.get(root) ?? [])].sort(),
            };
    resolutions.set(key, resolution);
  }
  return {
    revision: context.revision,
    resolve(ref: CodedMemberRef): Resolution {
      const key = memberIdentity(ref);
      return (
        resolutions.get(key) ??
        (derive
          ? identityResolution(ref.dimensionId, key, [])
          : { status: "unresolved", reason: "No verified exact mapping" })
      );
    },
  };
}
