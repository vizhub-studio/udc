# Spatial support and measurement algebra

Status: research and proposed contracts. Kuhn's 2012 spatial concepts include ten concepts; location, field, object, event and network are a selected subset, not mutually exclusive exhaustive classes. See [references](references.md).

| Concept  | Examples                               | Required semantics                                   |
| -------- | -------------------------------------- | ---------------------------------------------------- |
| Location | CRS, datum, pressure level, DGGS cell  | Reference frame, axis order, vertical datum, units   |
| Field    | Temperature, land cover, soil moisture | Domain, support, sampling, cell methods and measures |
| Object   | Census tract, watershed, vessel        | Persistent entity and changing extent                |
| Event    | Cyclone, fire, voyage                  | Identity, duration, extent, lifecycle                |
| Network  | Trade, power, river routing            | Directed roles, edges/hyperedges, weights, topology  |

A phenomenon can combine concepts (a storm event has a moving field and object identity). A categorical field is not necessarily an intensive numeric variable.

## Support-dependent algebra

Let S denote a measurable support, with measure mu (area, volume, duration, population or another explicitly justified weight). For disjoint supports S_i covering S, an extensive quantity Q is additive when the quantity definition and supports are compatible:

Q(S) = sum_i Q(S_i).

For an intensive field f with an appropriate weight measure, a mean is integral_S f dmu / mu(S); combine submeans by their compatible denominators, not by unweighted mean or sum. Ratios of extensive quantities require matched numerator and denominator supports. Flux density becomes a total only with the correct area/time integration; precipitation depth is not precipitation volume. Stocks can be extensive over disjoint spatial populations and non-additive over time. GDP is additive only within a consistent accounting boundary and period. Homogeneity is an allocation assumption, not a consequence of extensivity.

Proposed support contract: reference frame, CRS/DGGS, vertical coordinate and bounds, spatial/temporal support, cell statistic, weight measure, units, topology, support revision, validity and coverage. Distinguish point samples, cell averages, totals, climatologies and instantaneous versus interval support. CF cell methods and cell measures and UGRID mesh metadata are useful profiles. Explicitly reject incompatible units, overlap, uncovered support, missing weights and unsupported interpolation.

## Transfer operators

| Operator              | Valid contract                                                                | Limitation                                                 |
| --------------------- | ----------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Conservative remap    | Extensive totals; partition weights and residual accounting                   | Does not infer within-cell density                         |
| Areal weighting       | Explicit homogeneous-density assumption                                       | Modifiable areal unit problem (MAUP)                       |
| Dasymetric allocation | Ancillary mask/weight version, normalization and conservation                 | Mask errors and uncertainty                                |
| Block kriging         | Variogram, stationarity/isotropy assumptions, support and prediction variance | Can smooth extremes; not a mass-conserving count allocator |
| Interpolation         | Declared method, resolution, tolerances and support                           | Cannot silently convert extrema to means                   |

DGGS provides indexing and reference frames. HEALPix equal-area cells are useful; H3 areas vary, and logical parents do not imply exact geometric containment. Never treat a logical parent edge as a certified physical partition. Administrative boundaries require explicit weighted overlap or allocation. Mesh and grid operations, geodesic area and spatial indexing live in adapters.

## Moving reference frames

Eulerian fields are indexed at fixed coordinates; Lagrangian entities move with time. OGC Moving Features describes trajectories; MobilityDB and Polytope are candidate execution engines. A sampling join must pin trajectory identity/version, time alignment, interpolation, vertical coordinates, field snapshot, support and aggregation weights. Do not rasterize trajectories implicitly or equate point samples with route/time averages.

Example: wave height along a vessel track can use duration-weighted samples; fuel burn integrates a compatible rate over the trajectory's time intervals. Missing coverage must be explicit. A route crossing a boundary twice is not two vessels.

See [cross-domain fusion](cross-domain-fusion.md), [categorical migration](categorical-data-migration.md) and [architecture](../planning/planetary-architecture.md).

## R08 — Measure-theoretic change of support

For a measurable domain (D, B), let nu be a declared positive reference measure (geodesic area, volume, elapsed time, person-time, or another justified basis). An extensive quantity mu is finitely additive on compatible disjoint measurable supports; for signed fluxes use a signed measure. When mu is sigma-finite and absolutely continuous with respect to a sigma-finite nu (or the corresponding finite/signed-measure conditions), a Radon–Nikodym density exists:

$$
\mu(S_1\sqcup S_2)=\mu(S_1)+\mu(S_2),\quad
f=\frac{d\mu}{d\nu},\quad \mu(S)=\int_S f\,d\nu.
$$

A field average with a physically meaningful positive denominator is

$$
\bar f_\nu(S)=\frac{\int_S f\,d\nu}{\nu(S)},\qquad 0<\nu(S)<\infty.
$$

A temperature field can be integrated relative to area for an area-weighted mean; its integral is not necessarily a conserved physical energy. The representation is conditional, not a universal ontology for all intensives. Point values, categorical attributes, extrema and object identities need different operators. Absolute continuity fails, for example, for point masses relative to Lebesgue area. A numeric extensive quantity is not necessarily proportional to geometric area.

Attribute–geometry relationship (AGR) distinguishes constant (point-support semantics, assumed homogeneous throughout its geometry), aggregate (block total or statistic), and identity (whole-object attribute that does not automatically transfer as an identity to subsets). A label can remain a constant attribute on a subgeometry without the subgeometry becoming the original object. A categorical land-cover class may remain constant under refinement but cannot be averaged numerically. CF 1.13 cell methods and cell measures provide axis-specific metadata, not a guarantee of homogeneity. See [references](references.md).

For a conservative extensive transfer between disjoint source and target supports, write

$$
\hat\mu(T_j)=\sum_i W_{ji}\mu(S_i),\quad W_{ji}\ge0,\quad \sum_j W_{ji}=1.
$$

Column normalization proves conservation for full coverage, not correctness of within-support allocation. When target coverage is partial, account for an explicit residual; overlapping target supports require a distinct non-additive product or a partition. Areal overlap assumes homogeneous density on each source; dasymetric weights use pinned ancillary observations; pycnophylactic interpolation adds smoothing constraints. Intensive projection integrates the modeled field against target nu and divides by target nu(T); incomplete observed coverage must not silently use the full denominator. Block kriging is a model-based predictor with covariance/variogram, stationarity and support assumptions, not an automatic conservation algorithm. Report prediction error and smoothing of extrema.

Time uses the same support semantics: an instantaneous population stock can sum across disjoint populations but not across time; births add over disjoint half-open intervals; a rate is integrated against its declared exposure/time basis. A point stock is not an intensive spatial quantity. Distinguish duration, time coordinate, and integration measure. Meshes, DGGS, trajectories and moving supports require pinned frames, geometry and sampling; no implicit CRS or dimensional conversion.

```mermaid
flowchart TD
    S["Source support and measure"] --> A{"Axis-specific algebra"}
    A -->|Extensive| W["Conservative allocation and residuals"]
    A -->|Intensive| M["Integrate against reference measure"]
    A -->|Category or identity| C["Explicit compatible operation"]
    M --> D["Divide by compatible positive exposure"]
    W --> R["Target support and evidence"]
    D --> R
    C --> R
```

Synthetic gate: four equal subcells of a homogeneous total 100 receive 25 each; constant temperature 20 C stays 20 C and recombines to 20 C. Unequal subcell areas 1 and 3 with means 10 and 30 give 25, not 20. Refuse missing weights, overlapping totals, zero denominator and unknown within-cell allocation. Repartitioning is invariant only under the declared transfer model and compatible complete partition. See I01/I02/I04 and T29 in the [roadmap](../planning/roadmap.md) and [conformance](../planning/planetary-conformance.md). Remaining questions: mixed-dimensional support, bounded approximation error and model selection.
