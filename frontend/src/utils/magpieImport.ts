import type { ApiKey, GroupPlatform } from '@/types'

type MagpieImportRow = ApiKey & {
  group_ids?: number[]
}

export interface MagpieImportInput {
  dashboardOrigin: string
  baseUrl?: string | null
  siteName?: string | null
  row: MagpieImportRow
}

export type MagpieImportError =
  | 'invalidBase'
  | 'unsupportedGroup'
  | 'invalidKey'

export type MagpieImportResult =
  | { url: string }
  | { error: MagpieImportError }

type MagpieEndpointParams = Record<string, string>

const MAGPIE_PLATFORMS = new Set<string>([
  'openai',
  'anthropic',
  'gemini',
  'antigravity',
  'grok',
  'kimi',
  'zhipu',
  'deepseek',
  'minimax',
  'opencode_go',
  'command_code',
  'cline',
  'mistral',
  'qwen',
  'mimo',
  'doubao',
  'hunyuan'
])

const MAGPIE_OPENAI_COMPATIBLE_PLATFORMS = new Set<string>([
  'grok',
  'kimi',
  'zhipu',
  'deepseek',
  'minimax',
  'opencode_go',
  'command_code',
  'cline',
  'mistral',
  'qwen',
  'mimo',
  'doubao',
  'hunyuan'
])

function isPrivateOrLocalHost(hostname: string): boolean {
  if (
    hostname === 'localhost'
    || hostname.endsWith('.local')
    || hostname === '[::1]'
    || /^\[f[cd][0-9a-f]{2}:/.test(hostname)
  ) {
    return true
  }

  const ipv4Mapped = /^\[::ffff:([0-9a-f]+):([0-9a-f]+)\]$/.exec(hostname)
  if (!ipv4Mapped && !/^\d+\.\d+\.\d+\.\d+$/.test(hostname)) {
    return false
  }

  const mappedPrefix = ipv4Mapped ? parseInt(ipv4Mapped[1], 16) : 0
  const octets = ipv4Mapped
    ? [mappedPrefix >> 8, mappedPrefix & 255]
    : hostname.split('.').map(Number)
  const [first, second] = octets

  return (
    first === 127
    || first === 10
    || (first === 172 && second >= 16 && second <= 31)
    || (first === 192 && second === 168)
  )
}

export function normalizeMagpieBaseUrl(rawUrl: string): string | undefined {
  const value = rawUrl.trim()
  if (
    !value
    || !/^https?:\/\/[^/]/i.test(value)
    || /[?#\\\s]/.test(value)
  ) {
    return
  }

  try {
    const url = new URL(value)
    if (!url.hostname || url.username || url.password) {
      return
    }
    if (url.protocol === 'http:' && !isPrivateOrLocalHost(url.hostname)) {
      return
    }

    const path = url.pathname
      .replace(/\/+$/, '')
      .replace(/\/v1(?:beta)?$/i, '')
    return `${url.origin}${path}`
  } catch {
    return
  }
}

function buildEndpointParams(
  platform: GroupPlatform,
  baseUrl: string,
  allowMessagesDispatch: boolean
): MagpieEndpointParams | undefined {
  const v1Endpoint = `${baseUrl}/v1`
  const openAIEndpoints = {
    chat: v1Endpoint,
    responses: v1Endpoint
  }

  switch (platform) {
    case 'anthropic':
      return { anthropic: baseUrl }
    case 'openai':
      return allowMessagesDispatch
        ? { ...openAIEndpoints, anthropic: baseUrl }
        : openAIEndpoints
    case 'gemini':
      return { gemini: `${baseUrl}/v1beta` }
    case 'antigravity': {
      const endpoint = baseUrl.endsWith('/antigravity')
        ? baseUrl
        : `${baseUrl}/antigravity`
      return {
        anthropic: endpoint,
        gemini: `${endpoint}/v1beta`
      }
    }
    default:
      if (MAGPIE_OPENAI_COMPATIBLE_PLATFORMS.has(platform)) {
        return {
          ...openAIEndpoints,
          anthropic: baseUrl
        }
      }
      return
  }
}

function fnv1a64(value: string): string {
  let hash = 0xcbf29ce484222325n
  for (const byte of new TextEncoder().encode(value)) {
    hash = BigInt.asUintN(64, (hash ^ BigInt(byte)) * 0x100000001b3n)
  }
  return hash.toString(16).padStart(16, '0')
}

function normalizeSiteName(siteName?: string | null): string {
  return siteName?.trim() || 'Sub2API'
}

function isValidApiKey(key: string): boolean {
  if (!key) {
    return false
  }
  for (const character of key) {
    const codePoint = character.codePointAt(0) ?? 0
    if (codePoint < 32 || codePoint === 127) {
      return false
    }
  }
  return new TextEncoder().encode(key).length <= 4096
}

export function buildMagpieImportDeeplink(input: MagpieImportInput): MagpieImportResult {
  const { row } = input
  const group = row.group
  const baseUrl = normalizeMagpieBaseUrl(input.baseUrl?.trim() || input.dashboardOrigin)
  if (!baseUrl) {
    return { error: 'invalidBase' }
  }

  if (
    !group
    || row.group_id == null
    || (row.group_ids?.length ?? 0) > 1
    || group.claude_code_only
    || !MAGPIE_PLATFORMS.has(group.platform)
  ) {
    return { error: 'unsupportedGroup' }
  }

  const endpointParams = buildEndpointParams(
    group.platform,
    baseUrl,
    group.allow_messages_dispatch === true
  )
  if (!endpointParams) {
    return { error: 'unsupportedGroup' }
  }

  const key = row.key.trim()
  if (!isValidApiKey(key)) {
    return { error: 'invalidKey' }
  }

  const siteName = normalizeSiteName(input.siteName)
  const isOpenAI = group.platform === 'openai'
  const keyName = row.name.trim()
  const providerName = isOpenAI || !keyName
    ? siteName
    : `${keyName} · ${siteName}`
  const stableSourceId = fnv1a64(JSON.stringify([
    input.dashboardOrigin,
    baseUrl
  ]))
  const params = new URLSearchParams({
    name: providerName,
    id: `sub2api-${stableSourceId}-${row.id}`,
    ...endpointParams,
    key
  })
  if (isOpenAI) {
    params.set('catalog', 'openai')
  }

  return { url: `magpie://import?${params.toString()}` }
}
