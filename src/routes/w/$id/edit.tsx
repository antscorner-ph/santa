import { useEffect, useState } from 'react'
import { Link, createFileRoute, notFound, useNavigate, useRouter } from '@tanstack/react-router'
import { SiteHeader } from '~/components/SiteHeader'
import { WishlistEditor } from '~/components/WishlistEditor'
import { forgetEditKey, getEditKey, keyFromHash, rememberEditKey } from '~/lib/editKeys'
import { checkEditKey, deleteWishlist, getWishlist, updateWishlist } from '~/server/wishlists'

export const Route = createFileRoute('/w/$id/edit')({
  loader: async ({ params }) => {
    const wishlist = await getWishlist({ data: { id: params.id } })
    if (!wishlist) throw notFound()
    return wishlist
  },
  head: () => ({
    meta: [{ title: 'Edit my wishlist · Ants Corner' }, { name: 'robots', content: 'noindex' }],
  }),
  component: EditWishlistPage,
})

type Access = { status: 'checking' } | { status: 'denied' } | { status: 'ok'; key: string }

function EditWishlistPage() {
  const wishlist = Route.useLoaderData()
  const navigate = useNavigate()
  const router = useRouter()
  const [access, setAccess] = useState<Access>({ status: 'checking' })

  useEffect(() => {
    let cancelled = false
    // A private edit link carries the key in the fragment; adopt it, then remove it from the URL bar.
    const linkKey = keyFromHash(window.location.hash)
    if (linkKey) {
      window.history.replaceState(window.history.state, '', window.location.pathname)
    }
    const key = linkKey ?? getEditKey(wishlist.id)
    if (!key) {
      setAccess({ status: 'denied' })
      return
    }
    checkEditKey({ data: { id: wishlist.id, editKey: key } })
      .then((ok) => {
        if (cancelled) return
        if (ok) {
          rememberEditKey(wishlist.id, key)
          setAccess({ status: 'ok', key })
        } else {
          if (!linkKey) forgetEditKey(wishlist.id)
          setAccess({ status: 'denied' })
        }
      })
      .catch(() => !cancelled && setAccess({ status: 'denied' }))
    return () => {
      cancelled = true
    }
  }, [wishlist.id])

  return (
    <div className="page">
      <SiteHeader tagline="Edit your wishlist." />
      <main className="layout layout-single">
        {access.status === 'checking' && (
          <section className="card empty" aria-busy="true">
            <p>Checking this is your list…</p>
          </section>
        )}

        {access.status === 'denied' && (
          <section className="card empty">
            <p className="empty-mark" aria-hidden="true">
              🔒
            </p>
            <h1 className="section-title">Only {wishlist.name} can edit this list</h1>
            <p className="muted">
              If it's yours, open your private edit link on this device, or edit from the browser you made it in.
            </p>
            <div className="share-actions">
              <Link className="btn btn-primary" to="/w/$id" params={{ id: wishlist.id }}>
                View the list
              </Link>
              <Link className="btn btn-ghost" to="/">
                Back to the board
              </Link>
            </div>
          </section>
        )}

        {access.status === 'ok' && (
          <>
            <p className="back-link">
              <Link to="/w/$id" params={{ id: wishlist.id }}>
                ← See it as others do
              </Link>
            </p>
            <WishlistEditor
              initial={{ name: wishlist.name, items: wishlist.items }}
              saveLabel="Save changes"
              onSave={async (draft) => {
                await updateWishlist({ data: { id: wishlist.id, editKey: access.key, draft } })
                await router.invalidate()
              }}
              onDelete={async () => {
                await deleteWishlist({ data: { id: wishlist.id, editKey: access.key } })
                forgetEditKey(wishlist.id)
                await navigate({ to: '/' })
              }}
            />
          </>
        )}
      </main>
    </div>
  )
}
