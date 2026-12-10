import { createServerFn } from '@tanstack/react-start'
import { getService, run } from './runtime.server'

const asObject = (input: unknown): Record<string, unknown> =>
  input && typeof input === 'object' ? (input as Record<string, unknown>) : {}

const ownerInput = (input: { id: string; editKey: string }) => {
  const raw = asObject(input)
  return { id: raw.id, editKey: raw.editKey }
}

export const listWishlists = createServerFn({ method: 'GET' }).handler(() =>
  run(() => getService().list()),
)

export const getWishlist = createServerFn({ method: 'GET' })
  .validator((input: { id: string }) => ({ id: asObject(input).id }))
  .handler(({ data }) => run(() => getService().get(data.id)))

export const createWishlist = createServerFn({ method: 'POST' })
  .validator((input: { draft: unknown }) => ({ draft: asObject(input).draft }))
  .handler(({ data }) => run(() => getService().create(data.draft)))

export const updateWishlist = createServerFn({ method: 'POST' })
  .validator((input: { id: string; editKey: string; draft: unknown }) => ({
    ...ownerInput(input),
    draft: asObject(input).draft,
  }))
  .handler(({ data }) => run(() => getService().update(data.id, data.editKey, data.draft)))

export const deleteWishlist = createServerFn({ method: 'POST' })
  .validator(ownerInput)
  .handler(({ data }) => run(() => getService().remove(data.id, data.editKey)))

export const checkEditKey = createServerFn({ method: 'POST' })
  .validator(ownerInput)
  .handler(({ data }) => run(() => getService().canEdit(data.id, data.editKey)))
