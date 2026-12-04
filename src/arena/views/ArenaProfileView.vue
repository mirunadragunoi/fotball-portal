<script setup>
import '../styles/arena-tokens.css'
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useArenaSessionStore } from '../stores/arenaSession'
import { getMe } from '../services/arenaApi'
import { errorKey } from '../services/errors'
import { useArenaFormat } from '../composables/useArenaFormat'
import ArenaPageHero from '../components/ArenaPageHero.vue'
import PlayGate from '../components/PlayGate.vue'
import UsernamePicker from '../components/UsernamePicker.vue'
import ArenaDialog from '../components/ArenaDialog.vue'

const { t } = useI18n()
const { date, num } = useArenaFormat()
const router = useRouter()
const session = useArenaSessionStore()

const me = ref(null)
const loading = ref(false)
const error = ref('')
const renaming = ref(false)
const confirmDelete = ref(false)
const deleting = ref(false)
const deletedMsg = ref('')

const renameLocked = computed(() => {
  const at = me.value?.player?.rename_available_at
  return Boolean(me.value?.player?.username && at && Date.parse(at) > Date.now())
})

async function load() {
  loading.value = true
  error.value = ''
  try {
    me.value = await session.call((tk) => getMe(tk))
  } catch (e) {
    error.value = t(`arena.errors.${errorKey(e)}`)
  } finally {
    loading.value = false
  }
}

function onRenamed() {
  renaming.value = false
  load()
}

async function doDelete() {
  deleting.value = true
  try {
    await session.deleteProfile()
    confirmDelete.value = false
    deletedMsg.value = t('arena.profile.deleted')
    me.value = null
    setTimeout(() => router.push('/arena'), 1600)
  } catch (e) {
    error.value = t(`arena.errors.${errorKey(e)}`)
  } finally {
    deleting.value = false
  }
}

onMounted(() => { session.ensure().then(load).catch(() => {}) })

const quizStats = computed(() => {
  const q = me.value?.stats?.quiz || {}
  return [
    ['bestAll', q.best_all], ['bestWeek', q.best_week], ['bestDay', q.best_day], ['runs', q.runs], ['pointsWeek', q.points_week],
  ]
})
const skStats = computed(() => {
  const k = me.value?.stats?.spotkick || {}
  return [
    ['elo', k.elo], ['liveGames', k.live_games], ['wins', k.wins], ['losses', k.losses], ['cpuGames', k.cpu_games], ['pointsWeek', k.points_week],
  ]
})
</script>

<template>
  <main class="arena-root profile">
    <ArenaPageHero :title="t('arena.profile.title')">
      <template #back><RouterLink to="/arena">← {{ t('arena.cta.back') }}</RouterLink></template>
    </ArenaPageHero>

    <div class="profile__body">
      <p v-if="deletedMsg" class="profile__done" role="status">{{ deletedMsg }}</p>

      <PlayGate v-else>
        <p v-if="error" class="profile__err" role="alert">{{ error }}</p>

        <section class="profile__card" aria-labelledby="pf-name">
          <h2 id="pf-name" class="profile__h2">{{ t('arena.profile.nameLabel') }}</h2>
          <template v-if="!renaming">
            <p class="profile__name">{{ me?.player?.username || session.username || t('arena.profile.noName') }}</p>
            <p v-if="renameLocked" class="profile__note">{{ t('arena.profile.renameAvailable', { date: date(me.player.rename_available_at) }) }}</p>
            <button type="button" class="arena-btn arena-btn--ghost arena-btn--sm" :disabled="renameLocked" @click="renaming = true">
              {{ t('arena.profile.rename') }}
            </button>
          </template>
          <UsernamePicker v-else mode="rename" :initial="me?.player?.username || ''" @done="onRenamed" @cancel="renaming = false" />
        </section>

        <div class="profile__stats" :aria-busy="loading ? 'true' : 'false'">
          <section class="profile__card" aria-labelledby="pf-quiz">
            <h2 id="pf-quiz" class="profile__h2">{{ t('arena.games.quiz.name') }}</h2>
            <dl class="profile__dl">
              <div v-for="[k, v] in quizStats" :key="k">
                <dt>{{ t(`arena.profile.${k}`) }}</dt>
                <dd class="arena-tnum">{{ v ?? '–' }}</dd>
              </div>
            </dl>
          </section>
          <section class="profile__card" aria-labelledby="pf-sk">
            <h2 id="pf-sk" class="profile__h2">{{ t('arena.games.spotkick.name') }}</h2>
            <dl class="profile__dl">
              <div v-for="[k, v] in skStats" :key="k">
                <dt>{{ t(`arena.profile.${k}`) }}</dt>
                <dd class="arena-tnum">{{ v == null ? '–' : num(v) }}</dd>
              </div>
            </dl>
            <p class="profile__note">{{ t('arena.profile.eloHint') }}</p>
          </section>
        </div>

        <section class="profile__card profile__danger" aria-labelledby="pf-del">
          <h2 id="pf-del" class="profile__h2">{{ t('arena.profile.deleteTitle') }}</h2>
          <p class="profile__note">{{ t('arena.profile.deleteBody') }}</p>
          <button type="button" class="arena-btn arena-btn--danger arena-btn--sm" @click="confirmDelete = true">
            {{ t('arena.profile.deleteTitle') }}
          </button>
        </section>
      </PlayGate>
    </div>

    <ArenaDialog v-model:open="confirmDelete" :title="t('arena.profile.deleteConfirmTitle')">
      <p>{{ t('arena.profile.deleteConfirmBody') }}</p>
      <template #actions>
        <button type="button" class="arena-btn arena-btn--ghost arena-btn--sm" @click="confirmDelete = false">{{ t('arena.profile.cancel') }}</button>
        <button type="button" class="arena-btn arena-btn--danger arena-btn--sm" :disabled="deleting" @click="doDelete">{{ t('arena.profile.deleteConfirm') }}</button>
      </template>
    </ArenaDialog>
  </main>
</template>

<style scoped>
.profile__body {
  max-width: 880px;
  margin: 0 auto;
  padding: 32px var(--content-padding) 64px;
  color: var(--color-text);
}
.profile__body :deep(.gate) { display: grid; gap: 20px; }
.profile__card {
  display: grid;
  gap: 10px;
  justify-items: start;
  padding: 22px;
  border-radius: var(--radius-card);
  background: var(--color-surface);
  border: 1px solid var(--color-line);
  box-shadow: var(--shadow-card);
}
.profile__h2 { margin: 0; font-family: var(--font-heading); font-size: 20px; font-weight: 800; }
.profile__name { margin: 0; font-family: var(--font-heading); font-size: 36px; font-weight: 800; line-height: 1.1; overflow-wrap: anywhere; }
.profile__note { margin: 0; font-size: 15px; color: var(--color-text-secondary); }
.profile__stats { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px; }
.profile__dl { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px 16px; margin: 0; width: 100%; }
.profile__dl dt { font-size: 13px; color: var(--color-text-secondary); }
.profile__dl dd { margin: 2px 0 0; font-family: var(--font-heading); font-size: 24px; font-weight: 800; }
.profile__danger { border-color: color-mix(in srgb, var(--arena-bad) 40%, transparent); }
.profile__err { margin: 0; color: var(--arena-bad); font-weight: 700; }
.profile__done { font-size: 18px; font-weight: 700; }
@media (max-width: 767px) {
  .profile__body { padding: 24px 16px 48px; }
  .profile__stats { grid-template-columns: 1fr; }
}
</style>
