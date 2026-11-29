import { memberIdentity } from "./coordinate";
import type {
  CanonicalGeographicDataset,
  GeographicMemberGeometry,
} from "./geographic-dataset";
import { assertBound, UDC_LIMITS, UdcError } from "./limits";
import type { Member } from "./types";

export interface GeographicMemberAssociation {
  geography: CanonicalGeographicDataset;
  collection: string;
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
  members: readonly Member[],
  geography: CanonicalGeographicDataset,
  collection: string,
): GeographicMemberAssociation {
  const selected = geography.collections.find(
    (item) => item.collection === collection,
  );
  if (!selected) throw new UdcError("INVALID", "Unknown geometry collection");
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
      UDC_LIMITS.coverageContributions,
      "geometry associations",
    );
    return { member, geometries };
  });
  return {
    geography,
    collection,
    members: rows,
    unmatchedGeometries: selected.geometries.filter(
      (geometry) => !present.has(memberIdentity(geometry.member)),
    ),
  };
}
