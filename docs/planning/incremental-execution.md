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

## R12 — Formal operator algebra and retractions

For a stream with declared initial state (zero prehistory or supplied checkpoint), delay z^-1, integration I(s)[t]=sum_{i<=t}s[i], differentiation D(s)=s-z^-1(s), and pointwise lifting up(Q), D and I are inverses. DBSP defines

$$
Q^\Delta=D\circ\uparrow Q\circ I,\qquad
(Q_1\circ Q_2)^\Delta=Q_1^\Delta\circ Q_2^\Delta.
$$

Composition applies Q2 first. This is a semantic identity, not an automatic complexity bound.

| Class                             | Update strategy                                                                         | Qualification                                                                |
| --------------------------------- | --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Memoryless linear                 | Selection, bag projection/union/difference, scalar scaling, fixed W, additive sum/count | Work depends on delta and fanout; aggregate state scales with groups         |
| Stateful lag-linear               | Fixed-coefficient GWP* with pinned lag and support                                      | Retain history; old corrections need replay or refusal                       |
| Bilinear                          | Join/product, revisable W                                                               | Indexed old states, delta cross term, actual fanout/output bound             |
| Algebraic nonlinear               | Mean, ratio of sums                                                                     | Maintain additive sufficient state; quotient nonlinear, zero policy required |
| Stateful nonlinear/non-invertible | DISTINCT, min/max, argmax, median/quantile                                              | Multiplicities, ordered state, ties, deletion and window policy              |
| Globally coupled                  | Constrained optimization, variogram estimation, assimilation/PDE                        | Scoped recomputation unless verified incremental algorithm                   |

For y=Wx, simultaneous revision gives

$$
\Delta y=W\Delta x+\Delta W x+\Delta W\Delta x.
$$

Bag joins have the analogous bilinear expansion. DISTINCT emits on multiplicity zero-crossings. FiBA offers amortized O(log d) updates for associative window aggregates, where d is distance from an end; this is not an arbitrary holistic median/quantile algorithm. Order-statistic indexes require their own guarantees.

Example x=100, W=(.6,.4); x'=120, W'=(.5,.5). y=(60,40); delta components (12,8),(-10,10),(-2,2), net (0,20), final (60,60). Dropping cross term yields (62,58), still conserves total but wrong. Test atomic changes, independent arrivals, retries, retractions and parity with batch including provenance. Exact algebra does not imply floating-point identity.

Differential Dataflow partial-order timestamps distinguish independent source progress; pin consistent snapshot cut and frontier, replay/checkpoint and late-event policy. Watermarks alone do not imply finality; corrections beyond retained history may require recomputation or refusal. Signed changes are not automatically authorized, complete or unique. See K04/K05/T33, [virtual execution](virtualized-execution.md), [conformance](planetary-conformance.md) and [references](../research/references.md). Open research: bounded history versus exact retractions and dynamic schema changes.
