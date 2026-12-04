<script setup>
import { ref, computed, watch, onBeforeUnmount } from 'vue'
import { useI18n } from 'vue-i18n'
import { useArenaSessionStore } from '../stores/arenaSession'
import { checkUsername } from '../services/arenaApi'
import { errorKey } from '../services/errors'
import { useArenaFormat } from '../composables/useArenaFormat'

const props = defineProps({
  initial: { type: String, default: '' },
  /** 'first' = gate before playing (no cancel), 'rename' = from the profile. */
  mode: { type: String, default: 'first' },
})
const emit = defineEmits(['done', 'cancel'])
const { t } = useI18n()
const { date } = useArenaFormat()
const session = useArenaSessionStore()

const PATTERN = /^[A-Za-z][A-Za-z0-9_]{2,15}$/
const REASON_KEY = { taken: 'nameTaken', reserved: 'nameReserved', offensive: 'nameOffensive', format: 'nameFormat' }
const value = ref(props.initial)
const check = ref('idle') // idle | checking | ok | bad
const message = ref('')
const saving = ref(false)
let timer = null
let seq = 0
const inputId = `arena-username-${Math.random().toString(36).slice(2, 8)}`

const trimmed = computed(() => value.value.trim())
const canSubmit = computed(() => check.value === 'ok' && !saving.value)

watch(trimmed, (v) => {
  clearTimeout(timer)
  message.value = ''
  if (!v || v === props.initial) { check.value = 'idle'; return }
  if (!PATTERN.test(v)) {
    check.value = 'bad'
    message.value = v.length >= 3 ? t('arena.errors.nameFormat') : ''
    return
  }
  check.value = 'checking'
  const my = ++seq
  timer = setTimeout(async () => {
    try {
      const r = await session.call((tk) => checkUsername(tk, v))
      if (my !== seq) return
      if (r.available) {
        check.value = 'ok'
      } else {
        check.value = 'bad'
        message.value = t(`arena.errors.${REASON_KEY[r.reason] || 'generic'}`)
      }
    } catch (e) {
      if (my !== seq) return
      check.value = 'idle'
      message.value = t(`arena.errors.${errorKey(e)}`)
    }
  }, 350)
})
onBeforeUnmount(() => clearTimeout(timer))

async function submit() {
  if (!canSubmit.value) return
  saving.value = true
  message.value = ''
  try {
    await session.chooseUsername(trimmed.value)
    emit('done', trimmed.value)
  } catch (e) {
    check.value = 'bad'
    const key = errorKey(e)
    message.value = key === 'nameTooSoon'
      ? t('arena.errors.nameTooSoon', { date: date(e.data?.retry_after) })
      : t(`arena.errors.${key}`)
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <form class="picker" novalidate @submit.prevent="submit">
    <label :for="inputId" class="picker__label">{{ t('arena.username.label') }}</label>
    <div class="picker__field" :class="`is-${check}`">
      <input
        :id="inputId"
        v-model="value"
        class="picker__input"
        type="text"
        inputmode="text"
        autocomplete="off"
        autocapitalize="off"
        spellcheck="false"
        maxlength="16"
        :placeholder="t('arena.username.placeholder')"
        :aria-invalid="check === 'bad' ? 'true' : 'false'"
        :aria-describedby="`${inputId}-rules ${inputId}-msg`"
      />
      <span class="picker__state" aria-hidden="true">
        <svg v-if="check === 'ok'" viewBox="0 0 16 16" width="18" height="18"><path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" stroke-width="2.2" /></svg>
        <span v-else-if="check === 'checking'" class="picker__spin"></span>
      </span>
    </div>
    <p :id="`${inputId}-rules`" class="picker__rules">{{ t('arena.username.rules') }}</p>
    <p :id="`${inputId}-msg`" class="picker__msg" :class="{ 'is-ok': check === 'ok' }" aria-live="polite">
      <template v-if="check === 'checking'">{{ t('arena.username.checking') }}</template>
      <template v-else-if="check === 'ok'">{{ t('arena.username.available') }}</template>
      <template v-else>{{ message }}</template>
    </p>
    <div class="picker__actions">
      <button type="submit" class="arena-btn" :disabled="!canSubmit">
        {{ saving ? t('arena.username.saving') : t('arena.username.submit') }}
      </button>
      <button v-if="mode === 'rename'" type="button" class="arena-btn arena-btn--ghost" @click="emit('cancel')">
        {{ t('arena.profile.cancel') }}
      </button>
    </div>
  </form>
</template>

<style scoped>
.picker { display: grid; gap: 6px; max-width: 420px; }
.picker__label { font-weight: 700; font-size: 15px; }
.picker__field { position: relative; }
.picker__input {
  width: 100%;
  min-height: 52px;
  padding: 0 48px 0 16px;
  border-radius: 10px;
  border: 2px solid color-mix(in srgb, currentColor 25%, transparent);
  background: color-mix(in srgb, currentColor 6%, transparent);
  color: inherit;
  font-family: var(--font-heading);
  font-size: 20px;
  font-weight: 700;
}
.picker__input::placeholder { color: inherit; opacity: 0.45; font-weight: 500; }
.picker__field.is-ok .picker__input { border-color: var(--arena-good); }
.picker__field.is-bad .picker__input { border-color: var(--arena-bad); }
.picker__state { position: absolute; right: 14px; top: 50%; transform: translateY(-50%); color: var(--arena-good); display: grid; }
.picker__spin {
  width: 16px; height: 16px; border-radius: 50%;
  border: 2px solid color-mix(in srgb, currentColor 30%, transparent);
  border-top-color: var(--arena-light);
  animation: pspin 0.8s linear infinite;
}
@keyframes pspin { to { transform: rotate(360deg); } }
.picker__rules { margin: 0; font-size: 14px; opacity: 0.75; }
.picker__msg { margin: 0; min-height: 22px; font-size: 15px; font-weight: 600; color: var(--arena-bad); }
.picker__msg.is-ok { color: var(--arena-good); }
.picker__actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 8px; }
</style>
