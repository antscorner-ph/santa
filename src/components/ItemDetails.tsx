import { linkLabel, type WishItem } from '~/lib/wishlist'

/** Read-only presentation of a gift idea, shared by the editor and the share page. */
export function ItemDetails({ item, index }: { item: WishItem; index: number }) {
  return (
    <div className="item-details">
      <span className="item-number" aria-hidden="true">
        {index + 1}
      </span>
      <div className="item-body">
        <div className="item-heading">
          <h3 className="item-title">{item.title}</h3>
          {item.price && <span className="price-tag">{item.price}</span>}
        </div>
        {item.note && <p className="item-note">{item.note}</p>}
        {item.link && (
          <a className="item-link" href={item.link} target="_blank" rel="noopener noreferrer nofollow">
            {linkLabel(item.link)}
            <span className="visually-hidden"> (opens in a new tab)</span>
            <span aria-hidden="true"> ↗</span>
          </a>
        )}
      </div>
    </div>
  )
}
