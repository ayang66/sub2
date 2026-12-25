<template>
  <img :src="resolveSiteLogo(logo)" alt="Logo" class="object-contain" />
</template>

<script setup lang="ts">
import { resolveSiteLogo } from '@/utils/branding'

defineProps<{ logo: string }>()
</script>
