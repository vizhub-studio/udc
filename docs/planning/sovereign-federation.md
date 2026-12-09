# Sovereign federation and proof-carrying scientific agents

Status: proposed host and adapter interfaces. Gaia-X is a reference for trust and compliance infrastructure, not a claim of certification. See [references](../research/references.md).

```mermaid
sequenceDiagram
    participant A as Agent
    participant P as Semantic planner
    participant C as Custodian
    participant E as Enclave executor
    A->>P: Intent and explicit choices
    P->>C: Minimized plan and proof obligations
    C->>C: Authenticate, authorize, reserve privacy budget
    C->>E: Authorized bounded local plan
    E->>C: Aggregate and execution evidence
    C->>C: Disclosure review and budget commit
    C->>P: Signed permitted result or refusal
    P->>A: Result, assumptions and redacted manifest
```

Host enforces tenant, identity, purpose, usage policy, data residency, source access and output disclosure at each boundary, including fresh authorization at execution and release. Metadata, lineage, diagnostics and counts can themselves disclose sensitive data. Limit probes, handle revocation, cache isolation, replay protection and audit. Restricted hospital microdata remains local; a public heatwave field may be transferred in only when allowed. Return approved aggregates, never raw records by default.

Privacy budgets are custodian-owned and mechanism-specific. zCDP composition under appropriate conditions adds rho; conversion to (epsilon, delta) requires declared delta and assumptions. Reserve/debit atomically according to the mechanism and release policy, including failed or retried requests where disclosure may occur. Do not debit arbitrary queries as if every aggregation were a DP mechanism. Post-processing of already released DP data does not consume additional privacy budget solely by virtue of post-processing, but may change utility and bias. Cross-custodian compositions require a justified neighboring relation and accounting contract. Deny if policy or evidence is unavailable.

## Agent primitives (proposed)

- checkCommensurability(measureA, measureB, operation): typed obligations, compatible transformations and blockers.
- resolveAmbiguity: explicit choices among provider, scenario, vintage, perspective and method; no implicit approval.
- proposeMapping: evidence and confidence, isolated as unapproved until steward review.
- explain and manifest: pinned semantic and physical plan, support, revisions, guarantees, warnings and uncertainty.

```ts
interface SemanticProofManifest {
  intentDigest: Digest;
  planDigest: Digest;
  assetRefs: ExternalAssetRef[];
  semanticRevisions: RevisionId[];
  operationVersions: RevisionId[];
  guarantees: SemanticGuarantee[];
  uncertaintyEvidence: EvidenceRef[];
  policyEvidence: EvidenceRef[];
  warnings: SemanticWarning[];
  signature?: SignatureRef;
}
```

Signature binds canonical payload, issuer, algorithm, trust anchor, scope, nonce/expiry and plan/result identity. Verify via host trust service; reject tampering, expired credentials, wrong scope or missing evidence. A signature cannot prove scientific truth. Redact inaccessible references; absence of disclosure permission may prevent reproducibility for a given audience and must be explicit.

Kuznetsov et al. (2026 preprint) propose AWARE: Actionable, Well-described, Auditable, Recipe-equipped, Epistemically labelled, together with bounded tools and layered validation. ESM-Bench (2026 preprint) evaluates Earth-system model physics/code understanding, not comprehensive coupled statistical planning. Use these as inspiration for a separate UDC refusal/ambiguity benchmark, not evidence of deployed agent reliability.

See [planetary conformance](planetary-conformance.md) and [roadmap](roadmap.md).
