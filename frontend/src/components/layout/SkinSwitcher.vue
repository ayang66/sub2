<template>
  <div ref="root" class="relative" @keydown.esc="close" @focusout="onBlur">
    <button
      ref="trigger"
      type="button"
      class="skin-action"
      :aria-expanded="open"
      :aria-label="t('nav.skin')"
      :title="t('nav.skin')"
      @click="open = !open"
    >
      <Icon name="sparkles" size="sm" :style="{color: 'var(--skin-accent)'}" />
      <span class="hidden sm:inline">{{ t('nav.skin') }}</span>
      <Icon name="chevronDown" size="xs" class="hidden opacity-70 sm:block" :class="{ 'rotate-180': open }" />
    </button>
    <fieldset v-if="open" class="dropdown skin-menu">
      <legend class="sr-only">{{ t('nav.skin') }}</legend>
      <div aria-hidden="true" class="px-2 py-1 text-xs opacity-75">{{ t('nav.skin') }}</div>
      <label v-for="id in skins" :key="id" class="skin-choice" :class="{ selected: skin === id }">
        <img v-if="id !== 'default' && mascotEnabled" :src="mascotUrl(id)" alt="" width="42" height="42" />
        <span v-else class="grid h-[42px] w-[42px] place-items-center">
          <Icon v-if="id === 'default'" name="grid" size="md" />
          <Icon v-else name="sparkles" size="md" :style="{color: swatches[id][0]}" />
        </span>
        <span class="grow">
          {{ t('nav.skins.' + id) }}
          <span v-if="id !== 'default'" aria-hidden="true" class="mt-1 flex gap-1">
            <span v-for="color in swatches[id]" :key="color" class="h-1 w-5 rounded-full" :style="{ background: color }" />
          </span>
        </span>
        <input
          type="radio"
          name="skin"
          :value="id"
          :checked="skin === id"
          @click="selectSkin(id); onClick($event)"
          @keydown.enter.prevent="close"
        />
      </label>
      <label class="mascot-option">
        {{ t('nav.showMascot') }}
        <input v-model="mascotEnabled" type="checkbox" role="switch" />
      </label>
    </fieldset>
  </div>
  <button type="button" class="skin-action" :title="modeLabel" :aria-label="modeLabel" @click="toggleTheme">
    <Icon :name="isDark ? 'sun' : 'moon'" size="sm" />
  </button>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { onClickOutside } from '@vueuse/core'
import { useI18n } from 'vue-i18n'
import Icon from '@/components/icons/Icon.vue'
import { skins, useAppearance, useMascotPreference, mascotUrl } from '@/composables/useAppearance'

const { t } = useI18n()
const { skin, selectSkin, isDark, toggleTheme } = useAppearance()
const mascotEnabled = useMascotPreference()
const swatches = {
  deepseek: ['#246bfa', '#54aaff', '#78d6ea'],
  gpt: ['#098368', '#20bfa1', '#86e1bd'],
  claude: ['#ce5b32', '#f39957', '#f6cb86'],
  grok: ['#786132', '#d9ac51', '#f6dca2'],
  gemini: ['#377af5', '#9766f8', '#ee83c3']
}
const modeLabel = computed(() => t(isDark.value ? 'nav.lightMode' : 'nav.darkMode'))
const open = ref(false)
const root = ref<HTMLElement>()
const trigger = ref<HTMLButtonElement>()

function close() {
  open.value = false
  trigger.value?.focus()
}

function onClick(event: MouseEvent) {
  // Arrow keys also dispatch clicks on native radios.
  if (event.detail) close()
}

function onBlur(event: FocusEvent) {
  if (event.relatedTarget instanceof Node && !root.value?.contains(event.relatedTarget)) open.value = false
}

onClickOutside(root, () => { open.value = false })
</script>

<style scoped>
.skin-action {
  @apply flex h-10 items-center justify-center gap-1.5 rounded-lg px-2 text-sm font-medium text-gray-600 transition-colors dark:text-gray-300 sm:px-2.5;
}
.skin-action:hover, .skin-action[aria-expanded='true'], .skin-choice:hover {
  background: var(--skin-surface-raised, rgb(128 128 128 / 12%));
  color: var(--skin-text, inherit);
}
.skin-menu {
  @apply right-0 mt-2 w-72 overflow-y-auto p-2;
  max-width: calc(100vw - 20px);
  min-width: 0;
  max-height: calc(100dvh - 5rem);
}
.skin-choice {
  @apply flex min-h-14 cursor-pointer items-center gap-2 rounded-lg px-3 text-sm font-medium;
  accent-color: var(--skin-accent, #6366f1);
}
.skin-choice.selected {
  background: color-mix(in srgb, var(--skin-accent, #6366f1) 15%, transparent);
}
.mascot-option {
  @apply mt-2 flex cursor-pointer items-center justify-between border-t px-3 pb-1 pt-3 text-sm;
  border-color: var(--skin-border, rgb(128 128 128 / 20%));
}
.mascot-option input {
  @apply h-5 w-9 cursor-pointer appearance-none rounded-full p-0.5;
  background: #858d9b;
}
.mascot-option input:checked {
  background: var(--skin-accent-strong, #4f46e5);
}
.mascot-option input::before {
  content: '';
  @apply block h-4 w-4 rounded-full bg-white shadow-sm;
}
.mascot-option input:checked::before {
  transform: translateX(100%);
}
@media (max-width: 639px) {
  .skin-menu {
    position: fixed;
    top: 3.5rem;
    right: 10px;
  }
}
</style>
