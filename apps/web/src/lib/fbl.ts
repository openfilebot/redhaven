'use client'

/**
 * FBL large-file reading for gated media.
 *
 * A large sealed file is stored under one FBL root CID (`fcid` on the
 * record) whose manifest piece (`piece`) holds a CARv1 mapping each leaf
 * to its own piece. Readers resolve the root through haven-aol 0.3.0
 * (`parseManifestCar` / `leafPiecesFromManifest` / `createFblReader`):
 * manifest blocks come from the manifest piece itself, leaf bytes come
 * from each leaf's piece via the existing sealed fetch. No new on-chain
 * fields: the manifest index is the only discovery mechanism.
 */

export type FetchPieceBytes = (piece: string) => Promise<Uint8Array>

const READ_CHUNK = 1024 * 1024

/** Full stored (still-sealed) bytes for an FBL file, or null when legacy. */
export async function resolveFblSealedBytes(piece: string, fcid: string, fetchPiece: FetchPieceBytes): Promise<Uint8Array | null> {
  const sdk = await import('haven-aol')
  if (!sdk.isFblRootCandidate(fcid)) return null
  const manifest = await fetchPiece(piece)
  let blocks: Map<string, Uint8Array>
  try {
    blocks = sdk.parseManifestCar(manifest)
  } catch {
    return null
  }
  const leaves = sdk.leafPiecesFromManifest(fcid, blocks)
  if (!leaves) return null

  const leafBytes = new Map<string, Uint8Array>()
  for (const leaf of leaves) leafBytes.set(leaf.cid, await fetchPiece(leaf.piece))

  const reader = sdk.createFblReader({
    rootCid: sdk.cidStrToBytes(fcid),
    fetchBlock: (cid: Uint8Array) => {
      const fromManifest = blocks.get([...cid].map((b) => b.toString(16).padStart(2, '0')).join(''))
      if (fromManifest) return fromManifest
      const leaf = leafBytes.get(sdk.cidBytesToStr(cid))
      if (leaf) return leaf
      throw new Error(`FBL block ${sdk.cidBytesToStr(cid)} not in manifest or leaf pieces`)
    },
  })
  const total = reader.size()
  const out = new Uint8Array(total)
  for (let off = 0; off < total; off += READ_CHUNK) {
    out.set(reader.readRange(off, Math.min(READ_CHUNK, total - off)), off)
  }
  return out
}
