import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { WishlistEditor } from '~/components/WishlistEditor'
import { emptyDraft, type WishlistDraft } from '~/lib/wishlist'

const setup = (props: Partial<Parameters<typeof WishlistEditor>[0]> = {}) => {
  const user = userEvent.setup()
  const onSave = vi.fn<(draft: WishlistDraft) => Promise<void>>().mockResolvedValue(undefined)
  render(<WishlistEditor initial={emptyDraft()} saveLabel="Add to the board" onSave={onSave} {...props} />)
  return { user, onSave }
}

type User = ReturnType<typeof userEvent.setup>

async function addGift(user: User, { title, link, price }: { title: string; link?: string; price?: string }) {
  const form = within(screen.getByRole('button', { name: 'Add idea' }).closest('form')!)
  await user.type(form.getByLabelText('Gift idea'), title)
  if (link) await user.type(form.getByLabelText(/Link/), link)
  if (price) await user.type(form.getByLabelText(/Price/), price)
  await user.click(form.getByRole('button', { name: 'Add idea' }))
}

const itemTitles = () =>
  within(screen.getByRole('list')).getAllByRole('heading', { level: 3 }).map((h) => h.textContent)

describe('wishlist editor', () => {
  it('adds, edits, reorders, removes, and restores gift ideas', async () => {
    const { user } = setup()
    await addGift(user, { title: 'Socks', price: '$15' })
    await addGift(user, { title: 'Book', link: 'example.com/book' })
    expect(itemTitles()).toEqual(['Socks', 'Book'])
    expect(screen.getByRole('link', { name: /example\.com/ })).toHaveAttribute('href', 'https://example.com/book')

    await user.click(screen.getByRole('button', { name: 'Move Book up' }))
    expect(itemTitles()).toEqual(['Book', 'Socks'])

    await user.click(screen.getByRole('button', { name: 'Edit Socks' }))
    const title = screen.getByDisplayValue('Socks')
    await user.clear(title)
    await user.type(title, 'Wool socks')
    await user.click(screen.getByRole('button', { name: 'Save idea' }))
    expect(itemTitles()).toEqual(['Book', 'Wool socks'])

    await user.click(screen.getByRole('button', { name: 'Remove Book' }))
    expect(itemTitles()).toEqual(['Wool socks'])
    await user.click(screen.getByRole('button', { name: 'Undo' }))
    expect(itemTitles()).toEqual(['Book', 'Wool socks'])
  })

  it('validates gift ideas before adding them', async () => {
    const { user } = setup()
    await user.click(screen.getByRole('button', { name: 'Add idea' }))
    expect(screen.getByText('Give your gift idea a name.')).toBeInTheDocument()

    await addGift(user, { title: 'Sketchy', link: 'javascript:alert(1)' })
    expect(screen.getByText(/Use a web link/)).toBeInTheDocument()
    expect(screen.getByText('No gift ideas yet')).toBeInTheDocument()
  })

  it('needs a name before saving', async () => {
    const { user, onSave } = setup()
    await addGift(user, { title: 'Mittens' })
    await user.click(screen.getByRole('button', { name: 'Add to the board' }))
    expect(onSave).not.toHaveBeenCalled()
    expect(screen.getByText(/Add your name/)).toBeInTheDocument()
    expect(screen.getByLabelText('Your name')).toHaveFocus()
  })

  it('saves the name and ideas, then reports everything saved', async () => {
    const { user, onSave } = setup()
    await user.type(screen.getByLabelText('Your name'), '  Ant ')
    await addGift(user, { title: 'Mittens', price: '$12' })
    expect(screen.getByText('You have unsaved changes.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Add to the board' }))
    expect(onSave).toHaveBeenCalledWith({
      name: 'Ant',
      items: [expect.objectContaining({ title: 'Mittens', price: '$12' })],
    })
    expect(await screen.findByText('All changes saved.')).toBeInTheDocument()
  })

  it('shows the server error and keeps changes when saving fails', async () => {
    const onSave = vi.fn().mockRejectedValue(new Error('The board is full.'))
    const { user } = setup({ onSave })
    await user.type(screen.getByLabelText('Your name'), 'Ant')
    await user.click(screen.getByRole('button', { name: 'Add to the board' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('The board is full.')
    expect(screen.getByLabelText('Your name')).toHaveValue('Ant')
  })

  it('asks for confirmation before deleting', async () => {
    const onDelete = vi.fn().mockResolvedValue(undefined)
    const { user } = setup({ onDelete, initial: { name: 'Ant', items: [] }, saveLabel: 'Save changes' })
    await user.click(screen.getByRole('button', { name: 'Delete wishlist' }))
    expect(onDelete).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: 'Keep it' }))
    await user.click(screen.getByRole('button', { name: 'Delete wishlist' }))
    await user.click(screen.getByRole('button', { name: 'Yes, delete' }))
    expect(onDelete).toHaveBeenCalledOnce()
  })
})
