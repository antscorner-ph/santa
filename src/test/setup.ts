import '@testing-library/jest-dom/vitest'
import { afterEach } from 'vitest'

// Server tests run in the node environment, where there is no DOM to clean up.
if (typeof window !== 'undefined') {
  const { cleanup } = await import('@testing-library/react')
  afterEach(() => {
    cleanup()
    window.localStorage.clear()
    window.location.hash = ''
  })
}
