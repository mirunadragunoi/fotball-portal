<script setup>
import { useI18n } from 'vue-i18n'

const props = defineProps({
  modelValue: { type: String, default: 'week' },
  idPrefix: { type: String, required: true },
})
const emit = defineEmits(['update:modelValue'])
const { t } = useI18n()
const PERIODS = ['day', 'week', 'all']

function onKey(e, i) {
  const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
  if (!d) return
  e.preventDefault()
  const next = PERIODS[(i + d + PERIODS.length) % PERIODS.length]
  emit('update:modelValue', next)
  requestAnimationFrame(() => document.getElementById(`${props.idPrefix}-${next}`)?.focus())
}
</script>

<template>
  <div class="period-tabs" role="tablist" :aria-label="t('arena.board.periodLabel')">
    <button
      v-for="(p, i) in PERIODS"
      :id="`${idPrefix}-${p}`"
      :key="p"
      type="button"
      role="tab"
      class="period-tabs__tab"
      :class="{ 'is-active': modelValue === p }"
      :aria-selected="modelValue === p"
      :tabindex="modelValue === p ? 0 : -1"
      @click="emit('update:modelValue', p)"
      @keydown="onKey($event, i)"
    >
      {{ t(`arena.periods.${p}`) }}
    </button>
  </div>
</template>

<style scoped>
.period-tabs {
  display: inline-flex;
  gap: 4px;
  padding: 4px;
  border-radius: calc(var(--radius-button) + 4px);
  background: color-mix(in srgb, var(--color-text) 7%, transparent);
}
.period-tabs__tab {
  min-height: 40px;
  padding: 0 14px;
  border: 0;
  border-radius: var(--radius-button);
  background: transparent;
  color: var(--color-text-secondary);
  font-family: var(--font-body);
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
}
.period-tabs__tab.is-active {
  background: var(--color-surface);
  color: var(--color-text);
  box-shadow: var(--shadow-card);
}
</style>
