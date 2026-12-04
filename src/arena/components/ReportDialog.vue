<script setup>
import { ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import ArenaDialog from './ArenaDialog.vue'
import { useArenaSessionStore } from '../stores/arenaSession'
import { reportPlayer } from '../services/arenaApi'
import { errorKey } from '../services/errors'

const props = defineProps({
  target: { type: Object, default: null }, // { id, name }
  context: { type: String, default: 'leaderboard' }, // leaderboard | match
})
const emit = defineEmits(['close'])
const { t } = useI18n()
const session = useArenaSessionStore()
const reason = ref('offensive_name')
const sending = ref(false)
const done = ref(false)
const error = ref('')

watch(() => props.target, () => {
  reason.value = 'offensive_name'
  done.value = false
  error.value = ''
})

// Nothing is sent until the player presses the explicit "Report" button below; Cancel, Esc,
// the close button and the backdrop all close the dialog without calling the API.
async function send() {
  if (!props.target || sending.value || done.value) return
  sending.value = true
  error.value = ''
  try {
    await session.call((tk) => reportPlayer(tk, { playerId: props.target.id, reason: reason.value, context: props.context }))
    done.value = true
  } catch (e) {
    error.value = t(`arena.errors.${errorKey(e)}`)
  } finally {
    sending.value = false
  }
}
</script>

<template>
  <ArenaDialog
    :open="Boolean(target)"
    :title="t('arena.report.title', { name: target?.name || '' })"
    @update:open="(v) => !v && emit('close')"
  >
    <p v-if="done" role="status">{{ t('arena.report.sent') }}</p>
    <p v-if="!done" class="rep__confirm">{{ t('arena.report.confirm', { name: target?.name || '' }) }}</p>
    <fieldset v-if="!done" class="rep">
      <legend class="rep__legend">{{ t('arena.report.reasonLabel') }}</legend>
      <label v-for="r in ['offensive_name', 'cheating', 'other']" :key="r" class="rep__opt">
        <input v-model="reason" type="radio" name="arena-report-reason" :value="r" />
        <span>{{ t(`arena.report.${r}`) }}</span>
      </label>
      <p v-if="error" class="rep__err" role="alert">{{ error }}</p>
    </fieldset>
    <template #actions>
      <button type="button" class="arena-btn arena-btn--ghost arena-btn--sm" @click="emit('close')">
        {{ done ? 'OK' : t('arena.report.cancel') }}
      </button>
      <button v-if="!done" type="button" class="arena-btn arena-btn--danger arena-btn--sm" :disabled="sending" @click="send">
        {{ t('arena.report.send') }}
      </button>
    </template>
  </ArenaDialog>
</template>

<style scoped>
.rep__confirm { margin: 0 0 12px; color: var(--color-text); }
.rep { border: 0; margin: 0; padding: 0; display: grid; gap: 6px; }
.rep__legend { font-weight: 700; color: var(--color-text); margin-bottom: 6px; }
.rep__opt { display: flex; align-items: center; gap: 10px; min-height: 44px; color: var(--color-text); cursor: pointer; }
.rep__opt input { width: 20px; height: 20px; accent-color: var(--arena-light); }
.rep__err { color: var(--arena-bad); margin: 4px 0 0; }
</style>
