import { describe, expect, it } from 'vitest'
import { createRequire } from 'node:module'
import { resolveFblSealedBytes } from '../src/lib/fbl'

const require = createRequire(import.meta.url)
const FIXTURE = require('../../../vendor/haven-aol/tests/fixtures/fbl-manifest.json')
const unhex = (s: string) => new Uint8Array(Buffer.from(s, 'hex'))

describe('resolveFblSealedBytes', () => {
  for (const name of ['flat', 'nested'] as const) {
    it(`reassembles the ${name} file from its leaf pieces`, async () => {
      const v = FIXTURE[name]
      const pieces = new Map<string, Uint8Array>([
        [v.manifestPieceCid, unhex(v.manifestPieceHex)],
        ...v.leaves.map((l: { piece: string; pieceBytesHex: string }) => [l.piece, unhex(l.pieceBytesHex)]),
      ])
      const out = await resolveFblSealedBytes(v.manifestPieceCid, v.rootCid, async (p) => {
        const b = pieces.get(p)
        if (!b) throw new Error(`missing piece ${p}`)
        return b
      })
      expect(out).toEqual(unhex(v.fileHex))
    })
  }

  it('returns null for a manifest without an index (legacy)', async () => {
    const out = await resolveFblSealedBytes(
      FIXTURE.noIndexManifestPieceCid,
      FIXTURE.noIndexRootCid,
      async () => unhex(FIXTURE.noIndexManifestPieceHex),
    )
    expect(out).toBeNull()
  })

  it('returns null when the fcid is not an FBL root candidate', async () => {
    let fetched = false
    const out = await resolveFblSealedBytes('baga-x', 'bafybeigdyrzt5sfp7udm7hu76uh7y26nf3efuylqabf3oclgtqy55fbzdi', async () => {
      fetched = true
      return new Uint8Array()
    })
    expect(out).toBeNull()
    expect(fetched).toBe(false)
  })
})
