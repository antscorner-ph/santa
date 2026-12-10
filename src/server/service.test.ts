// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { LIMITS } from '~/lib/wishlist'
import { createMemoryStore, createWishlistService } from './service'

const setup = () => {
  const store = createMemoryStore()
  return { store, service: createWishlistService(store, () => new Date('2026-12-10T12:00:00Z')) }
}

const draft = { name: '  Ant  ', items: [{ id: 'a', title: 'Socks', price: '$15' }] }

describe('wishlist service', () => {
  it('creates a list anyone can read, without exposing the edit key or its hash', async () => {
    const { store, service } = setup()
    const { wishlist, editKey } = await service.create(draft)

    expect(wishlist).toMatchObject({ name: 'Ant', items: [{ title: 'Socks', price: '$15' }] })
    expect(editKey).toMatch(/^[A-Za-z0-9_-]{43}$/)
    expect(wishlist).not.toHaveProperty('editKeyHash')

    const stored = store.records.get(wishlist.id)!
    expect(stored.editKeyHash).toMatch(/^[a-f0-9]{64}$/)
    expect(JSON.stringify(stored)).not.toContain(editKey)

    const listed = await service.list()
    expect(listed).toEqual([wishlist])
    expect(listed[0]).not.toHaveProperty('editKeyHash')
    expect(await service.get(wishlist.id)).toEqual(wishlist)
  })

  it('lists every member alphabetically', async () => {
    const { service } = setup()
    for (const name of ['zoe', 'Ant', 'bea']) await service.create({ name, items: [] })
    expect((await service.list()).map((w) => w.name)).toEqual(['Ant', 'bea', 'zoe'])
  })

  it('requires a name', async () => {
    const { service } = setup()
    await expect(service.create({ name: '   ', items: [] })).rejects.toMatchObject({ code: 'invalid' })
  })

  it('lets only the edit key holder update or delete', async () => {
    const { service } = setup()
    const { wishlist, editKey } = await service.create(draft)
    const other = await service.create({ name: 'Bea', items: [] })

    await expect(service.update(wishlist.id, other.editKey, { name: 'Hacked', items: [] })).rejects.toMatchObject({
      code: 'forbidden',
    })
    await expect(service.update(wishlist.id, 'not-a-key', { name: 'Hacked', items: [] })).rejects.toMatchObject({
      code: 'forbidden',
    })
    await expect(service.remove(wishlist.id, undefined)).rejects.toMatchObject({ code: 'forbidden' })
    expect(await service.canEdit(wishlist.id, other.editKey)).toBe(false)
    expect(await service.canEdit(wishlist.id, editKey)).toBe(true)

    const updated = await service.update(wishlist.id, editKey, { name: 'Ant B', items: [] })
    expect(updated).toMatchObject({ id: wishlist.id, name: 'Ant B', items: [], createdAt: wishlist.createdAt })

    await service.remove(wishlist.id, editKey)
    expect(await service.get(wishlist.id)).toBeNull()
    expect((await service.list()).map((w) => w.name)).toEqual(['Bea'])
  })

  it('rejects unknown or malformed ids without touching the store', async () => {
    const { service } = setup()
    expect(await service.get('../../etc/passwd')).toBeNull()
    await expect(service.update('missing-id-123', 'x', draft)).rejects.toMatchObject({ code: 'not_found' })
  })

  it('cleans untrusted input: unsafe links dropped, long text clipped', async () => {
    const { service } = setup()
    const { wishlist } = await service.create({
      name: 'A'.repeat(500),
      items: [
        { title: 'Bad', link: 'javascript:alert(1)' },
        { title: 'Ok', link: 'shop.example/gift' },
        { title: '' },
        'junk',
      ],
    })
    expect(wishlist.name).toHaveLength(LIMITS.name)
    expect(wishlist.items.map((i) => [i.title, i.link])).toEqual([
      ['Bad', undefined],
      ['Ok', 'https://shop.example/gift'],
    ])
  })

  it('stops accepting new lists when the board is full', async () => {
    const { store, service } = setup()
    const { wishlist } = await service.create(draft)
    const template = store.records.get(wishlist.id)!
    for (let i = 1; i < LIMITS.wishlists; i++) {
      store.records.set(`filler-${i}`, { ...template, id: `filler-${i}` })
    }
    await expect(service.create(draft)).rejects.toMatchObject({ code: 'full' })
  })
})
