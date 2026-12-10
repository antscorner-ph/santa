import { mkdir, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { isValidId, type StoredWishlist, type WishlistStore } from './service'

type WishlistRow = {
  id: string
  name: string
  items: StoredWishlist['items']
  edit_key_hash: string
  created_at: string
  updated_at: string
}

const COLUMNS = 'id, name, items, edit_key_hash, created_at, updated_at'

const fromRow = (row: WishlistRow): StoredWishlist => ({
  id: row.id,
  name: row.name,
  items: row.items,
  editKeyHash: row.edit_key_hash,
  createdAt: new Date(row.created_at).toISOString(),
  updatedAt: new Date(row.updated_at).toISOString(),
})

const toRow = (record: StoredWishlist): WishlistRow => ({
  id: record.id,
  name: record.name,
  items: record.items,
  edit_key_hash: record.editKeyHash,
  created_at: record.createdAt,
  updated_at: record.updatedAt,
})

/**
 * Supabase store: one row per wishlist in `public.wishlists`.
 * Must be given a service-role/secret key; the table is closed to the public API roles.
 */
export function createSupabaseStore(client: SupabaseClient): WishlistStore {
  const table = () => client.from('wishlists')
  const check = (error: { message: string } | null, action: string) => {
    if (error) throw new Error(`Supabase ${action} failed: ${error.message}`)
  }

  return {
    async list() {
      const { data, error } = await table().select(COLUMNS).returns<WishlistRow[]>()
      check(error, 'list')
      return (data ?? []).map(fromRow)
    },
    async get(id) {
      const { data, error } = await table().select(COLUMNS).eq('id', id).maybeSingle<WishlistRow>()
      check(error, 'get')
      return data ? fromRow(data) : null
    },
    async put(record) {
      const { error } = await table().upsert(toRow(record))
      check(error, 'save')
    },
    async remove(id) {
      const { error } = await table().delete().eq('id', id)
      check(error, 'delete')
    },
  }
}

/** Local JSON files for development without Supabase: data/wishlists/<id>.json. */
export function createFileStore(dir: string): WishlistStore {
  const fileFor = (id: string) => {
    if (!isValidId(id)) throw new Error(`Invalid wishlist id: ${id}`)
    return path.join(dir, `${id}.json`)
  }

  async function read(file: string): Promise<StoredWishlist | null> {
    try {
      return JSON.parse(await readFile(file, 'utf8')) as StoredWishlist
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null
      throw error
    }
  }

  return {
    async list() {
      let names: string[]
      try {
        names = await readdir(dir)
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') return []
        throw error
      }
      const records = await Promise.all(
        names.filter((n) => n.endsWith('.json')).map((n) => read(path.join(dir, n))),
      )
      return records.filter((r): r is StoredWishlist => r !== null)
    },
    get: async (id) => read(fileFor(id)),
    async put(record) {
      await mkdir(dir, { recursive: true })
      const file = fileFor(record.id)
      // Write then rename so a crash never leaves half a file.
      const tmp = `${file}.${process.pid}.tmp`
      await writeFile(tmp, JSON.stringify(record, null, 2))
      await rename(tmp, file)
    },
    async remove(id) {
      await rm(fileFor(id), { force: true })
    },
  }
}

/**
 * Picks storage from the environment:
 * - SUPABASE_URL + SUPABASE_SECRET_KEY (or SUPABASE_SERVICE_ROLE_KEY): Supabase
 * - otherwise, locally: JSON files in DATA_DIR (default ./data/wishlists)
 * - otherwise, on Vercel: a clear configuration error
 */
export function createStoreFromEnv(env: NodeJS.ProcessEnv = process.env): WishlistStore {
  const url = env.SUPABASE_URL
  const key = env.SUPABASE_SECRET_KEY ?? env.SUPABASE_SERVICE_ROLE_KEY
  if (url && key) {
    return createSupabaseStore(
      createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }),
    )
  }
  if (env.VERCEL) {
    throw new Error(
      'Storage is not configured. Set SUPABASE_URL and SUPABASE_SECRET_KEY (or SUPABASE_SERVICE_ROLE_KEY) in Vercel.',
    )
  }
  return createFileStore(env.DATA_DIR ?? path.join(process.cwd(), 'data', 'wishlists'))
}
