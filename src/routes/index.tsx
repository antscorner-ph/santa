import { useEffect, useState } from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'
import { CopyButton } from '~/components/CopyButton'
import { SiteHeader } from '~/components/SiteHeader'
import { ownedIds } from '~/lib/editKeys'
import { initials, type PublicWishlist } from '~/lib/wishlist'
import { listWishlists } from '~/server/wishlists'

export const Route = createFileRoute('/')({
  loader: () => listWishlists(),
  component: BoardRoute,
})

function BoardRoute() {
  const wishlists = Route.useLoaderData()
  const [owned, setOwned] = useState<string[]>([])
  const [boardUrl, setBoardUrl] = useState('')

  // Edit keys and the page origin only exist in the browser.
  useEffect(() => {
    setOwned(ownedIds())
    setBoardUrl(window.location.origin + '/')
  }, [])

  return <Board wishlists={wishlists} ownedIds={owned} boardUrl={boardUrl} />
}

type BoardProps = {
  wishlists: PublicWishlist[]
  ownedIds: string[]
  boardUrl: string
}

export function Board({ wishlists, ownedIds, boardUrl }: BoardProps) {
  const owned = new Set(ownedIds)
  const mine = wishlists.filter((w) => owned.has(w.id))
  const others = wishlists.filter((w) => !owned.has(w.id))
  const ordered = [...mine, ...others]

  return (
    <div className="page">
      <SiteHeader tagline="Everyone's Secret Santa wishlists in one place." />

      <main className="layout layout-board">
        <section className="card board-intro" aria-labelledby="board-heading">
          <div>
            <h1 id="board-heading" className="section-title">
              The wishlist board
            </h1>
            <p className="muted">
              Add your wishlist so your Secret Santa knows what to get. Everyone with this page's link can see
              every list.
            </p>
          </div>
          <div className="board-actions">
            {mine.length > 0 ? (
              <Link className="btn btn-primary" to="/w/$id/edit" params={{ id: mine[0]!.id }}>
                Edit my wishlist
              </Link>
            ) : (
              <Link className="btn btn-primary" to="/new">
                Add my wishlist
              </Link>
            )}
            <CopyButton text={boardUrl} label="Copy board link" className="btn btn-ghost" />
          </div>
        </section>

        {ordered.length === 0 ? (
          <section className="card empty">
            <p className="empty-mark" aria-hidden="true">
              🎄
            </p>
            <h2>No wishlists yet</h2>
            <p>Be the first to add one, then share the board link with the group.</p>
          </section>
        ) : (
          <section aria-labelledby="lists-heading">
            <h2 id="lists-heading" className="visually-hidden">
              Wishlists
            </h2>
            <p className="muted small board-count">
              {ordered.length} {ordered.length === 1 ? 'wishlist' : 'wishlists'}
            </p>
            <ul className="board-grid">
              {ordered.map((wishlist) => (
                <li key={wishlist.id}>
                  <WishlistCard wishlist={wishlist} isMine={owned.has(wishlist.id)} />
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </div>
  )
}

function WishlistCard({ wishlist, isMine }: { wishlist: PublicWishlist; isMine: boolean }) {
  const preview = wishlist.items.slice(0, 3)
  const extra = wishlist.items.length - preview.length
  return (
    <Link className="board-card" to="/w/$id" params={{ id: wishlist.id }}>
      <div className="board-card-head">
        <span className="avatar" aria-hidden="true">
          {initials(wishlist.name)}
        </span>
        <h3 className="board-card-name">{wishlist.name}</h3>
        {isMine && <span className="badge">Yours</span>}
      </div>
      {preview.length === 0 ? (
        <p className="muted small">No gift ideas yet.</p>
      ) : (
        <ul className="board-card-items">
          {preview.map((item) => (
            <li key={item.id}>{item.title}</li>
          ))}
          {extra > 0 && <li className="muted">+{extra} more</li>}
        </ul>
      )}
    </Link>
  )
}
