# Incremental execution, revisions and signed changes

Status: proposed adapter contract. DBSP/Feldera and Differential Dataflow/Materialize are external state engines. See [epistemic coordinates](../research/epistemic-time.md) and [references](../research/references.md).

A Z-set is a finite-support map from records to signed integer multiplicities. For state X and change dX, X' = X + dX. A replacement retracts the prior record (-1) and inserts the corrected record (+1) atomically. Negative weights are changes, not negative population or permission to create negative final multiplicity. A correction is distinct from a suppressed value, which is a typed record.

```ts
interface ChangeEnvelope {
  source: SemanticId;
  eventId: string;
  beforeSnapshot: RevisionId;
  afterSnapshot: RevisionId;
  sequence: string;
  changes: { observation: ObservationRef; weight: number }[];
}
```

Pin full record identity including worldline, forecast initialization, support and vintage; use safe integer weights and bounded batches. Host declares ordering (including partial-order frontier where supported), atomicity, retries, deduplication, retention and checkpoint semantics. Reject conflicting event IDs, unknown retractions, invalid final multiplicities, missing predecessor snapshots, replay gaps and stale schema/mapping revisions. A provider may explicitly restart from a verified checkpoint. Do not infer one global total order across independent sources.

```mermaid
flowchart LR
    Feed["Signed change feed"] --> Check["Validate IDs, revisions and policy"]
    Check --> State["External incremental state"]
    State --> View["Current view"]
    State --> Archive["Retained vintage snapshots"]
    View --> Compare["Batch-equivalence checks"]
```

Linear operators (sum and fixed allocation matrices) satisfy f(X+dX)=f(X)+f(dX) under unchanged semantics. If W changes, recompute or include changes to W; ratios, min/max, distinct, covariance, windows and nonlinear mappings require independent sufficient state or recomputation. DBSP can express nonlinear incremental queries; the existence of a Z-set does not prove a specific implementation correct. Retractions may update closed windows; watermarks alone do not imply finality. Policy pins determine whether late revisions update a current or frozen view.

Fixture: initial value 18.2 inserted, then retracted and replaced with 18.7. Current result 18.7; prior snapshot remains 18.2 if retained. Retry same envelope no effect; conflicting duplicate fails; out-of-order arrival is buffered or refused according to declared protocol. Test ERA5T replacement, sensor QC suppression, late events, revised crosswalk, nonlinear fallback and complete batch equivalence including provenance. Bound state, replay and output; external engine owns persistence. See [planetary conformance](planetary-conformance.md).
