<script setup>
import { useI18n } from 'vue-i18n'

defineProps({
  /** 'chip' = "CPU", 'vs' = "vs CPU" */
  variant: { type: String, default: 'chip' },
})
const { t } = useI18n()
</script>

<template>
  <span class="cpu-chip" :title="t('arena.cpu.long')">
    <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
      <rect x="3.5" y="3.5" width="9" height="9" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6" />
      <path d="M6 1.5v2M10 1.5v2M6 12.5v2M10 12.5v2M1.5 6h2M1.5 10h2M12.5 6h2M12.5 10h2" stroke="currentColor" stroke-width="1.4" />
    </svg>
    <span>{{ variant === 'vs' ? t('arena.cpu.vs') : t('arena.cpu.chip') }}</span>
    <span class="arena-sr">({{ t('arena.cpu.long') }})</span>
  </span>
</template>

<style scoped>
.cpu-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 7px 2px 5px;
  border-radius: 4px;
  font-family: var(--font-body);
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.06em;
  line-height: 1.4;
  white-space: nowrap;
  color: currentColor;
  background: color-mix(in srgb, currentColor 12%, transparent);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, currentColor 35%, transparent);
  vertical-align: middle;
}
</style>
