import { ref } from 'vue'
import { usePreferredReducedMotion, useStorage } from '@vueuse/core'

export const skins = ['default', 'deepseek', 'gpt', 'claude', 'grok', 'gemini'] as const
type Skin = (typeof skins)[number]
export type ModelSkin = Exclude<Skin, 'default'>
const legacySkins = new Map<string, ModelSkin>([
  ['ocean', 'deepseek'], ['cream', 'claude'], ['ink', 'grok'], ['digitalcats', 'gemini']
])

export function mascotUrl(id: ModelSkin, action: 'idle' | 'working-special' = 'idle') {
  return `/skins/ely/${id}-${action}.webp`
}

const skin = ref<Skin>('default')
const isDark = ref(false)

function applySkin(value: Skin) {
  skin.value = value
  if (value === 'default') delete document.documentElement.dataset.skin
  else document.documentElement.dataset.skin = value
}

export function initAppearance() {
  const theme = localStorage.getItem('theme')
  isDark.value = theme === 'dark' || (!theme && window.matchMedia('(prefers-color-scheme: dark)').matches)
  document.documentElement.classList.toggle('dark', isDark.value)
  const saved = localStorage.getItem('skin')
  applySkin(skins.find(id => id === saved) ?? legacySkins.get(saved ?? '') ?? 'default')
}

function selectSkin(value: Skin) {
  applySkin(value)
  localStorage.setItem('skin', value)
}

function toggleTheme() {
  isDark.value = document.documentElement.classList.toggle('dark')
  localStorage.setItem('theme', isDark.value ? 'dark' : 'light')
}

export function useMascotPreference() {
  const motion = usePreferredReducedMotion()
  return useStorage('skin.mascot', motion.value !== 'reduce', localStorage, { writeDefaults: false })
}

export function useAppearance() {
  isDark.value = document.documentElement.classList.contains('dark')
  return { skin, selectSkin, isDark, toggleTheme }
}
