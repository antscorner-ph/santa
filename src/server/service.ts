import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { LIMITS, sanitizeDraft, type PublicWishlist, type WishlistDraft } from '~/lib/wishlist'

/** What is persisted. `editKeyHash` never leaves the server. */
export type StoredWishlist = PublicWishlist & { editKeyHash: string }

export interface WishlistStore {
  list(): Promise<StoredWishlist[]>
  get(id: string): Promise<StoredWishlist | null>
  put(record: StoredWishlist): Promise<void>
  remove(id: string): Promise<void>
}

export type ServiceErrorCode = 'invalid' | 'not_found' | 'forbidden' | 'full'

export class ServiceError extends Error {
  constructor(
    public code: ServiceErrorCode,
    message: string,
  ) {
    super(message)
    this.name = 'ServiceError'
  }
}

const ID_PATTERN = /^[A-Za-z0-9_-]{8,32}$/
const KEY_PATTERN = /^[A-Za-z0-9_-]{43}$/

export const isValidId = (id: unknown): id is string => typeof id === 'string' && ID_PATTERN.test(id)
export const isValidKey = (key: unknown): key is string => typeof key === 'string' && KEY_PATTERN.test(key)

const hashKey = (key: string) => createHash('sha256').update(key).digest('hex')

function keyMatches(key: string, expectedHash: string): boolean {
  const actual = Buffer.from(hashKey(key), 'hex')
  const expected = Buffer.from(expectedHash, 'hex')
  return actual.length === expected.length && timingSafeEqual(actual, expected)
}

const toPublic = ({ editKeyHash: _hash, ...rest }: StoredWishlist): PublicWishlist => rest

function cleanDraft(input: unknown): WishlistDraft {
  const draft = sanitizeDraft(input)
  if (!draft.name) throw new ServiceError('invalid', 'Add your name so people know whose list this is.')
  return draft
}

export function createWishlistService(store: WishlistStore, now: () => Date = () => new Date()) {
  async function requireOwned(id: unknown, key: unknown): Promise<StoredWishlist> {
    if (!isValidId(id)) throw new ServiceError('not_found', 'That wishlist does not exist.')
    const record = await store.get(id)
    if (!record) throw new ServiceError('not_found', 'That wishlist does not exist.')
    if (!isValidKey(key) || !keyMatches(key, record.editKeyHash)) {
      throw new ServiceError('forbidden', 'Only the person who made this wishlist can change it.')
    }
    return record
  }

  return {
    async list(): Promise<PublicWishlist[]> {
      const records = await store.list()
      return records
        .map(toPublic)
        .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }))
    },

    async get(id: unknown): Promise<PublicWishlist | null> {
      if (!isValidId(id)) return null
      const record = await store.get(id)
      return record ? toPublic(record) : null
    },

    /** Returns the saved list and the edit key. The key is shown once and only its hash is stored. */
    async create(input: unknown): Promise<{ wishlist: PublicWishlist; editKey: string }> {
      const draft = cleanDraft(input)
      const existing = await store.list()
      if (existing.length >= LIMITS.wishlists) {
        throw new ServiceError('full', 'The board is full. Ask the organiser to clear out old lists.')
      }
      const editKey = randomBytes(32).toString('base64url')
      const timestamp = now().toISOString()
      const record: StoredWishlist = {
        id: randomBytes(9).toString('base64url'),
        ...draft,
        createdAt: timestamp,
        updatedAt: timestamp,
        editKeyHash: hashKey(editKey),
      }
      await store.put(record)
      return { wishlist: toPublic(record), editKey }
    },

    async update(id: unknown, key: unknown, input: unknown): Promise<PublicWishlist> {
      const record = await requireOwned(id, key)
      const next: StoredWishlist = { ...record, ...cleanDraft(input), updatedAt: now().toISOString() }
      await store.put(next)
      return toPublic(next)
    },

    async remove(id: unknown, key: unknown): Promise<void> {
      const record = await requireOwned(id, key)
      await store.remove(record.id)
    },

    async canEdit(id: unknown, key: unknown): Promise<boolean> {
      try {
        await requireOwned(id, key)
        return true
      } catch {
        return false
      }
    },
  }
}

export type WishlistService = ReturnType<typeof createWishlistService>

/** Simple in-memory store, used by tests. */
export function createMemoryStore(): WishlistStore & { records: Map<string, StoredWishlist> } {
  const records = new Map<string, StoredWishlist>()
  return {
    records,
    list: async () => [...records.values()].map((r) => structuredClone(r)),
    get: async (id) => structuredClone(records.get(id) ?? null),
    put: async (record) => void records.set(record.id, structuredClone(record)),
    remove: async (id) => void records.delete(id),
  }
}
