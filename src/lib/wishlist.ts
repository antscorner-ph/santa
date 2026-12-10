export type WishItem = {
  id: string
  title: string
  link?: string
  price?: string
  note?: string
}

/** What a member writes: their name and gift ideas. */
export type WishlistDraft = {
  name: string
  items: WishItem[]
}

/** A saved wishlist as everyone on the board sees it. */
export type PublicWishlist = WishlistDraft & {
  id: string
  createdAt: string
  updatedAt: string
}

export const LIMITS = {
  name: 60,
  itemTitle: 120,
  link: 2000,
  price: 30,
  note: 500,
  items: 50,
  /** Max wishlists on the board, so an open page can't be filled without bound. */
  wishlists: 300,
} as const

export const emptyDraft = (): WishlistDraft => ({ name: '', items: [] })

export function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  return Math.random().toString(36).slice(2) + Date.now().toString(36)
}

/**
 * Returns a normalized http(s) URL, or undefined if the input is not a safe web link.
 * Bare domains like "example.com/gift" get an https:// prefix.
 */
export function safeLink(raw: string | undefined): string | undefined {
  const value = raw?.trim()
  if (!value) return undefined
  const candidate = /^[a-z][a-z\d+.-]*:/i.test(value) ? value : `https://${value}`
  try {
    const url = new URL(candidate)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return undefined
    if (!url.hostname.includes('.')) return undefined
    return url.toString()
  } catch {
    return undefined
  }
}

const clip = (value: unknown, max: number): string | undefined => {
  if (typeof value !== 'string') return undefined
  const trimmed = value.trim()
  return trimmed ? trimmed.slice(0, max) : undefined
}

/** Coerces untrusted input into a valid draft. Runs on both client and server. */
export function sanitizeDraft(input: unknown): WishlistDraft {
  if (!input || typeof input !== 'object') return emptyDraft()
  const raw = input as { name?: unknown; items?: unknown }
  const items = Array.isArray(raw.items) ? raw.items : []
  return {
    name: clip(raw.name, LIMITS.name) ?? '',
    items: items
      .slice(0, LIMITS.items)
      .map((item): WishItem | undefined => {
        if (!item || typeof item !== 'object') return undefined
        const r = item as Record<string, unknown>
        const title = clip(r.title, LIMITS.itemTitle)
        if (!title) return undefined
        return {
          id: clip(r.id, 64) ?? newId(),
          title,
          link: safeLink(clip(r.link, LIMITS.link)),
          price: clip(r.price, LIMITS.price),
          note: clip(r.note, LIMITS.note),
        }
      })
      .filter((item): item is WishItem => item !== undefined),
  }
}

export function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) {
    return list
  }
  const next = list.slice()
  const [moved] = next.splice(from, 1)
  next.splice(to, 0, moved as T)
  return next
}

export function linkLabel(link: string): string {
  try {
    return new URL(link).hostname.replace(/^www\./, '')
  } catch {
    return link
  }
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  const letters = parts.length > 1 ? [parts[0]![0], parts[parts.length - 1]![0]] : [parts[0]?.[0]]
  return letters.join('').toUpperCase() || '?'
}
