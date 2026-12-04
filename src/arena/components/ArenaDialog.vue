<script>
let dialogSeq = 0
</script>

<script setup>
import { ref, watch, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'

/** Native <dialog> (focus trap + Esc for free). v-model:open. */
const props = defineProps({
  open: { type: Boolean, default: false },
  title: { type: String, required: true },
})
const emit = defineEmits(['update:open'])
const { t } = useI18n()
const el = ref(null)
const titleId = `arena-dlg-${++dialogSeq}`

function sync() {
  const d = el.value
  if (!d) return
  if (props.open && !d.open) d.showModal?.()
  if (!props.open && d.open) d.close()
}
watch(() => props.open, sync)
onMounted(sync)
</script>

<template>
  <dialog ref="el" class="arena-dialog arena-root" :aria-labelledby="titleId" @close="emit('update:open', false)">
    <div class="arena-dialog__head">
      <h2 :id="titleId" class="arena-dialog__title">{{ title }}</h2>
      <button type="button" class="arena-dialog__x" :aria-label="t('arena.report.cancel')" @click="emit('update:open', false)">
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M3 3l10 10M13 3 3 13" stroke="currentColor" stroke-width="1.8" /></svg>
      </button>
    </div>
    <div class="arena-dialog__body"><slot /></div>
    <div v-if="$slots.actions" class="arena-dialog__actions"><slot name="actions" /></div>
  </dialog>
</template>

<style scoped>
.arena-dialog {
  width: min(440px, calc(100vw - 32px));
  border: 0;
  padding: 0;
  border-radius: var(--radius-card);
  background: var(--color-surface);
  color: var(--color-text);
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.45);
}
.arena-dialog::backdrop { background: color-mix(in srgb, var(--arena-night) 70%, transparent); }
.arena-dialog__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 18px 20px 0;
}
.arena-dialog__title { margin: 0; font-family: var(--font-heading); font-size: 21px; font-weight: 800; line-height: 1.2; }
.arena-dialog__x {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--color-text-secondary);
  cursor: pointer;
}
.arena-dialog__body { padding: 12px 20px 4px; font-size: 16px; line-height: 1.5; color: var(--color-text-secondary); }
.arena-dialog__actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 10px; padding: 16px 20px 20px; }
</style>
