import { describe, expect, it } from 'vitest'
import {
  buildMagpieImportDeeplink,
  normalizeMagpieBaseUrl
} from '@/utils/magpieImport'
import type { ApiKey } from '@/types'

type TestRow = ApiKey & { group_ids?: number[] }

function makeRow(overrides: Record<string, unknown> = {}): TestRow {
  return {
    id: 42,
    name: 'My Key',
    key: 'sk-test',
    group_id: 1,
    group: {
      id: 1,
      platform: 'openai',
      claude_code_only: false,
      allow_messages_dispatch: false
    },
    ...overrides
  } as unknown as TestRow
}

function paramsFromDeeplink(deeplink: string): URLSearchParams {
  return new URLSearchParams(deeplink.split('?')[1] || '')
}

describe('normalizeMagpieBaseUrl', () => {
  it.each([
    ['https://api.example.com', 'https://api.example.com'],
    [' https://api.example.com/ ', 'https://api.example.com'],
    ['https://api.example.com/v1', 'https://api.example.com'],
    ['https://api.example.com/v1/', 'https://api.example.com'],
    ['https://api.example.com/v1beta', 'https://api.example.com'],
    ['https://api.example.com/custom/v1', 'https://api.example.com/custom'],
    ['http://127.0.0.1:8080/v1', 'http://127.0.0.1:8080'],
    ['http://localhost:3000', 'http://localhost:3000']
  ])('normalizes %s to %s', (input, expected) => {
    expect(normalizeMagpieBaseUrl(input)).toBe(expected)
  })

  it.each([
    '',
    'ftp://api.example.com',
    'http://api.example.com',
    'https://user:pass@api.example.com',
    'https://api.example.com?foo=bar',
    'https://api.example.com/#hash',
    'not-a-url'
  ])('rejects invalid base URL %s', (input) => {
    expect(normalizeMagpieBaseUrl(input)).toBeUndefined()
  })
})

describe('buildMagpieImportDeeplink', () => {
  it('builds the OpenAI import with stable id and model catalog marker', () => {
    const result = buildMagpieImportDeeplink({
      dashboardOrigin: 'https://brookeapi.cloud',
      baseUrl: 'https://api.example.com/v1/',
      siteName: 'Hakimi',
      row: makeRow()
    })

    expect('url' in result).toBe(true)
    if (!('url' in result)) return

    expect(result.url.startsWith('magpie://import?')).toBe(true)
    const params = paramsFromDeeplink(result.url)
    expect(params.get('name')).toBe('Hakimi')
    expect(params.get('id')).toBe('sub2api-6b39495d1622b683-42')
    expect(params.get('chat')).toBe('https://api.example.com/v1')
    expect(params.get('responses')).toBe('https://api.example.com/v1')
    expect(params.has('anthropic')).toBe(false)
    expect(params.get('key')).toBe('sk-test')
    expect(params.get('catalog')).toBe('openai')
  })

  it('adds the Anthropic endpoint for OpenAI groups with messages dispatch', () => {
    const result = buildMagpieImportDeeplink({
      dashboardOrigin: 'https://brookeapi.cloud',
      baseUrl: 'https://api.example.com',
      row: makeRow({
        group: {
          id: 1,
          platform: 'openai',
          claude_code_only: false,
          allow_messages_dispatch: true
        }
      })
    })

    expect('url' in result).toBe(true)
    if (!('url' in result)) return
    const params = paramsFromDeeplink(result.url)
    expect(params.get('anthropic')).toBe('https://api.example.com')
    expect(params.get('name')).toBe('Sub2API')
  })

  it('builds an Anthropic import with the key name in the provider label', () => {
    const result = buildMagpieImportDeeplink({
      dashboardOrigin: 'https://brookeapi.cloud',
      baseUrl: 'https://api.example.com/v1',
      siteName: '  Hakimi  ',
      row: makeRow({
        key: ' sk-anthropic ',
        group: {
          id: 1,
          platform: 'anthropic',
          claude_code_only: false
        }
      })
    })

    expect('url' in result).toBe(true)
    if (!('url' in result)) return
    const params = paramsFromDeeplink(result.url)
    expect(params.get('name')).toBe('My Key · Hakimi')
    expect(params.get('anthropic')).toBe('https://api.example.com')
    expect(params.get('key')).toBe('sk-anthropic')
    expect(params.has('catalog')).toBe(false)
    expect(params.has('chat')).toBe(false)
  })

  it('builds Gemini and Antigravity endpoints', () => {
    const gemini = buildMagpieImportDeeplink({
      dashboardOrigin: 'https://brookeapi.cloud',
      baseUrl: 'https://api.example.com',
      row: makeRow({
        group: {
          id: 1,
          platform: 'gemini',
          claude_code_only: false
        }
      })
    })
    expect('url' in gemini).toBe(true)
    if ('url' in gemini) {
      expect(paramsFromDeeplink(gemini.url).get('gemini')).toBe('https://api.example.com/v1beta')
    }

    const antigravity = buildMagpieImportDeeplink({
      dashboardOrigin: 'https://brookeapi.cloud',
      baseUrl: 'https://api.example.com',
      row: makeRow({
        group: {
          id: 1,
          platform: 'antigravity',
          claude_code_only: false
        }
      })
    })
    expect('url' in antigravity).toBe(true)
    if ('url' in antigravity) {
      const params = paramsFromDeeplink(antigravity.url)
      expect(params.get('anthropic')).toBe('https://api.example.com/antigravity')
      expect(params.get('gemini')).toBe('https://api.example.com/antigravity/v1beta')
    }
  })

  it('builds OpenAI-compatible and Anthropic endpoints for domestic groups', () => {
    const result = buildMagpieImportDeeplink({
      dashboardOrigin: 'https://brookeapi.cloud',
      baseUrl: 'https://api.example.com',
      row: makeRow({
        group: {
          id: 1,
          platform: 'deepseek',
          claude_code_only: false
        }
      })
    })

    expect('url' in result).toBe(true)
    if (!('url' in result)) return
    const params = paramsFromDeeplink(result.url)
    expect(params.get('chat')).toBe('https://api.example.com/v1')
    expect(params.get('responses')).toBe('https://api.example.com/v1')
    expect(params.get('anthropic')).toBe('https://api.example.com')
    expect(params.has('catalog')).toBe(false)
  })

  it('falls back to the dashboard origin when no configured API base URL exists', () => {
    const result = buildMagpieImportDeeplink({
      dashboardOrigin: 'https://brookeapi.cloud/',
      baseUrl: '',
      row: makeRow()
    })

    expect('url' in result).toBe(true)
    if (!('url' in result)) return
    expect(paramsFromDeeplink(result.url).get('chat')).toBe('https://brookeapi.cloud/v1')
  })

  it('rejects invalid base URLs', () => {
    expect(
      buildMagpieImportDeeplink({
        dashboardOrigin: 'https://brookeapi.cloud',
        baseUrl: 'http://api.example.com',
        row: makeRow()
      })
    ).toEqual({ error: 'invalidBase' })
  })

  it.each([
    ['no group', { group: undefined }],
    ['no group id', { group_id: null }],
    ['multiple groups', { group_ids: [1, 2] }],
    ['Claude Code only group', {
      group: {
        id: 1,
        platform: 'anthropic',
        claude_code_only: true
      }
    }],
    ['unsupported platform', {
      group: {
        id: 1,
        platform: 'composite',
        claude_code_only: false
      }
    }]
  ])('rejects unsupported group: %s', (_label, overrides) => {
    expect(
      buildMagpieImportDeeplink({
        dashboardOrigin: 'https://brookeapi.cloud',
        baseUrl: 'https://api.example.com',
        row: makeRow(overrides)
      })
    ).toEqual({ error: 'unsupportedGroup' })
  })

  it.each([
    ['empty', ''],
    ['whitespace', '   '],
    ['control character', 'sk-test\nnext'],
    ['oversized', `sk-${'a'.repeat(4096)}`]
  ])('rejects invalid API key: %s', (_label, key) => {
    expect(
      buildMagpieImportDeeplink({
        dashboardOrigin: 'https://brookeapi.cloud',
        baseUrl: 'https://api.example.com',
        row: makeRow({ key })
      })
    ).toEqual({ error: 'invalidKey' })
  })
})
