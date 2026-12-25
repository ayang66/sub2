<template>
  <div class="mascot-stage">
    <button
      type="button"
      :aria-label="label"
      :title="label"
      class="mascot"
      @click="play"
    >
      <img
        :src="mascotUrl(model)"
        alt=""
        draggable="false"
        :class="{ invisible: playing }"
      />
      <img
        v-if="requested"
        :src="mascotUrl(model, 'working-special')"
        alt=""
        draggable="false"
        :class="{ invisible: !playing }"
        @load="start"
        @error="reset"
      />
    </button>
    <span class="caption" aria-hidden="true">{{ name }}</span>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { mascotUrl, type ModelSkin } from '@/composables/useAppearance'

const props = defineProps<{ model: ModelSkin }>()
const { t } = useI18n()
const name = computed(() => t('nav.skins.' + props.model).split(' · ')[0])
const label = computed(() => t('nav.playMascot', { model: name.value }))
const requested = ref(false)
const playing = ref(false)
let timer: number | undefined

function play() {
  if (!requested.value) requested.value = true
}

function start() {
  playing.value = true
  // Ely's special animations contain 48 frames of 83 ms each.
  timer = window.setTimeout(reset, 48 * 83)
}

function reset() {
  playing.value = false
  requested.value = false
}

onBeforeUnmount(() => window.clearTimeout(timer))
</script>

<style scoped>
.mascot-stage {
  flex: 0 1 168px;
  min-height: 84px;
  margin-top: auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-bottom: 10px;
  container-type: size;
}
.mascot {
  position: relative;
  height: min(100cqh, 150px);
  min-height: 0;
  width: min(100cqh, 150px);
  border-radius: 8px;
  outline-color: var(--skin-accent);
  transition: transform 180ms ease;
}
.mascot img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
  filter: drop-shadow(0 4px 3px rgb(0 0 0 / 12%));
}
.mascot:hover { transform: translateY(-3px); }
.mascot:active { transform: scale(.96); }
.caption {
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--skin-accent);
  font-size: 12px;
  font-weight: 600;
}
.caption::before, .caption::after {
  content: '';
  width: 26px;
  height: 1px;
  background: var(--skin-border);
}
@container (height < 115px) {
  .caption { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  .mascot { transition: none; }
}
</style>
