<script setup>
/**
 * Everything a player must pass before a game: logged in → arena session →
 * a username (needs_username). Renders the default slot only when ready.
 */
import { onMounted, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useArenaSessionStore } from '../stores/arenaSession'
import { ARENA_ERR } from '../services/errors'
import UsernamePicker from './UsernamePicker.vue'
import SignInCta from './SignInCta.vue'

const { t } = useI18n()
const session = useArenaSessionStore()

function start() {
  if (session.isLoggedIn) session.ensure().catch(() => {})
}
onMounted(start)
watch(() => session.isLoggedIn, start)
</script>

<template>
  <div class="gate">
    <div v-if="!session.isLoggedIn" class="gate__panel">
      <SignInCta :label="t('arena.cta.signInToPlay')" />
    </div>
    <div v-else-if="session.status === 'error'" class="gate__panel" role="alert">
      <p class="gate__msg">
        {{ session.errorCode === ARENA_ERR.BAD_ACCESS_CODE ? t('arena.errors.session')
          : session.errorCode === ARENA_ERR.BANNED ? t('arena.errors.banned') : t('arena.errors.generic') }}
      </p>
      <SignInCta v-if="session.errorCode === ARENA_ERR.BAD_ACCESS_CODE" ghost />
      <button v-else-if="session.errorCode !== ARENA_ERR.BANNED" type="button" class="arena-btn arena-btn--ghost" @click="start">
        {{ t('arena.board.retry') }}
      </button>
    </div>
    <div v-else-if="!session.isReady" class="gate__panel" aria-busy="true">
      <span class="gate__spin" aria-hidden="true"></span>
    </div>
    <div v-else-if="session.needsUsername" class="gate__panel gate__panel--name">
      <h2 class="gate__title">{{ t('arena.username.title') }}</h2>
      <p class="gate__body">{{ t('arena.username.body') }}</p>
      <UsernamePicker mode="first" />
    </div>
    <slot v-else />
  </div>
</template>

<style scoped>
.gate__panel { display: grid; gap: 12px; justify-items: start; padding: 8px 0; }
.gate__panel--name { gap: 8px; }
.gate__title { margin: 0; font-family: var(--font-heading); font-size: 24px; font-weight: 800; }
.gate__body { margin: 0 0 8px; font-size: 16px; opacity: 0.8; max-width: 46ch; }
.gate__msg { margin: 0; font-size: 16px; font-weight: 600; }
.gate__spin {
  width: 28px; height: 28px; border-radius: 50%;
  border: 3px solid color-mix(in srgb, currentColor 25%, transparent);
  border-top-color: var(--arena-light);
  animation: gspin 0.8s linear infinite;
}
@keyframes gspin { to { transform: rotate(360deg); } }
</style>
