/// <reference types="vite/client" />
import type { ReactNode } from 'react'
import { HeadContent, Outlet, Scripts, createRootRoute, type ErrorComponentProps } from '@tanstack/react-router'
import { SiteHeader } from '~/components/SiteHeader'
import appCss from '../styles.css?url'

const SITE_NAME = 'Ants Corner'
const DESCRIPTION =
  "The Ants Corner Secret Santa board. Add your wishlist with links, prices, and notes, and see everyone else's."
const FAVICON =
  "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🎁</text></svg>"

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
      { title: `${SITE_NAME} · Secret Santa wishlists` },
      { name: 'description', content: DESCRIPTION },
      { name: 'theme-color', content: '#1f4d3a' },
      { property: 'og:site_name', content: SITE_NAME },
      { property: 'og:title', content: `${SITE_NAME} · Secret Santa wishlists` },
      { property: 'og:description', content: DESCRIPTION },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
    links: [
      { rel: 'stylesheet', href: appCss },
      { rel: 'icon', href: FAVICON },
    ],
  }),
  shellComponent: RootDocument,
  component: () => <Outlet />,
  notFoundComponent: () => (
    <Message
      title="Lost in the snow"
      body="That page or wishlist doesn't exist. It may have been deleted."
    />
  ),
  errorComponent: ({ error, reset }: ErrorComponentProps) => (
    <Message
      title="Something went wrong"
      body={error instanceof Error ? error.message : 'Please try again in a moment.'}
      onRetry={reset}
    />
  ),
})

function Message({ title, body, onRetry }: { title: string; body: string; onRetry?: () => void }) {
  return (
    <div className="page">
      <SiteHeader tagline="Secret Santa wishlists." />
      <main className="layout layout-single">
        <section className="card empty">
          <p className="empty-mark" aria-hidden="true">
            ❄️
          </p>
          <h1 className="section-title">{title}</h1>
          <p className="muted">{body}</p>
          <div className="share-actions">
            {onRetry && (
              <button type="button" className="btn btn-ghost" onClick={onRetry}>
                Try again
              </button>
            )}
            <a className="btn btn-primary" href="/">
              Go to the board
            </a>
          </div>
        </section>
      </main>
    </div>
  )
}

function RootDocument({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  )
}
