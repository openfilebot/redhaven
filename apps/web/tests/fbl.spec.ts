import { describe, expect, it } from 'vitest'
import { createRequire } from 'node:module'
import { fblStoredSource } from 'haven-aol/stream'

const require = createRequire(import.meta.url)
const FIXTURE = require('../../../vendor/haven-aol/tests/fixtures/fbl-manifest.json')
const unhex = (s: string) => new Uint8Array(Buffer.from(s, 'hex'))

async function collect(source: { size: number; openRange(o: number, l: number): Promise<ReadableStream<Uint8Array>> }): Promise<Uint8Array> {
  const stream = await source.openRange(0, source.size)
  const reader = stream.getReader(); const parts: Uint8Array[] = []
  for (;;) { const { done, value } = await reader.read(); if (done) break; parts.push(value) }
  const out = new Uint8Array(source.size); let off = 0
  for (const c of parts) { out.set(c, off); off += c.length }
  return out
}

describe('fblStoredSource (shared haven-aol/stream)', () => {
  for (const name of ['flat', 'nested'] as const) {
    it(`reassembles the ${name} file from its leaf pieces`, async () => {
      const v = FIXTURE[name]
      const pieces = new Map<string, Uint8Array>([
        ...v.leaves.map((l: { piece: string; pieceBytesHex: string }) => [l.piece, unhex(l.pieceBytesHex)]),
      ])
      const source = await fblStoredSource({
        rootCid: v.rootCid, manifestBytes: unhex(v.manifestPieceHex),
        fetchPiece: async (pc) => { const b = pieces.get(pc); if (!b) throw new Error(`missing piece ${pc}`); return b },
      })
      expect(source).not.toBeNull()
      expect(await collect(source!)).toEqual(unhex(v.fileHex))
    })
  }
  it('returns null for a manifest without an index (single-piece)', async () => {
    const source = await fblStoredSource({
      rootCid: FIXTURE.noIndexRootCid, manifestBytes: unhex(FIXTURE.noIndexManifestPieceHex),
      fetchPiece: async () => { throw new Error('should not fetch') },
    })
    expect(source).toBeNull()
  })
})
