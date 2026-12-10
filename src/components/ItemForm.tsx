import { useId, useState, type FormEvent } from 'react'
import { LIMITS, safeLink, type WishItem } from '~/lib/wishlist'

export type ItemDraft = Omit<WishItem, 'id'>

type Props = {
  initial?: ItemDraft
  submitLabel: string
  onSubmit: (draft: ItemDraft) => void
  onCancel?: () => void
  autoFocus?: boolean
}

const blank = { title: '', link: '', price: '', note: '' }

export function ItemForm({ initial, submitLabel, onSubmit, onCancel, autoFocus }: Props) {
  const id = useId()
  const [values, setValues] = useState({ ...blank, ...initial })
  const [errors, setErrors] = useState<{ title?: string; link?: string }>({})

  const set = (field: keyof typeof blank) => (value: string) =>
    setValues((v) => ({ ...v, [field]: value }))

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const title = values.title.trim()
    const link = values.link?.trim() ? safeLink(values.link) : undefined
    const nextErrors = {
      title: title ? undefined : 'Give your gift idea a name.',
      link: values.link?.trim() && !link ? 'Use a web link like https://shop.com/gift.' : undefined,
    }
    setErrors(nextErrors)
    if (nextErrors.title || nextErrors.link) return

    onSubmit({
      title,
      link,
      price: values.price?.trim() || undefined,
      note: values.note?.trim() || undefined,
    })
    if (!initial) setValues(blank)
  }

  return (
    <form className="item-form" onSubmit={handleSubmit} noValidate>
      <div className="field field-wide">
        <label htmlFor={`${id}-title`}>Gift idea</label>
        <input
          id={`${id}-title`}
          value={values.title}
          onChange={(e) => set('title')(e.target.value)}
          maxLength={LIMITS.itemTitle}
          placeholder="Cozy wool socks"
          autoFocus={autoFocus}
          aria-invalid={Boolean(errors.title)}
          aria-describedby={errors.title ? `${id}-title-error` : undefined}
          required
        />
        {errors.title && (
          <p className="field-error" id={`${id}-title-error`}>
            {errors.title}
          </p>
        )}
      </div>

      <div className="field">
        <label htmlFor={`${id}-link`}>
          Link <span className="optional">optional</span>
        </label>
        <input
          id={`${id}-link`}
          value={values.link}
          onChange={(e) => set('link')(e.target.value)}
          maxLength={LIMITS.link}
          placeholder="https://…"
          inputMode="url"
          autoComplete="off"
          aria-invalid={Boolean(errors.link)}
          aria-describedby={errors.link ? `${id}-link-error` : undefined}
        />
        {errors.link && (
          <p className="field-error" id={`${id}-link-error`}>
            {errors.link}
          </p>
        )}
      </div>

      <div className="field field-narrow">
        <label htmlFor={`${id}-price`}>
          Price <span className="optional">optional</span>
        </label>
        <input
          id={`${id}-price`}
          value={values.price}
          onChange={(e) => set('price')(e.target.value)}
          maxLength={LIMITS.price}
          placeholder="$25"
          autoComplete="off"
        />
      </div>

      <div className="field field-wide">
        <label htmlFor={`${id}-note`}>
          Note <span className="optional">optional</span>
        </label>
        <textarea
          id={`${id}-note`}
          value={values.note}
          onChange={(e) => set('note')(e.target.value)}
          maxLength={LIMITS.note}
          rows={2}
          placeholder="Size M, any colour except yellow"
        />
      </div>

      <div className="form-actions field-wide">
        {onCancel && (
          <button type="button" className="btn btn-ghost" onClick={onCancel}>
            Cancel
          </button>
        )}
        <button type="submit" className="btn btn-primary">
          {submitLabel}
        </button>
      </div>
    </form>
  )
}
