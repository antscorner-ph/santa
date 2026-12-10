import { describe, expect, it } from 'vitest'
import { buildEditUrl, forgetEditKey, getEditKey, keyFromHash, ownedIds, rememberEditKey } from './editKeys'

describe('edit keys', () => {
  it('remembers and forgets keys per wishlist in this browser', () => {
    rememberEditKey('list1', 'key1')
    rememberEditKey('list2', 'key2')
    expect(getEditKey('list1')).toBe('key1')
    expect(ownedIds().sort()).toEqual(['list1', 'list2'])
    forgetEditKey('list1')
    expect(getEditKey('list1')).toBeUndefined()
    expect(ownedIds()).toEqual(['list2'])
  })

  it('puts the key in the fragment of the private edit link, so it never reaches the server', () => {
    const url = new URL(buildEditUrl('https://ants.example', 'abc_123', 'k-y_Z'))
    expect(url.pathname).toBe('/w/abc_123/edit')
    expect(url.search).toBe('')
    expect(keyFromHash(url.hash)).toBe('k-y_Z')
    expect(keyFromHash('')).toBeUndefined()
  })

  it('survives corrupted storage', () => {
    window.localStorage.setItem('ants-corner:edit-keys:v1', '{not json')
    expect(ownedIds()).toEqual([])
    expect(rememberEditKey('list1', 'key1')).toBe(true)
  })
})
