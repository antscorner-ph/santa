import { useEffect, useState } from 'react'
import { Link, createFileRoute, notFound } from '@tanstack/react-router'
import { CopyButton } from '~/components/CopyButton'
import { ItemDetails } from '~/components/ItemDetails'
import { SiteHeader } from '~/components/SiteHeader'
import { buildEditUrl, getEditKey } from '~/lib/editKeys'
import { initials } from '~/lib/wishlist'
import { getWishlist } from '~/server/wishlists'

export const Route = createFileRoute('/w/$id/')({
  validateSearch: (search: Record<string, unknown>): { created?: boolean } =>
    search.created === true || search.created === 'true' ? { created: true } : {},
  loader: async ({ params }) => {
    const wishlist = await getWishlist({ data: { id: params.id } })
    if (!wishlist) throw notFound()
    return wishlist
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: loaderData ? `${loaderData.name}'s wishlist · Ants Corner` : 'Wishlist · Ants Corner' },
      {
        name: 'description',
        content: loaderData
          ? `${loaderData.items.length} gift ideas from ${loaderData.name} on the Ants Corner Secret Santa board.`
          : 'A Secret Santa wishlist on Ants Corner.',
      },
    ],
  }),
  component: WishlistPage,
})

function WishlistPage() {
  const wishlist = Route.useLoaderData()
  const { created } = Route.useSearch()
  const [editUrl, setEditUrl] = useState<string | null>(null)
  const [pageUrl, setPageUrl] = useState('')

  useEffect(() => {
    const key = getEditKey(wishlist.id)
    setEditUrl(key ? buildEditUrl(window.location.origin, wishlist.id, key) : null)
    setPageUrl(`${window.location.origin}/w/${wishlist.id}`)
  }, [wishlist.id])

  return (
    <div className="page">
      <SiteHeader tagline="A Secret Santa wishlist on the board." />
      <main className="layout layout-single">
        {created && editUrl && (
          <div className="card notice-success" role="status">
            <strong>Your wishlist is on the board.</strong> Everyone with the board link can now see it.
          </div>
        )}

        <section className="card" aria-labelledby="wishlist-name">
          <div className="wishlist-head">
            <span className="avatar avatar-large" aria-hidden="true">
              {initials(wishlist.name)}
            </span>
            <div>
              <p className="eyebrow">Secret Santa wishlist</p>
              <h1 id="wishlist-name" className="shared-title">
                {wishlist.name}
              </h1>
            </div>
          </div>

          {wishlist.items.length === 0 ? (
            <p className="muted">No gift ideas yet. Check back soon.</p>
          ) : (
            <ol className="item-list">
              {wishlist.items.map((item, index) => (
                <li key={item.id} className="item">
                  <ItemDetails item={item} index={index} />
                </li>
              ))}
            </ol>
          )}

          <p className="muted small">
            Last updated{' '}
            <time dateTime={wishlist.updatedAt}>
              {new Date(wishlist.updatedAt).toLocaleDateString(undefined, { dateStyle: 'medium' })}
            </time>
          </p>

          <div className="share-actions">
            <Link className="btn btn-ghost" to="/">
              ← Back to the board
            </Link>
            <CopyButton text={pageUrl} label="Copy link to this list" />
          </div>
        </section>

        {editUrl && (
          <section className="card owner-panel" aria-labelledby="owner-heading">
            <h2 id="owner-heading" className="section-title">
              This is your list
            </h2>
            <p className="muted">
              Only this browser can edit it. To edit from another phone or computer, copy your private edit
              link. Don't share it with anyone.
            </p>
            <div className="share-actions">
              <Link className="btn btn-primary" to="/w/$id/edit" params={{ id: wishlist.id }}>
                Edit my wishlist
              </Link>
              <CopyButton text={editUrl} label="Copy private edit link" />
            </div>
          </section>
        )}
      </main>
    </div>
  )
}
