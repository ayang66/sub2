import { beforeEach, describe, expect, it } from 'vitest'
import { updateFavicon } from '@/utils/branding'

describe('updateFavicon', () => {
  beforeEach(() => {
    document.head.innerHTML = '<link rel="icon" href="/logo.svg">'
  })

  it('replaces the default favicon with the configured logo', () => {
    updateFavicon('https://example.com/custom-logo.png')

    const link = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
    expect(link?.href).toBe('https://example.com/custom-logo.png')
  })

  it('ignores unsafe logo URLs', () => {
    updateFavicon('javascript:alert(1)')

    const link = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
    expect(link?.getAttribute('href')).toBe('/logo.svg')
  })
})

describe('Hakimi branding', () => {
  it.each(['', '/logo.png', '/logo.png?v=3', window.location.origin + '/logo.png'])(
    'uses the same monochrome icon for the built-in logo %s', (logo) => {
      updateFavicon(logo)
      const link = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
      expect(link?.getAttribute('href')).toBe('/hakimi.svg')
      expect(link?.type).toBe('image/svg+xml')
    }
  )

  it('preserves an external logo with the same filename', () => {
    updateFavicon('https://example.com/logo.png')
    expect(document.querySelector('link[rel="icon"]')?.getAttribute('href')).toBe('https://example.com/logo.png')
  })
})
