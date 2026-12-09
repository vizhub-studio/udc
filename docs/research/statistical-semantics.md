# Statistical semantics

Status: research foundation, not an implemented contract.

An observation can be viewed as a tuple (measurement concept, coordinate, value, qualification, temporal support, source/vintage, provenance). Coordinates identify where a measurement belongs; its semantic signature determines what analytical operations preserve meaning.

## Identity and measurement

A concept such as GDP is distinct from a specification such as nominal expenditure-approach GDP in current USD, and from a facet such as a particular provider, scenario and release. Resident population at July 1 and population at January 1 may share a concept but not the same support. Labels and external identifiers are not identity; aliases need authority, validity and review. See [Data Commons and QUDT references](references.md).

## Summarizability

Lenz and Shoshani (1997) analyze disjointness, completeness and compatibility of measure and summary type. Pedersen and Jensen (1999) address complex multidimensional structures. A safe reduction must establish both the measure's algebra and the hierarchy's coverage and multiplicity. Ragged, non-strict, overlapping and temporally changing classifications are not necessarily invalid, but naive summation through them is.

- Additive counts may sum over disjoint populations; stocks are generally not additive over time.
- A rate is a ratio of components, not generally an average of rates. One death in 100 and one death in 10 yield 2/110 (about 1.82%), not the unweighted 5.5%.
- Mergeable states retain sufficient statistics; average of averages loses weights. Medians and quantiles cannot generally be reconstructed from published summaries.
- Uncertainty requires estimator-specific rules; summing confidence intervals or margins of error is not justified.

UDC already carries aggregation accumulators and per-axis temporal policies. The proposal generalizes them; it must preserve current restrictions until a valid replacement exists.

## Mapping and grain

Identity can equate canonical members; broader/narrower, close and overlap relationships cannot. A 2010 tract split across two 2020 tracts requires an allocation crosswalk with a declared method and valid weights, not two exact mappings. Composition must respect relation type and validity; approximate matches do not become exact transitively.

Grain is the key determining an observation's uniqueness. Functional dependencies justify many-to-one enrichment; an unverified many-to-many join duplicates facts. Source union requires comparable measures and a conflict policy, not just matching keys. Multiple facets of one observation must not be silently deduplicated.

## Time, value state and geography

Calendar membership differs from observation support and vintage validity. Annual births are interval totals; population at a particular date is a stock. Fiscal and Gregorian years can overlap without being equal. ALFRED illustrates historical knowledge as of a vintage date.

An absent coordinate is different from a present observation with a missing value, suppression, not-applicable status, structural zero, provisional estimate or uncertainty. Keep availability, quality and numeric payload separately when they can coexist. Never expose suppressed values indirectly through unsafe derivation.

Geographic identity differs from geometry, CRS and boundary edition. A weighted redistribution may be valid only for a particular additive measure and population basis. Array coordinates and continuous fields need explicit support and delegated execution.

## Reproducibility

Every derived cell should reference immutable inputs, semantic revisions, operations, weights, aggregation state and applicable assumptions. A derivation DAG need not embed raw source data. An unpinned method, undisclosed source choice or inaccessible evidence must not be presented as proof.

See [research problems](research-problems.md), [semantic architecture](../planning/semantic-architecture.md) and [conformance cases](../planning/conformance-suite.md).

## Planetary generalization

[Spatial support algebra](spatial-support-algebra.md) distinguishes extensive and intensive reductions per axis and operation. [Categorical migration](categorical-data-migration.md) adds path consistency without claiming numerical conservation from structural equivalence. [Cross-domain fusion](cross-domain-fusion.md) extends covariance, contextual conversions and privacy metadata. [Epistemic coordinates](epistemic-time.md) separate time, forecasts, vintages and worldlines.

## Formal foundations across supports and migration

The earlier statistical contracts extend axis-wise, not by assigning a single global additive flag to a measure. [R08 support algebra](spatial-support-algebra.md) distinguishes extensive measures, densities relative to a declared reference measure, categorical constants and whole-object identity. [R09 categorical migration](categorical-data-migration.md) separates structural validity from numerical conservation and multiplicity. Ratios require compatible numerator/denominator support; nonlinear summaries require sufficient state or recomputation. [Cross-domain fusion](cross-domain-fusion.md) adds covariance and mechanism-specific bias evidence. Numerical, statistical, causal and privacy uncertainty are different quantities and must not share an unlabeled error field.
