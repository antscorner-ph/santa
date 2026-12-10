export function SiteHeader({ tagline }: { tagline: string }) {
  return (
    <header className="site-header">
      <a className="brand" href="/">
        <span className="brand-mark" aria-hidden="true">
          🎁
        </span>
        <span className="brand-name">Ants Corner</span>
      </a>
      <p className="tagline">{tagline}</p>
    </header>
  )
}
