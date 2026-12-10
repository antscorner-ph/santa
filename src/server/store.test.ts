// @vitest-environment node
import { mkdtemp, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createFileStore, createStoreFromEnv } from './store.server'
import type { StoredWishlist } from './service'

const record = (id: string, name = 'Ant'): StoredWishlist => ({
  id,
  name,
  items: [{ id: 'i1', title: 'Socks' }],
  createdAt: '2026-12-10T00:00:00.000Z',
  updatedAt: '2026-12-10T00:00:00.000Z',
  editKeyHash: 'a'.repeat(64),
})

describe('file store', () => {
  let dir: string
  beforeEach(async () => {
    dir = await mkdtemp(path.join(tmpdir(), 'ants-corner-'))
  })
  afterEach(() => rm(dir, { recursive: true, force: true }))

  it('saves one JSON file per wishlist and reads them back', async () => {
    const store = createFileStore(path.join(dir, 'wishlists'))
    expect(await store.list()).toEqual([])

    await store.put(record('abcdefgh1'))
    await store.put(record('abcdefgh2', 'Bea'))
    await store.put({ ...record('abcdefgh1'), name: 'Ant B' })

    expect((await readdir(path.join(dir, 'wishlists'))).sort()).toEqual(['abcdefgh1.json', 'abcdefgh2.json'])
    expect((await store.get('abcdefgh1'))?.name).toBe('Ant B')
    expect((await store.list()).map((r) => r.name).sort()).toEqual(['Ant B', 'Bea'])

    await store.remove('abcdefgh1')
    expect(await store.get('abcdefgh1')).toBeNull()
  })

  it('refuses ids that could escape the data folder', async () => {
    const store = createFileStore(dir)
    await expect(store.get('../secrets')).rejects.toThrow(/Invalid wishlist id/)
  })
})

describe('store selection', () => {
  it('fails loudly on Vercel when Supabase is not configured', () => {
    expect(() => createStoreFromEnv({ VERCEL: '1' })).toThrow(/SUPABASE_URL/)
  })

  it('uses Supabase when the URL and a server key are set', () => {
    const store = createStoreFromEnv({ VERCEL: '1', SUPABASE_URL: 'http://127.0.0.1:54321', SUPABASE_SECRET_KEY: 'sb_secret_x' })
    expect(store).toBeDefined()
  })
})
