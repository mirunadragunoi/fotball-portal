<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

const props = defineProps({
  remainingMs: { type: Number, required: true },
  totalMs: { type: Number, default: 8000 },
})
const { t } = useI18n()
const R = 22
const C = 2 * Math.PI * R
const secs = computed(() => Math.max(0, Math.ceil(props.remainingMs / 1000)))
const offset = computed(() => C * (1 - Math.max(0, Math.min(1, props.remainingMs / props.totalMs))))
const low = computed(() => props.remainingMs <= 3000)
</script>

<template>
  <div class="ring" :class="{ 'is-low': low }" role="timer" :aria-label="t('arena.spotkick.secondsLeft', { s: secs })">
    <svg viewBox="0 0 52 52" width="56" height="56" aria-hidden="true">
      <circle cx="26" cy="26" :r="R" class="ring__track" />
      <circle cx="26" cy="26" :r="R" class="ring__arc" :stroke-dasharray="C" :stroke-dashoffset="offset" />
    </svg>
    <span class="ring__num arena-tnum" aria-hidden="true">{{ secs }}</span>
  </div>
</template>

<style scoped>
.ring { position: relative; width: 56px; height: 56px; color: var(--arena-on-night); }
.ring svg { transform: rotate(-90deg); }
.ring__track { fill: none; stroke: var(--arena-night-line); stroke-width: 5; }
.ring__arc { fill: none; stroke: var(--arena-light); stroke-width: 5; stroke-linecap: round; transition: stroke-dashoffset 0.12s linear; }
.ring.is-low .ring__arc { stroke: var(--arena-bad); }
.ring__num { position: absolute; inset: 0; display: grid; place-items: center; font-family: var(--font-heading); font-size: 20px; font-weight: 800; }
</style>
