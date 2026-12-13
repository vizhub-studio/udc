import type { ResolvedCoverageMembers } from "./coverage-query";
import { memberIdentity } from "./coordinate";
import type {
  CanonicalGeographicDataset,
  GeographicMemberGeometry,
} from "./geographic-dataset";
import { assertBound, getUdcLimits, UdcError } from "./limits";
import type { Member } from "./types";

export interface GeographicMemberAssociation {
  geography: CanonicalGeographicDataset;
  collection: string;
  /** False when unmatched geometries cannot establish absence. */
  complete: boolean;
  /** One row per input member, in input order, with its geometries (if any). */
  members: readonly {
    member: Member;
    geometries: readonly GeographicMemberGeometry[];
  }[];
  /** Resolved geometries whose canonical member is not in the input. */
  unmatchedGeometries: readonly GeographicMemberGeometry[];
}

/**
 * Associate canonical members (for example from resolveCoverageMembers) with
 * the geometries of one collection. Members without geometry are preserved and
 * geometries without a member are reported, never dropped or guessed.
 */
export function associateGeographicMembers(
  input: readonly Member[] | ResolvedCoverageMembers,
  geography: CanonicalGeographicDataset,
  collection: string,
): GeographicMemberAssociation {
  const resolved = "complete" in input ? input : undefined;
  const members: readonly Member[] =
    "complete" in input ? input.members : input;
  const selected = geography.collections.find(
    (item) => item.collection === collection,
  );
  if (!selected) throw new UdcError("INVALID", "Unknown geometry collection");
  if (resolved && resolved.dimensionId !== selected.dimension.id)
    throw new UdcError("INCOMPATIBLE", "Coverage dimension mismatch");
  const byMember = new Map<string, GeographicMemberGeometry[]>();
  for (const geometry of selected.geometries) {
    const key = memberIdentity(geometry.member);
    let group = byMember.get(key);
    if (!group) byMember.set(key, (group = []));
    group.push(geometry);
  }
  const present = new Set<string>();
  let total = 0;
  const rows = members.map((member) => {
    if (member.dimensionId !== selected.dimension.id)
      throw new UdcError(
        "INCOMPATIBLE",
        "Member is not on the geographic dimension",
      );
    const key = memberIdentity(member);
    const geometries = byMember.get(key) ?? [];
    present.add(key);
    total += geometries.length;
    assertBound(
      total,
      getUdcLimits().coverageContributions,
      "geometry associations",
    );
    return { member, geometries };
  });
  return {
    geography,
    collection,
    complete: resolved?.complete ?? false,
    members: rows,
    unmatchedGeometries: selected.geometries.filter(
      (geometry) => !present.has(memberIdentity(geometry.member)),
    ),
  };
}
