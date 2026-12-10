import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useHydrated } from '@tanstack/react-router'
import { ItemDetails } from './ItemDetails'
import { ItemForm, type ItemDraft } from './ItemForm'
import { LIMITS, moveItem, newId, type WishItem, type WishlistDraft } from '~/lib/wishlist'

type Props = {
  initial: WishlistDraft
  saveLabel: string
  onSave: (draft: WishlistDraft) => Promise<void>
  onDelete?: () => Promise<void>
}

type Removed = { item: WishItem; index: number }

const sameDraft = (a: WishlistDraft, b: WishlistDraft) => JSON.stringify(a) === JSON.stringify(b)

export function WishlistEditor({ initial, saveLabel, onSave, onDelete }: Props) {
  const [draft, setDraft] = useState<WishlistDraft>(initial)
  const [saved, setSaved] = useState<WishlistDraft>(initial)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [removed, setRemoved] = useState<Removed | null>(null)
  const [busy, setBusy] = useState<'saving' | 'deleting' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [nameError, setNameError] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const pendingFocus = useRef<string | null>(null)
  const dirty = !sameDraft(draft, saved)
  // Typing before React hydrates would be lost, so the editor stays disabled until then.
  const hydrated = useHydrated()

  useEffect(() => {
    if (!pendingFocus.current) return
    document.querySelector<HTMLElement>(`[data-focus-key="${pendingFocus.current}"]`)?.focus()
    pendingFocus.current = null
  })

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  const updateItems = (fn: (items: WishItem[]) => WishItem[]) =>
    setDraft((current) => ({ ...current, items: fn(current.items) }))

  const addItem = (item: ItemDraft) => {
    updateItems((items) => [...items, { id: newId(), ...item }])
    setRemoved(null)
  }

  const saveEdit = (id: string, item: ItemDraft) => {
    updateItems((items) => items.map((existing) => (existing.id === id ? { id, ...item } : existing)))
    setEditingId(null)
    pendingFocus.current = `edit-${id}`
  }

  const removeItem = (index: number) => {
    const item = draft.items[index]
    if (!item) return
    setRemoved({ item, index })
    updateItems((items) => items.filter((_, i) => i !== index))
    if (editingId === item.id) setEditingId(null)
  }

  const undoRemove = () => {
    if (!removed) return
    updateItems((items) => {
      const next = items.slice()
      next.splice(Math.min(removed.index, next.length), 0, removed.item)
      return next
    })
    setRemoved(null)
  }

  const move = (index: number, direction: -1 | 1) => {
    const item = draft.items[index]
    const target = index + direction
    if (!item || target < 0 || target >= draft.items.length) return
    updateItems((items) => moveItem(items, index, target))
    // Keep keyboard focus on the moved item. If it reached an edge, that button is now
    // disabled, so focus the opposite one.
    const button =
      direction === -1
        ? target === 0 ? 'down' : 'up'
        : target === draft.items.length - 1 ? 'up' : 'down'
    pendingFocus.current = `${button}-${item.id}`
  }

  async function handleSave(event?: FormEvent) {
    event?.preventDefault()
    if (!draft.name.trim()) {
      setNameError(true)
      document.getElementById('list-name')?.focus()
      return
    }
    setBusy('saving')
    setError(null)
    try {
      const clean = { ...draft, name: draft.name.trim() }
      await onSave(clean)
      setDraft(clean)
      setSaved(clean)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Saving failed. Please try again.')
    } finally {
      setBusy(null)
    }
  }

  async function handleDelete() {
    if (!onDelete) return
    setBusy('deleting')
    setError(null)
    try {
      setSaved(draft) // don't trigger the unsaved-changes warning while navigating away
      await onDelete()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Deleting failed. Please try again.')
      setBusy(null)
    }
  }

  const atLimit = draft.items.length >= LIMITS.items
  const displayName = draft.name.trim() || 'Your'

  return (
    <section className="card editor" aria-label="Wishlist editor" aria-busy={!hydrated}>
      <fieldset className="editor-fieldset" disabled={!hydrated}>
      <form className="field" onSubmit={handleSave} noValidate>
        <label htmlFor="list-name">Your name</label>
        <input
          id="list-name"
          className="title-input"
          value={draft.name}
          onChange={(e) => {
            setDraft((current) => ({ ...current, name: e.target.value }))
            if (e.target.value.trim()) setNameError(false)
          }}
          maxLength={LIMITS.name}
          placeholder="Ant"
          autoComplete="given-name"
          aria-invalid={nameError}
          aria-describedby={nameError ? 'list-name-error' : undefined}
          required
        />
        {nameError && (
          <p className="field-error" id="list-name-error">
            Add your name so people know whose list this is.
          </p>
        )}
      </form>

      {removed && (
        <div className="notice" role="status">
          <span>
            Removed <strong>{removed.item.title}</strong>.
          </span>
          <button type="button" className="btn btn-ghost btn-small" onClick={undoRemove}>
            Undo
          </button>
        </div>
      )}

      {draft.items.length === 0 ? (
        <div className="empty">
          <p className="empty-mark" aria-hidden="true">
            🎄
          </p>
          <h2>No gift ideas yet</h2>
          <p>Add a few things you'd love, so your Secret Santa isn't guessing.</p>
        </div>
      ) : (
        <ol className="item-list" aria-label={`${displayName} gift ideas`}>
          {draft.items.map((item, index) => (
            <li key={item.id} className="item">
              {editingId === item.id ? (
                <ItemForm
                  initial={item}
                  submitLabel="Save idea"
                  onSubmit={(next) => saveEdit(item.id, next)}
                  onCancel={() => {
                    setEditingId(null)
                    pendingFocus.current = `edit-${item.id}`
                  }}
                  autoFocus
                />
              ) : (
                <>
                  <ItemDetails item={item} index={index} />
                  <div className="item-actions">
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => move(index, -1)}
                      disabled={index === 0}
                      aria-label={`Move ${item.title} up`}
                      data-focus-key={`up-${item.id}`}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => move(index, 1)}
                      disabled={index === draft.items.length - 1}
                      aria-label={`Move ${item.title} down`}
                      data-focus-key={`down-${item.id}`}
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-small"
                      onClick={() => setEditingId(item.id)}
                      aria-label={`Edit ${item.title}`}
                      data-focus-key={`edit-${item.id}`}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-small"
                      onClick={() => removeItem(index)}
                      aria-label={`Remove ${item.title}`}
                    >
                      Remove
                    </button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ol>
      )}

      <div className="add-panel">
        <h2 className="section-title">Add a gift idea</h2>
        {atLimit ? (
          <p className="muted">You've reached {LIMITS.items} ideas. Remove one to add another.</p>
        ) : (
          <ItemForm submitLabel="Add idea" onSubmit={addItem} />
        )}
      </div>

      <div className="save-bar">
        <p className="muted small" role="status">
          {busy === 'saving'
            ? 'Saving…'
            : error
              ? ''
              : dirty
                ? 'You have unsaved changes.'
                : 'All changes saved.'}
        </p>
        {error && (
          <p className="field-error" role="alert">
            {error}
          </p>
        )}
        <div className="save-actions">
          {onDelete &&
            (confirmDelete ? (
              <>
                <span className="small">Delete this wishlist for everyone?</span>
                <button type="button" className="btn btn-ghost btn-small" onClick={() => setConfirmDelete(false)}>
                  Keep it
                </button>
                <button
                  type="button"
                  className="btn btn-danger btn-small"
                  onClick={handleDelete}
                  disabled={busy !== null}
                >
                  {busy === 'deleting' ? 'Deleting…' : 'Yes, delete'}
                </button>
              </>
            ) : (
              <button type="button" className="btn btn-danger btn-small" onClick={() => setConfirmDelete(true)}>
                Delete wishlist
              </button>
            ))}
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => handleSave()}
            disabled={busy !== null}
          >
            {busy === 'saving' ? 'Saving…' : saveLabel}
          </button>
        </div>
      </div>
      </fieldset>
    </section>
  )
}
