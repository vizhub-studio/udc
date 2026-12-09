# Virtualized planetary execution and compact provenance

Status: proposed adapter contracts, not measured UDC scalability.

## Scaling model

For N spatial cells, 50 float32 variables, 20 vertical levels and 24 hourly samples, bytes/day = N * 50 * 20 * 24 * 4. This is a simplified dense uncompressed stream, not measured production data.

| Grid example | Cells | Decimal TB/day | Binary TiB/day |
| --- | ---: | ---: | ---: |
| 0.25 degree example | 1,038,240 | 0.0997 | 0.0907 |
| HEALPix example | 50,331,648 | 4.8318 | 4.3945 |
| Fine global example | 805,306,368 | 77.3094 | 70.3125 |

The last row is about 28.22 decimal PB/year or 25.06 PiB/year (365 days). Cell counts depend on actual grid and pole convention; the labels are approximate resolutions. Compression, ensembles, levels per variable and temporal cadence change volume.

At 1 decimal PB/day of float32 samples, N=2.5e14 cells. Illustrative lineage budget:

| Granularity | Assumption | Daily metadata |
| --- | --- | ---: |
| Cell | 64 bytes/cell | 16 PB |
| Chunk | 16 decimal MB; 128 bytes/chunk | 8 GB |
| Shard | 256 chunks = 4.096 GB; 128 bytes/shard | 31.25 MB |

The last number models leaf records only (about 244,141 shards); it excludes internal Merkle nodes, indexing, retention, proofs, mapping metadata and replication. A full binary tree with equally sized internal records roughly doubles that component. The suggested <50 MB/day target is a leaf-budget experiment, not a guarantee for total lineage. Report complete measured overhead separately.

## External provider profiles

Polytope/GribJump extracts selected features directly from production-layout GRIB. ECMWF's published example reports a 5.5 MB JSON point series from roughly 770 GB of global data in under five seconds; a later ECMWF article uses GiB for a related benchmark. Preserve source-specific units and benchmark conditions. No claim of UDC throughput or zero byte movement. Direct byte-range extraction still reads/decodes necessary data.

VirtualiZarr/Kerchunk create virtual references to underlying archives; Zarr v3 supports indexed sharding; Icechunk snapshots version array state. Iceberg v3 defines geometry/geography types with CRS metadata. GeoParquet, Parquet versions and reader support must be pinned per profile; no assumed support based on file extension. Virtualization avoids wholesale duplication, not all copying or computation.

```ts
interface ExternalAssetRef {
  provider: SemanticId;
  asset: SemanticId;
  snapshot: RevisionId;
  schema: RevisionId;
  support: RevisionId;
  digest?: { algorithm: SemanticId; value: string };
  retentionPolicy: SemanticId;
}
interface CapabilityEvidence {
  profile: RevisionId;
  operation: SemanticId;
  asset: ExternalAssetRef;
  exactness: "exact" | "boundedApproximation";
  coverage: "complete" | "declaredPartial";
  errorBound?: string;
}
```

Host binds authorized handles, never raw secrets. Verify profile/version, snapshot retention, exact support and returned completeness. Reject unsupported pushdown, missing ranges, stale revisions, unexpected approximation and output budget overflow. A partial result must be explicitly requested and cannot imply global absence. Preserve v1 bounds for core materialized input/output.

## Merkle lineage

```mermaid
flowchart TD
    Manifest["Semantic manifest and query digest"] --> Plan["Versioned operation DAG"]
    Plan --> Snapshot["Pinned external snapshot"]
    Snapshot --> Root["Merkle root and canonical encoding"]
    Root --> ShardA["Shard digest and range"]
    Root --> ShardB["Shard digest and range"]
    ShardA --> Cell["Selected coordinates and decoding recipe"]
```

Pin digest algorithm, canonical serialization, coordinate-to-shard mapping, range/index metadata, codec/version, source snapshot, operation parameters, crosswalk/measure revisions and execution environment. A snapshot ID is not necessarily a content hash; a signature attests to a claim, not data correctness. A digest alone cannot recover deleted data. Verify inclusion proofs and detect tampering, mismatched algorithms, missing objects, expired snapshots, unauthorized evidence and unsupported reconstruction. Host owns storage and crypto, retention and key rotation.

Test bounded synthetic assets first; then optional external point/polygon/trajectory benchmarks with measured transfer bytes, latency, memory, total lineage bytes and reconstruction. Do not require access to a particular proprietary 770 GB dataset for unit tests. See [conformance](planetary-conformance.md) and [research references](../research/references.md).
