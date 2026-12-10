import { createWishlistService, ServiceError, type WishlistService } from './service'
import { createStoreFromEnv } from './store.server'

let service: WishlistService | undefined

export const getService = () => (service ??= createWishlistService(createStoreFromEnv()))

/** Turns service errors into messages safe to show; hides anything unexpected. */
export async function run<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn()
  } catch (error) {
    if (error instanceof ServiceError) throw new Error(error.message)
    console.error('[wishlists]', error)
    throw new Error('Something went wrong with the wishlists. Please try again.')
  }
}
