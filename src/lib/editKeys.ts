/**
 * Edit keys for wishlists created in this browser. Holding a key is what lets you edit a list;
 * there are no accounts.
 */
const STORAGE_KEY = 'ants-corner:edit-keys:v1'

type KeyMap = Record<string, string>

function readAll(): KeyMap {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}')
    return parsed && typeof parsed === 'object' ? (parsed as KeyMap) : {}
  } catch {
    return {}
  }
}

function writeAll(map: KeyMap): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(map))
    return true
  } catch {
    return false
  }
}

export const getEditKey = (id: string): string | undefined => readAll()[id]

export const ownedIds = (): string[] => Object.keys(readAll())

export const rememberEditKey = (id: string, key: string): boolean => writeAll({ ...readAll(), [id]: key })

export function forgetEditKey(id: string): void {
  const { [id]: _removed, ...rest } = readAll()
  writeAll(rest)
}

/** Private link that lets the owner edit from another device. */
export const buildEditUrl = (origin: string, id: string, key: string) =>
  `${origin}/w/${encodeURIComponent(id)}/edit#key=${encodeURIComponent(key)}`

/** Reads a key passed in an edit link fragment (#key=...). */
export function keyFromHash(hash: string): string | undefined {
  return new URLSearchParams(hash.replace(/^#/, '')).get('key') ?? undefined
}
