// @vitest-environment node
import { createClient } from '@supabase/supabase-js'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createMemoryStore, createWishlistService } from './service'
import { createSupabaseStore } from './store.server'

/**
 * Runs against a real Supabase (e.g. `supabase start`):
 *   SUPABASE_TEST_URL=http://127.0.0.1:54321 SUPABASE_TEST_SECRET_KEY=sb_secret_... \
 *   SUPABASE_TEST_PUBLISHABLE_KEY=sb_publishable_... npm test
 * Skipped when those variables are not set.
 */
const url = process.env.SUPABASE_TEST_URL
const secret = process.env.SUPABASE_TEST_SECRET_KEY
const publishable = process.env.SUPABASE_TEST_PUBLISHABLE_KEY

describe.skipIf(!url || !secret)('supabase store (integration)', () => {
  // Created lazily: describe bodies run even when the suite is skipped.
  const admin = url && secret ? createClient(url, secret, { auth: { persistSession: false } }) : null!
  const store = createSupabaseStore(admin)
  const service = createWishlistService(store)
  const created: string[] = []

  const cleanup = async () => {
    if (created.length) await admin.from('wishlists').delete().in('id', created)
  }
  beforeAll(cleanup)
  afterAll(cleanup)

  it('creates, lists, updates and deletes through the service', async () => {
    const { wishlist, editKey } = await service.create({
      name: 'Integration Ant',
      items: [{ id: 'i1', title: 'Socks', link: 'shop.example/socks', price: '$15', note: 'Size M' }],
    })
    created.push(wishlist.id)

    expect(await service.get(wishlist.id)).toEqual(wishlist)
    expect((await service.list()).some((w) => w.id === wishlist.id)).toBe(true)

    const updated = await service.update(wishlist.id, editKey, { name: 'Integration Ant B', items: [] })
    expect(updated.createdAt).toBe(wishlist.createdAt)
    expect((await store.get(wishlist.id))?.name).toBe('Integration Ant B')

    await expect(service.update(wishlist.id, 'x'.repeat(43), { name: 'Nope', items: [] })).rejects.toMatchObject({
      code: 'forbidden',
    })

    await service.remove(wishlist.id, editKey)
    expect(await store.get(wishlist.id)).toBeNull()
  })

  it('stores exactly what the memory store would (round-trip fidelity)', async () => {
    const memory = createMemoryStore()
    const record = {
      id: 'roundtrip-' + Math.random().toString(36).slice(2, 10),
      name: 'Bea — ñ 日本 🎄',
      items: [{ id: 'a', title: 'Mug', note: 'Line 1\nLine 2' }],
      editKeyHash: 'b'.repeat(64),
      createdAt: '2026-12-10T12:00:00.000Z',
      updatedAt: '2026-12-10T12:30:00.000Z',
    }
    created.push(record.id)
    await store.put(record)
    await memory.put(record)
    expect(await store.get(record.id)).toEqual(await memory.get(record.id))
  })

  it.skipIf(!publishable)('blocks the public API key from reading or writing wishlists', async () => {
    const anon = createClient(url!, publishable!, { auth: { persistSession: false } })
    const read = await anon.from('wishlists').select('id').limit(1)
    expect(read.error?.code).toBe('42501')
    const write = await anon.from('wishlists').insert({ id: 'anonwrite1', name: 'x', edit_key_hash: 'c'.repeat(64) })
    expect(write.error?.code).toBe('42501')
  })
})
