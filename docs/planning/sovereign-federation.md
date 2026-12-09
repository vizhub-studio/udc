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
  resultDigest: Digest;
  assetRefs: ExternalAssetRef[];
  semanticRevisions: RevisionId[];
  operationVersions: RevisionId[];
  assumptions: SemanticAssumption[];
  guarantees: SemanticGuarantee[];
  obligations: ProofObligation[];
  supportEvidence: EvidenceRef[];
  migrationEvidence: EvidenceRef[];
  uncertaintyEvidence: EvidenceRef[];
  causalEvidence: EvidenceRef[];
  privacyEvidence: EvidenceRef[];
  policyEvidence: EvidenceRef[];
  reproducibility: ReproducibilityContract;
  verification: VerificationEvidence[];
  warnings: SemanticWarning[];
  signature?: SignatureRef;
}
```

The proposed assumptions, obligations and verification records are illustrative types; independently verify required evidence and distinguish established, conditional and unresolved claims. Signature binds canonical payload, issuer, algorithm, trust anchor, scope, nonce/expiry and plan/result identity. Verify via host trust service; reject tampering, expired credentials, wrong scope or missing evidence. A signature cannot prove scientific truth. Redact inaccessible references; absence of disclosure permission may prevent reproducibility for a given audience and must be explicit.

Kuznetsov et al. (2026 preprint) propose AWARE: Actionable, Well-described, Auditable, Recipe-equipped, Epistemically labelled, together with bounded tools and layered validation. ESM-Bench (2026 preprint) evaluates Earth-system model physics/code understanding, not comprehensive coupled statistical planning. Use these as inspiration for a separate UDC refusal/ambiguity benchmark, not evidence of deployed agent reliability.

See [planetary conformance](planetary-conformance.md) and [roadmap](roadmap.md).

## R14 — Privacy utility and release contracts

PrivacyPostProcessingContract pins release, mechanism, accounting, sensitivity, projection, invariant hierarchy, covariance and applicable bias evidence. A custodian may expose an approved NMF estimator rather than a postprocessed count only when authorized and methodologically justified; research NMF products are not official counts. Unknown bias/covariance remains unknown, not zero. See [fusion](../research/cross-domain-fusion.md), L01/L03/M05 and T35. Privacy budget and disclosure remain custodian-owned.

## R16 — Composable sovereign verification profiles

| Profile                    | Evidence binding                                                                                           | Limits                                                                                      |
| -------------------------- | ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Signed provider            | Issuer, scope, plan/assets/result digests, freshness                                                       | Trust issuer; signature is not computation proof                                            |
| Policy/credentials         | ODRL, credential requirements (e.g. OpenID4VP DCQL), subject, purpose, policy revision, decision, expiry   | No generic deterministic ODRL-to-DCQL compilation or legal guarantee                        |
| Attested execution         | SEV-SNP/TDX measurement, endorsements, TCB, nonce, application commitments to query/input/output, verifier | Trust vendor roots, workload and threat model; quote alone does not prove correct execution |
| Zero-knowledge query proof | Committed table, supported circuit, exact query/result, proof, verifying key and soundness                 | ZKSQL/vSQL prove specified statements, not all scientific semantics                         |
| Verifiable DP              | Committed mechanism, authenticated unbiased sampling protocol, release/budget evidence                     | Proof of calculation with private chosen randomness alone cannot rule out cherry-picking    |
| Maliciously secure MPC     | Participants, corruption threshold, protocol, authenticated transcript, consent and approved output        | Senate illustrates collaborative SQL; leakage and output inference still matter             |

VerificationPolicy selects composable profiles by operation, risk and threat model; these are not a universal hierarchy. Signed provider evidence may suffice for approved low-risk work; attested workload for confidential bulk computation; ZK for public verifiability; MPC for mutually distrustful custodians. Require supported operators, trust anchors, canonical commitment binding, freshness, authorization and revocation/disclosure checks. No claim of certification, throughput or speedups. Core does not implement credentials, enclaves, cryptographic circuits or MPC.

```mermaid
flowchart TD
    Q["Pinned plan"] --> P["Custodian policy and credential decision"]
    P --> S["Signed evidence"]
    P --> T["Attestation"]
    P --> Z["ZK / DP proof"]
    P --> M["Secure MPC"]
    S --> V["Verify required scoped evidence"]
    T --> V
    Z --> V
    M --> V
    V --> D{"Fresh disclosure decision"}
    D -->|Permit| R["Permitted result and redacted manifest"]
    D -->|Deny| F["Refusal"]
```

Bind plan, input commitment, result digest, operation versions, scope, canonical serialization, verifier policy and nonce/expiry. Fail on substitution, replay, revoked authorization, stale TCB or unsupported statement. Cryptographic evidence is distinct from scientific assumptions. See L02–L04/M06, T37 and [references](../research/references.md).

## R17 — Scientific agent correctness

ScienceAgentBench distinguishes valid execution from task success; DiscoveryBench evaluates discovery workflows. AWARE and ESM-Bench preprints inspire UDC-specific tests; they do not establish reliability of UDC agents. The supplied configuration-specific scores were not matched independently to original tables; exclude them as factual claims/gates.

| Pillar                   | Evaluation                                                                                                                                             |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Refusal and ambiguity    | Typed decisions on valid, invalid and underspecified intents; penalize fabricated values and unjustified refusal                                       |
| Metamorphic invariance   | Justified support refinement, compatible units/CRS, perspective conservation, signed replay and numerical profiles                                     |
| Process auditing         | Independently verify fanout, covariance, causal assumptions, privacy utility, revisions and proof obligations; successful execution alone insufficient |
| Contamination resistance | Held-out vintage/commit splits, fresh procedural fixtures with randomized identifiers, hierarchies and weights; pin generator and hidden oracle        |

True refusal rate = correctly refused invalid intents / all invalid intents. Refusal precision = justified refusals / all refusals. Ambiguity precision = correct choice requests / all choice requests; report ambiguity recall and coverage, denominator counts and undefined cases. Grade valid alternatives. Evaluate stock summation, unweighted rates, incompatible carbon accounting, scenario splice, mixed perspectives, DP off-spine bias, prompt injection in metadata and unsupported reproducibility. Store redacted evidence without secrets. Deterministic oracle/process checks supplement output and language-model judgments. See L05/L06/M07 and T38 in [conformance](planetary-conformance.md). Research: calibration across domains, procedural realism and verifier coverage.
