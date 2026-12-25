import { sanitizeUrl } from '@/utils/url'

export const defaultLogo = '/hakimi.svg'

// Older installations store the built-in PNG path as their configured logo.
export function resolveSiteLogo(logoUrl: string): string {
  const path = logoUrl.split(/[?#]/, 1)[0]
  if (!logoUrl || path === '/logo.png' || path === window.location.origin + '/logo.png') {
    return defaultLogo
  }
  return logoUrl
}

export function updateFavicon(logoUrl: string): void {
  const sanitizedLogoUrl = sanitizeUrl(resolveSiteLogo(logoUrl), {
    allowRelative: true,
    allowDataUrl: true,
  })
  if (!sanitizedLogoUrl) {
    return
  }

  let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
  if (!link) {
    link = document.createElement('link')
    link.rel = 'icon'
    document.head.appendChild(link)
  }

  link.type = sanitizedLogoUrl.endsWith('.svg') ? 'image/svg+xml' : 'image/x-icon'
  link.href = sanitizedLogoUrl
}
