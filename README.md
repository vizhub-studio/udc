# Universal Data Cube (UDC)

A framework-independent TypeScript library for **semantic data integration and declarative OLAP queries**. Query measures across datasets using shared canonical dimensions, explicit concordances and revision-pinned provenance.

[Watch the presentation](https://youtu.be/69E7t4gpCzk) · [npm package](https://www.npmjs.com/package/@vizhub/udc)

## Ontology and architecture

UDC separates semantic identity from physical dataset representation. These diagrams describe the semantic model, source lineage, temporal semantics, and analytical transformations.

### Core semantic ontology

A dimension identifies a semantic axis. Wide measure columns can supply [explicit constant dimension qualifiers](docs/measure-qualifiers.md) to normalize into ordinary source observations. A codelist provides a source vocabulary for that axis, while a concordance resolves reviewed code mappings to canonical members. A physical dimension mapping uses exactly one of a codelist, native temporal mapping or native numeric mapping. A schema can also declare a [fixed calendar coordinate](docs/temporal-observation-semantics.md#fixed-calendar-coordinates-for-a-dataset-snapshot) for every source row without a date column. Canonical member IDs can preserve international names such as `足立区` without transliteration.

```mermaid
flowchart TD
    Schema["SemanticSchema<br/>id · revision"]
    DFM["DimensionFieldMapping<br/>field"]
    MFM["MeasureFieldMapping<br/>field · scale<br/>missingValueTokens?"]
    CTM["ConstantTemporalDimensionMapping<br/>granularity · period"]
    Dim["Dimension<br/>id · name · temporalGranularity?"]
    Measure["MeasureDefinition<br/>id · name · unit · aggregation<br/>temporalObservation? · aggregationByDimension?"]
    CL["Codelist<br/>id · revision"]
    TM["TemporalMapping<br/>granularity · format · version? · locale?"]
    Coded["CodedMemberRef<br/>dimensionId · codelistId<br/>codelistRevision · code"]
    TRef["TemporalMemberRef<br/>dimensionId · code · period"]
    Member["Member<br/>dimensionId · id"]
    Con["Concordance<br/>revision"]
    CM["CodeMapping<br/>relationship · verified · revision<br/>provenance · effectiveFrom? · effectiveTo?"]
    Res["Resolution<br/>resolved · unresolved · conflict"]

    Schema -->|dimensions| DFM
    Schema -->|measures| MFM
    Schema -->|constantTemporalDimensions| CTM
    CTM --> Dim
    CTM -->|canonical period| TRef
    DFM --> Dim
    DFM -->|categorical| CL
    DFM -->|temporal| TM
    MFM --> Measure
    Coded -->|references| CL
    Coded --> Dim
    TRef --> TM
    TRef --> Dim
    Member --> Dim
    Con -->|uses reviewed mappings| CM
    CM -->|source or optional target| Coded
    CM -->|optional canonical target| Member
    Coded -->|resolve| Con
    Con --> Res
    Res -->|when resolved| Member
    TRef -->|canonicalize period| Member
```

### Observations, coordinates, and provenance

Each observation has a coordinate and a measure-keyed record of values. Atomic values preserve the source coordinate, row and revision information, even after canonicalization.

```mermaid
flowchart TD
    Cube["CubeBase<br/>schemaRevisions · concordanceRevisions"]
    Dim["Dimension"]
    Measure["MeasureDefinition"]
    Snapshot["DatasetSnapshot<br/>datasetId · revision? · sourceId?<br/>vizId? · commitId? · sourceKey?"]
    Obs["Observation<br/>cellKey"]
    Coord["Coordinate"]
    Ref["MemberRef"]
    Coded["CodedMemberRef"]
    Temporal["TemporalMemberRef"]
    Canonical["Member"]
    Value["MeasureValue<br/>value: number or null"]
    Provenance["MeasureProvenance<br/>sourceRow · schemaId · schemaRevision<br/>measureId · unit · concordanceRevision?<br/>mappingRevisions?"]
    SourceCoord["Coordinate of SourceMemberRef"]
    SourceRef["SourceMemberRef"]
    Time["ObservationTime"]

    Cube -->|dimensions| Dim
    Cube -->|measures| Measure
    Cube -->|snapshots| Snapshot
    Cube -->|observations| Obs
    Obs --> Coord
    Obs -->|values| Value
    Coord -->|members| Ref
    Ref -->|variant| Coded
    Ref -->|variant| Temporal
    Ref -->|variant| Canonical
    Value -->|measure key| Measure
    Value --> Provenance
    Provenance --> Snapshot
    Provenance -->|original source coordinate| SourceCoord
    SourceCoord --> SourceRef
    SourceRef -->|variant| Coded
    SourceRef -->|variant| Temporal
    Provenance -->|optional timing| Time
```

### Temporal ontology and aggregation semantics

UDC distinguishes calendar membership, observation timing and duration quantities. A population value for 2024 may be a July 1 snapshot, whereas births in 2024 may be an annual total. A duration is a number with a unit, not a position on the timeline. The current reference system is Gregorian UTC.

The blue nodes below belong to the [W3C Time Ontology in OWL (OWL-Time)](https://www.w3.org/TR/owl-time/). Dashed cross-ontology links denote conceptual correspondence, not formal OWL equivalence or an RDF implementation.

```mermaid
flowchart TD
    subgraph UDC["UDC"]
        Dim["Dimension"]
        Grain["TemporalGranularity<br/>year · quarter · month · day"]
        Mapping["TemporalMapping<br/>format · locale? · version?"]
        Period["TemporalMemberRef<br/>canonical calendar period"]
        MFM["MeasureFieldMapping"]
        TimeMap["ObservationTimeMapping<br/>instant field · interval fields<br/>calendarPeriod dimensionId<br/>calendarInstant dimensionId · month · day"]
        Prov["MeasureProvenance"]
        Timing["ObservationTime"]
        Point["instant variant<br/>at · referenceSystem"]
        Span["interval variant<br/>start · end · referenceSystem"]
        Reference["gregorian-utc"]
        Measure["MeasureDefinition<br/>unit"]
        Kind["TemporalObservationKind<br/>stock · intervalTotal · intervalAverage<br/>duration · ratio"]
        DurationValue["Duration quantity<br/>numeric value and temporal unit"]
        Default["AggregationOperator<br/>sum · count · average · none · min · max"]
        Axis["AxisAggregation<br/>sum · average · none · min · max<br/>first · last · firstNonEmpty · lastNonEmpty"]

        Dim --> Grain
        Mapping --> Grain
        Period --> Mapping
        Period -->|calendar bounds| Span
        MFM --> Measure
        MFM --> TimeMap
        TimeMap -->|produces| Timing
        Prov -->|optional| Timing
        Timing -->|variant| Point
        Timing -->|variant| Span
        Point --> Reference
        Span --> Reference
        Measure --> Kind
        Kind -->|duration| DurationValue
        Measure -->|default| Default
        Measure -->|by dimension| Axis
    end

    subgraph OWL["W3C OWL-Time"]
        Entity["TemporalEntity"]
        OInstant["Instant"]
        OInterval["Interval"]
        Proper["ProperInterval"]
        Calendar["DateTimeInterval"]
        Description["DateTimeDescription"]
        Position["TemporalPosition"]
        Extent["TemporalDuration"]
        ODuration["Duration"]
        Unit["TemporalUnit"]
        TRS["TRS"]

        OInstant -->|subclass of| Entity
        OInterval -->|subclass of| Entity
        Proper -->|subclass of| OInterval
        Calendar -->|subclass of| Proper
        Calendar -->|hasDateTimeDescription| Description
        Description -->|subclass via GeneralDateTimeDescription| Position
        OInstant -->|inTemporalPosition| Position
        Position -->|hasTRS| TRS
        Entity -->|hasTemporalDuration| Extent
        ODuration -->|subclass of| Extent
        ODuration -->|unitType| Unit
        Proper -->|hasBeginning or hasEnd| OInstant
    end

    Point -.->|corresponds to| OInstant
    Span -.->|corresponds to| Proper
    Period -.->|calendar interval analogue| Calendar
    DurationValue -.->|corresponds to| ODuration
    Reference -.->|reference-system choice| TRS

    classDef owl fill:#dbeafe,stroke:#2563eb,color:#172554
    class Entity,OInstant,OInterval,Proper,Calendar,Description,Position,Extent,ODuration,Unit,TRS owl
```

OWL-Time provides the temporal concepts; UDC adds measure-specific observation and aggregation policies. Calendar quarters are UDC-defined groupings, not a claim that OWL-Time defines a quarter unit. UDC uses half-open intervals for overlap checks and calendar calculations.

For example, population may use sum across geography and lastNonEmpty across time. An interval total may sum over nonoverlapping periods. Ratios and interval averages require care; weighted-average inference and automatic ratio recomputation are not provided.

### Cube stages and analytical transformations

Different cube stages preserve the distinction between atomic observations, sparse joins, aggregate accumulators and calculated values. The query result is terminal rather than an implicitly re-aggregatable cube.

```mermaid
flowchart TD
    Source["SourceCube"]
    Canonical["CanonicalCube"]
    Sparse["SparseIntegratedCube<br/>join: left · right · full"]
    Agg["AggregatedCube"]
    Calc["CalculatedCube<br/>inputStage"]
    Result["QueryResult<br/>inputStage"]
    SparseObs["SparseIntegratedObservation"]
    Presence["JoinPresence<br/>left · right · sources?"]
    AggObs["AggregatedObservation"]
    AggValue["AggregatedMeasureValue<br/>value: number or null"]
    State["AggregateAccumulator<br/>sum · count · extremum?<br/>operator? · selectedPeriod?"]
    Provenance["MeasureProvenance"]
    CalcObs["CalculatedObservation"]
    CalcValue["CalculatedMeasureValue<br/>value: number or null"]
    CalcDef["CalculatedMeasureDefinition<br/>id · name · unit"]
    Expr["MeasureExpression<br/>measure · constant · binary"]

    Source -->|canonicalize| Canonical
    Canonical -->|inner join| Canonical
    Canonical -->|outer join| Sparse
    Canonical -->|aggregate or roll up| Agg
    Agg -->|further rollup| Agg
    Canonical -->|calculate| Calc
    Agg -->|calculate| Calc
    Sparse -->|calculate| Calc
    Canonical --> Result
    Agg --> Result
    Sparse --> Result
    Calc --> Result
    Sparse --> SparseObs
    SparseObs --> Presence
    Agg --> AggObs
    AggObs --> AggValue
    AggValue --> State
    AggValue -->|contributors| Provenance
    Calc --> CalcDef
    CalcDef --> Expr
    Calc --> CalcObs
    CalcObs --> CalcValue
    CalcValue -->|input contributors| Provenance
```

### Hierarchies and classification

Codelists express source vocabularies; hierarchies express relationships between canonical members. Rollups use an explicit revision-pinned hierarchy and retain evidence of the edges used.

```mermaid
flowchart TD
    Dim["Dimension"]
    CL["Codelist"]
    Coded["CodedMemberRef"]
    Member["Member"]
    Definition["HierarchyDefinition<br/>key · dimensionId · revision · edition?"]
    Input["HierarchyEdgeInput"]
    Hierarchy["Hierarchy<br/>key · dimensionId · revision · edition?"]
    Nav["NavigableHierarchy"]
    Edge["HierarchyEdge"]
    Prov["HierarchyProvenance"]
    Snapshot["DatasetSnapshot"]
    Evidence["HierarchyRollupEvidence<br/>key · dimensionId · revision · edition?"]
    Aggregate["AggregatedCube"]

    Coded --> CL
    Coded --> Dim
    Member --> Dim
    Definition --> Dim
    Definition --> Input
    Input -->|child and parent| Member
    Input --> Prov
    Definition -->|resolve| Hierarchy
    Nav -->|extends| Hierarchy
    Hierarchy --> Edge
    Edge -->|child| Member
    Edge -->|parent| Member
    Edge --> Prov
    Prov --> Snapshot
    Prov -->|source codes| Coded
    Aggregate --> Evidence
    Evidence -->|used edges| Edge
```

### Dataset coverage and geographic semantics

Coverage identifies which canonical members are observed, without requiring a numeric measure. Geographic datasets associate those same members with geometry references. The host can use the associations to render a map.

```mermaid
flowchart TD
    Stats["Statistical dataset"] --> Obs["Observations"]
    Coverage["Dataset coverage"] -->|resolve observed members| Members["Canonical spatial members"]
    Obs -->|coordinates| Members
    Geo["Geographic dataset<br/>GeoJSON or TopoJSON"] --> Geometry["Geometry references"]
    Geometry -->|canonical member identity| Members
    Members --> Association["Geographic association"]
    Association --> Map["Map visualization (host)"]
```

### Architectural summary

```mermaid
flowchart TD
    Dataset["Physical dataset"] --> Schema["Semantic schema"]
    Schema --> Dims["Dimensions"]
    Schema --> Measures["Measures"]
    Dims --> Codes["Codelists"]
    Dims --> Time["Native temporal mappings"]
    Schema --> Fixed["Fixed calendar coordinates"]
    Fixed --> Members
    Codes --> Con["Concordances"]
    Con --> Members["Canonical members"]
    Time --> Members
    Members --> Hierarchy["Hierarchies"]
    Members --> Coordinates["Coordinates"]
    Measures --> Values["Measure values"]
    Coordinates --> Obs["Observations"]
    Values --> Obs
    Prov["Source provenance"] --> Values
    Timing["Observation timing"] --> Prov
    Obs --> Cube["Canonical cube"]
    Cube --> Engine["UDC query engine"]
    Hierarchy --> Engine
    Policies["Aggregation policies"] --> Engine
    Engine --> Result["Query result"]
    Members --> Geography["Geographic association"]
    Members --> Coverage["Dataset coverage"]
```

<img width="1783" height="583" alt="image" src="https://github.com/user-attachments/assets/e5121df2-fc72-4235-9590-ebad8354f66a" />

## Install

Node.js 22+, ESM. No runtime dependencies.

```sh
npm install @vizhub/udc
```

## Query data

Describe what you want, not which datasets to join. The host provides authorized canonical source cubes and their metadata.

```ts
import {
  describeQuerySource,
  validateQuery,
  planQuery,
  executeQuery,
  createInMemoryProvider,
} from "@vizhub/udc";
import type { QuerySpec } from "@vizhub/udc";

// populationCube is a host-supplied, revision-pinned CanonicalCube.
const query: QuerySpec = {
  version: 1,
  dimensions: ["country", "year"],
  measures: ["population"],
};

const catalog = { sources: [describeQuerySource(populationCube)] };
validateQuery(query);
const plan = planQuery(query, catalog);
const result = await executeQuery(plan, {
  provider: createInMemoryProvider([populationCube]),
});
console.log(result.observations);
```

Create cubes from already-parsed rows, canonicalize members with reviewed mappings, then plan and execute queries. Each result preserves value provenance and snapshot identities. A physical measure field may declare explicit source missing-value tokens; an exact, case-sensitive match after trimming becomes a present null value with normal source provenance — not zero and not an absent coordinate.

UDC supports multi-source integration, explicit aggregation policies and overrides, slice/dice, hierarchy roll-up and drill-down, calculated measures, filters, ranking, ordering and limits. Geographic datasets can associate query observations with versioned GeoJSON or TopoJSON references without decoding geometry.

Dataset coverage queries identify observed coded members in a named dataset without requiring a measure. Resolve those members through a reviewed concordance and associate them with geographic references; incomplete coverage must not be interpreted as absence.

The host owns fetching, parsing, authorization, units, reviewed mappings and rendering. UDC does not infer hierarchy relations, resolve incompatible units or execute arbitrary expression strings.

## Run the example

```sh
git clone https://github.com/vizhub-studio/udc.git
cd udc
npm ci
npm run example
npm run check
```

The [population/GDP example](https://github.com/vizhub-studio/udc/blob/main/examples/population-gdp.mjs) uses bundled historical CSV samples and explicit concordances; the tests check results and provenance. These fixtures are not live or officially approved data.

## Documentation

UDC's research direction is a portable semantic correctness layer for statistical interoperability: **never silently manufacture comparability**. The following research and planning documents are proposals, not descriptions of additional implemented features.

- [Research synthesis and technical landscape](docs/research/README.md)
- [Planetary UDC: Digital Twin for Earth (long-term research)](docs/research/planetary-digital-twin.md) · [Proposed planetary architecture](docs/planning/planetary-architecture.md)
- [Proposed semantic architecture, conformance suite and engineering roadmap](docs/planning/README.md)

- [Temporal observation semantics](docs/temporal-observation-semantics.md) — calendar coordinates, fixed snapshot periods, and measurement timing
- [Semantic Web interoperability](docs/semantic-web-interoperability.md) — conceptual crosswalk with RDF Data Cube, Cube Schema and OWL-Time
- [Wikidata interoperability](docs/wikidata-interoperability.md) — proposed knowledge-graph-assisted semantic discovery and reviewed mappings
- [Quick start](https://github.com/vizhub-studio/udc/blob/main/docs/quickstart.md) — create and canonicalize cubes
- [Query walkthrough](https://github.com/vizhub-studio/udc/blob/main/docs/query-walkthrough.md) · [Query language reference](https://github.com/vizhub-studio/udc/blob/main/docs/query-language.md)
- [Dataset coverage queries](https://github.com/vizhub-studio/udc/blob/main/docs/coverage-queries.md) — query dimension-only coverage and resolve canonical members
- [Geographic datasets](https://github.com/vizhub-studio/udc/blob/main/docs/geographic-datasets.md) — map canonical members to geometry references
- [Concepts](https://github.com/vizhub-studio/udc/blob/main/docs/concepts.md) · [API](https://github.com/vizhub-studio/udc/blob/main/docs/api.md) · [OLAP contracts](https://github.com/vizhub-studio/udc/blob/main/docs/olap.md)
- [Limits and security](https://github.com/vizhub-studio/udc/blob/main/docs/limitations.md) · [Migration from UDC 2014](https://github.com/vizhub-studio/udc/blob/main/docs/migration-from-2014.md)
- [Contributing](https://github.com/vizhub-studio/udc/blob/main/CONTRIBUTING.md) · [Security reporting](https://github.com/vizhub-studio/udc/blob/main/SECURITY.md) · [Change log](https://github.com/vizhub-studio/udc/blob/main/CHANGELOG.md)

## History and license

This is the modern continuation of the original 2014 Universal Data Cube project by Curran Kelleher; it is usable without VizHub. The legacy implementation is preserved on the [historical branch](https://github.com/curran/udc/tree/gh-pages).

MIT — see [LICENSE](https://github.com/vizhub-studio/udc/blob/main/LICENSE) and [NOTICE](https://github.com/vizhub-studio/udc/blob/main/NOTICE.md).

### Native exact numeric coordinates

Declare a physical numeric dimension independently of a measure, code list, or calendar:

```ts
{ field: "Age", dimension: { id: "age", name: "Age" }, numeric: { unit: "years" } }
```

Values are finite JavaScript numbers, with safe-integer checks and underflow rejection. Equivalent spellings (e.g. `01`, `1.0`) have the same coordinate. Canonical IDs use `numericMemberId(value)` and can be decoded using `numericValueFromId(id)`; the dimension declares the exact, case-sensitive unit. Source spelling and row provenance are retained. Native numeric coordinates need no concordance; categorical dimensions still do.

Use `filters` with canonical member IDs for exact selection or `numericRanges: [{ dimensionId: "age", start: 0, end: 10, includeEnd: false }]` for numeric ranges (inclusive by default). Explicit dimension ordering and coverage-member ordering are numeric, not lexicographic. Sources with different numeric units or representations cannot join. A numeric axis can only be removed after selecting a single coordinate; direct reductions of multiple distinct numeric coordinates fail. Source pushdown is disabled for numeric sources in this release.

Intervals, unit conversion, automatic binning, numeric constant qualifiers, and quantitative rollups are intentionally deferred.

### Research direction: formal foundations

The proposed planetary UDC extends semantic interoperability toward conditional, independently checkable scientific computations. See [R08–R17](docs/research/research-problems.md), [formal kernel contracts](docs/planning/planetary-architecture.md), [proof-producing planner](docs/planning/semantic-query-planner.md) and [roadmap](docs/planning/roadmap.md). The 68 engineering candidates and 38 conformance scenarios are future work, not implemented capabilities. Current API and dependency-free core remain unchanged.
