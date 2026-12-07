import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  canonicalMember,
  canonicalizeCube,
  codedRef,
  createCube,
  createInMemoryProvider,
  derivedCanonicalMember,
  describeQuerySource,
  executeQuery,
  memberIdentity,
  planQuery,
  resolveConcordance,
  type CodeMapping,
  type SemanticSchema,
} from "../src";
import { identityDigest } from "../src/identity-digest";

const space = { id: "space", name: "Space" };
const fips = { id: "fips", revision: "2016" };
const ref = (code: string, list = fips.id, revision = fips.revision) =>
  codedRef(space.id, list, revision, code);
const policy = { revision: "review-v1", unmapped: "identity" } as const;

function edge(
  source: ReturnType<typeof ref>,
  target: ReturnType<typeof ref>,
  overrides: Partial<CodeMapping> = {},
): CodeMapping {
  return {
    source,
    target,
    verified: true,
    relationship: "exact",
    revision: "edge-v1",
    provenance: "synthetic fixture",
    ...overrides,
  };
}

function source(
  id: string,
  field: string,
  rows: Record<string, string>[],
  codelist = fips,
) {
  const schema: SemanticSchema = {
    id: id + "-schema",
    revision: "v1",
    dimensions: [{ field, dimension: space, codelist }],
    measures: [
      {
        field: "rate",
        measure: { id, name: id, unit: "%", aggregation: "none" },
        scale: 1,
      },
    ],
  };
  return createCube(rows, schema, { datasetId: id, revision: "v1" });
}

describe("implicit qualified code identities", () => {
  it.each(["", "abc", "Å/東京", "x".repeat(1000)])(
    "uses a portable SHA-256 digest",
    (value) => {
      expect(identityDigest(value)).toBe(
        createHash("sha256").update(value).digest("hex"),
      );
    },
  );

  it("derives bounded deterministic IDs without a member registry", () => {
    const code = ref("01001");
    const resolver = resolveConcordance([], policy);
    const member = derivedCanonicalMember(code);
    expect(member.id).toBe(
      "udc-code-v1:" +
        createHash("sha256").update(memberIdentity(code)).digest("hex"),
    );
    expect(resolver.resolve(code)).toEqual({
      status: "resolved",
      member,
      mappingRevisions: [],
    });
    expect(
      resolveConcordance([], { ...policy, revision: "different" }).resolve(
        code,
      ),
    ).toEqual(resolver.resolve(code));
    expect(
      derivedCanonicalMember(ref("界".repeat(256))).id.length,
    ).toBeLessThanOrEqual(128);
  });

  it("does not conflate namespaces, revisions, dimensions or literal codes", () => {
    const codes = [
      ref("01001"),
      ref("1001"),
      ref("01001", "other"),
      ref("01001", "fips", "2022"),
      codedRef("other-space", "fips", "2016", "01001"),
      ref("01001 "),
    ];
    expect(
      new Set(codes.map((code) => derivedCanonicalMember(code).id)).size,
    ).toBe(codes.length);
  });

  it("executes a FIPS statistical join with zero concordance rows", async () => {
    const resolver = resolveConcordance([], policy);
    const education = canonicalizeCube(
      source("education", "FIPS Code", [
        { "FIPS Code": "01001", rate: "29.5" },
        { "FIPS Code": "01003", rate: "35" },
      ]),
      resolver,
    );
    const unemployment = canonicalizeCube(
      source("unemployment", "id", [
        { id: "01001", rate: "5.2" },
        { id: "01005", rate: "4.1" },
      ]),
      resolver,
    );
    const cubes = [education, unemployment];
    const plan = planQuery(
      {
        version: 1,
        dimensions: ["space"],
        measures: ["education", "unemployment"],
      },
      { sources: cubes.map(describeQuerySource) },
    );
    const result = await executeQuery(plan, {
      provider: createInMemoryProvider(cubes),
    });
    expect(result.observations).toHaveLength(1);
    const row = result.observations[0];
    expect(row.coordinate.members).toEqual([
      derivedCanonicalMember(ref("01001")),
    ]);
    expect(row.values.education?.value).toBe(29.5);
    expect(row.values.unemployment?.value).toBe(5.2);
    expect(row.values.education).toMatchObject({
      provenance: { mappingRevisions: [] },
    });
  });

  it("keeps strict mode and never treats unverified or fuzzy edges as equivalence", () => {
    const a = ref("01001"),
      b = ref("01001", "other");
    expect(
      resolveConcordance([], { revision: "strict" }).resolve(a).status,
    ).toBe("unresolved");
    for (const overrides of [
      { verified: false },
      { relationship: "close" as const },
    ]) {
      const resolver = resolveConcordance([edge(a, b, overrides)], policy);
      expect(resolver.resolve(a)).toMatchObject({
        member: derivedCanonicalMember(a),
      });
      expect(resolver.resolve(b)).toMatchObject({
        member: derivedCanonicalMember(b),
      });
    }
  });

  it("derives one deterministic identity for an unanchored exact class", () => {
    const a = ref("01001"),
      b = ref("Autauga", "names"),
      c = ref("1", "third");
    const edges = [edge(a, b), edge(b, c, { revision: "edge-v2" })];
    const first = resolveConcordance(edges, policy);
    const reverse = resolveConcordance([...edges].reverse(), policy);
    expect(first.resolve(a)).toEqual(first.resolve(c));
    expect(first.resolve(b)).toEqual(reverse.resolve(c));
    expect(first.resolve(a)).toMatchObject({
      status: "resolved",
      mappingRevisions: ["edge-v1", "edge-v2"],
    });
  });

  it("preserves reviewed anchors and refuses conflicting or ambiguous mappings", () => {
    const a = ref("01001"),
      b = ref("Autauga", "names");
    const anchor = canonicalMember(space.id, "county:autauga");
    const mapping: CodeMapping = {
      source: a,
      canonical: anchor,
      verified: true,
      relationship: "exact",
      revision: "anchor-v1",
      provenance: "synthetic fixture",
    };
    expect(
      resolveConcordance([mapping, edge(a, b)], policy).resolve(b),
    ).toMatchObject({ status: "resolved", member: anchor });
    const conflict = resolveConcordance(
      [
        mapping,
        { ...mapping, canonical: canonicalMember(space.id, "county:other") },
        edge(a, b),
      ],
      policy,
    );
    expect(conflict.resolve(a).status).toBe("conflict");
    expect(conflict.resolve(b).status).toBe("conflict");

    const dated = edge(a, b, {
      effectiveFrom: "2016-01-01",
      effectiveTo: "2016-12-31",
    });
    const ambiguous = resolveConcordance([dated], policy);
    expect(ambiguous.resolve(a).status).toBe("conflict");
    expect(ambiguous.resolve(b).status).toBe("conflict");
    expect(
      resolveConcordance([dated], { ...policy, at: "2017-01-01" }).resolve(a),
    ).toMatchObject({
      member: derivedCanonicalMember(a),
      mappingRevisions: [],
    });
  });

  it("rejects caller anchors in the derived identity namespace", () => {
    const a = ref("01001");
    expect(() =>
      resolveConcordance(
        [
          {
            source: a,
            canonical: derivedCanonicalMember(ref("01003")),
            verified: true,
            relationship: "exact",
            revision: "bad",
            provenance: "synthetic fixture",
          },
        ],
        policy,
      ),
    ).toThrow("Reserved derived member namespace");
  });
});
