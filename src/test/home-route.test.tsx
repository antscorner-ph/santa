import { describe, expect, it, vi } from 'vitest'
import { screen, within } from '@testing-library/react'
import type { PublicWishlist } from '~/lib/wishlist'
import { renderWithRouter } from './router'

vi.mock('~/server/wishlists', () => ({ listWishlists: vi.fn() }))
const { Board } = await import('~/routes/index')

const wishlist = (id: string, name: string, titles: string[]): PublicWishlist => ({
  id,
  name,
  items: titles.map((title, i) => ({ id: `${id}-${i}`, title })),
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
})

const lists = [
  wishlist('aaaaaaaa1', 'Bea', ['Candle', 'Mug', 'Scarf', 'Puzzle', 'Tea']),
  wishlist('aaaaaaaa2', 'Carlo', []),
  wishlist('aaaaaaaa3', 'Ant', ['Socks']),
]

describe('home route (board)', () => {
  it('shows an empty board with a way to add the first list', async () => {
    await renderWithRouter(<Board wishlists={[]} ownedIds={[]} boardUrl="https://ants.example/" />)
    expect(screen.getByRole('heading', { name: 'No wishlists yet' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Add my wishlist' })).toHaveAttribute('href', '/new')
  })

  it("shows everyone's wishlist, linking to each one", async () => {
    await renderWithRouter(<Board wishlists={lists} ownedIds={[]} boardUrl="https://ants.example/" />)
    expect(screen.getByText('3 wishlists')).toBeInTheDocument()

    const cards = screen.getAllByRole('link').filter((l) => l.classList.contains('board-card'))
    expect(cards.map((c) => c.getAttribute('href'))).toEqual(['/w/aaaaaaaa1', '/w/aaaaaaaa2', '/w/aaaaaaaa3'])

    const bea = screen.getByRole('link', { name: /Bea/ })
    expect(within(bea).getByText('Candle')).toBeInTheDocument()
    expect(within(bea).queryByText('Puzzle')).not.toBeInTheDocument()
    expect(within(bea).getByText('+2 more')).toBeInTheDocument()
    expect(within(screen.getByRole('link', { name: /Carlo/ })).getByText('No gift ideas yet.')).toBeInTheDocument()
    expect(screen.queryByText('Yours')).not.toBeInTheDocument()
  })

  it('puts your own list first and offers to edit it instead of adding another', async () => {
    await renderWithRouter(<Board wishlists={lists} ownedIds={['aaaaaaaa3']} boardUrl="https://ants.example/" />)
    const first = screen.getAllByRole('link').find((l) => l.classList.contains('board-card'))!
    expect(first).toHaveAttribute('href', '/w/aaaaaaaa3')
    expect(within(first).getByText('Yours')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Edit my wishlist' })).toHaveAttribute('href', '/w/aaaaaaaa3/edit')
    expect(screen.queryByRole('link', { name: 'Add my wishlist' })).not.toBeInTheDocument()
  })

  it('copies the board link for sharing with members', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    await renderWithRouter(<Board wishlists={lists} ownedIds={[]} boardUrl="https://ants.example/" />)
    screen.getByRole('button', { name: 'Copy board link' }).click()
    expect(writeText).toHaveBeenCalledWith('https://ants.example/')
    expect(await screen.findByRole('button', { name: 'Copied!' })).toBeInTheDocument()
  })
})
