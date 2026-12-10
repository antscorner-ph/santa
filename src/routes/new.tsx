import { useState } from 'react'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { CopyButton } from '~/components/CopyButton'
import { SiteHeader } from '~/components/SiteHeader'
import { WishlistEditor } from '~/components/WishlistEditor'
import { buildEditUrl, rememberEditKey } from '~/lib/editKeys'
import { emptyDraft } from '~/lib/wishlist'
import { createWishlist } from '~/server/wishlists'

export const Route = createFileRoute('/new')({
  head: () => ({ meta: [{ title: 'Add my wishlist · Ants Corner' }] }),
  component: NewWishlistPage,
})

function NewWishlistPage() {
  const navigate = useNavigate()
  // Only used when this browser refuses to store the edit key.
  const [fallbackEditUrl, setFallbackEditUrl] = useState<string | null>(null)

  return (
    <div className="page">
      <SiteHeader tagline="Add your wishlist to the board." />
      <main className="layout layout-single">
        {fallbackEditUrl ? (
          <section className="card">
            <h1 className="section-title">Your wishlist is on the board</h1>
            <p>
              This browser won't let us remember that the list is yours. Copy your private edit link now and keep
              it somewhere safe. It's the only way to edit your list later.
            </p>
            <input className="share-url" value={fallbackEditUrl} readOnly aria-label="Private edit link" />
            <div className="share-actions">
              <CopyButton text={fallbackEditUrl} label="Copy edit link" className="btn btn-primary" />
              <a className="btn btn-ghost" href="/">
                Go to the board
              </a>
            </div>
          </section>
        ) : (
          <WishlistEditor
            initial={emptyDraft()}
            saveLabel="Add to the board"
            onSave={async (draft) => {
              const { wishlist, editKey } = await createWishlist({ data: { draft } })
              if (rememberEditKey(wishlist.id, editKey)) {
                await navigate({ to: '/w/$id', params: { id: wishlist.id }, search: { created: true } })
              } else {
                setFallbackEditUrl(buildEditUrl(window.location.origin, wishlist.id, editKey))
              }
            }}
          />
        )}
      </main>
    </div>
  )
}
