<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useArenaSessionStore } from '../../stores/arenaSession'
import { useSpotKickClient } from './useSpotKickClient'
import CpuChip from '../../components/CpuChip.vue'
import ArenaDialog from '../../components/ArenaDialog.vue'
import ReportDialog from '../../components/ReportDialog.vue'
import ScoreBug from './ScoreBug.vue'
import TurnRing from './TurnRing.vue'
import GoalStage from './GoalStage.vue'

const emit = defineEmits(['ended'])
const { t } = useI18n()
const session = useArenaSessionStore()
const { state: s, findMatch, cancel, commit, leave, backToLobby } = useSpotKickClient()

const power = ref('normal')
const now = ref(Date.now())
const confirmLeave = ref(false)
const reportTarget = ref(null)
const clock = setInterval(() => { now.value = Date.now() }, 200)
onBeforeUnmount(() => clearInterval(clock))

const opp = computed(() => (s.you === 'a' ? 'b' : 'a'))
const searchLeft = computed(() => Math.max(0, Math.ceil((s.searchEndsAt - now.value) / 1000)))
const choosing = computed(() => s.phase === 'playing' && s.round && !s.round.committed && !s.reveal)
const turnLeft = computed(() => (s.round ? Math.max(0, s.round.deadlineAt - now.value) : 0))
const oppReconnectLeft = computed(() => Math.max(0, Math.ceil((s.oppReconnectAt - now.value) / 1000)))
const kickNo = computed(() => (s.round ? Math.ceil(s.round.round / 2) : 0))
const youWon = computed(() => s.end && s.end.winner === s.you)
const autoNote = computed(() => Boolean(s.reveal?.auto?.[s.you]))
const opponentId = computed(() => s.opponent?.player_id ?? s.opponent?.id ?? null)
const canReportOpp = computed(() => s.mode === 'live' && opponentId.value)

function pick(side) {
  if (!choosing.value) return
  if (s.round.role === 'shooter') commit({ dir: side, power: power.value })
  else commit({ dive: side })
}

function doLeave() {
  confirmLeave.value = false
  leave()
}

watch(() => s.round?.round, () => { power.value = 'normal' })
watch(() => s.phase, (p) => { if (p === 'ended') emit('ended') })

// On a phone the goal sits below the intro: bring the pitch into view when a match is found.
const skRoot = ref(null)
watch(() => s.phase, (p) => {
  if (p !== 'matched') return
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  nextTick(() => skRoot.value?.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' }))
})
</script>

<template>
  <div ref="skRoot" class="sk arena-floodlit" :class="{ 'sk--vs': s.phase === 'matched' }">
    <!-- Lobby -->
    <div v-if="s.phase === 'idle' || s.phase === 'connecting'" class="sk__center">
      <p v-if="s.error" class="sk__err" role="alert">{{ t(`arena.${s.error}`) }}</p>
      <button type="button" class="arena-btn sk__big" :disabled="s.phase === 'connecting'" @click="findMatch">
        {{ s.phase === 'connecting' ? t('arena.spotkick.connecting') : t('arena.spotkick.findMatch') }}
      </button>
    </div>

    <!-- Matchmaking: up to 5 s for another human, then CPU -->
    <div v-else-if="s.phase === 'queued'" class="sk__center sk__mm" aria-live="polite">
      <div class="sk__radar" aria-hidden="true">
        <span></span><span></span><span></span>
        <b class="arena-tnum">{{ searchLeft }}</b>
      </div>
      <p class="sk__mm-text">{{ t('arena.spotkick.searching') }}</p>
      <p class="arena-sr">{{ searchLeft }}</p>
      <button type="button" class="arena-btn arena-btn--ghost" @click="cancel">{{ t('arena.spotkick.cancel') }}</button>
    </div>

    <!-- Matched: a compact versus strip (shown until the server's first round_start), so that
         on a phone the leaderboard below stays in view. -->
    <div v-else-if="s.phase === 'matched'" class="sk__vs" aria-live="polite">
      <div class="sk__vs-row">
        <span class="sk__vs-name sk__vs-name--me" :title="session.username || t('arena.spotkick.you')">{{ session.username || t('arena.spotkick.you') }}</span>
        <span class="sk__vs-x" aria-hidden="true">vs</span>
        <span class="sk__vs-opp">
          <span class="sk__vs-name" :title="s.opponent?.username">{{ s.opponent?.username }}</span>
          <CpuChip v-if="s.opponent?.is_cpu" class="sk__vs-cpu" />
        </span>
      </div>
      <p class="sk__vs-note">
        <template v-if="s.opponent?.is_cpu">{{ t('arena.spotkick.noOpponent') }}</template>
        <template v-else>{{ t('arena.spotkick.onlineOpponent') }}<template v-if="s.opponent?.elo"> · {{ t('arena.spotkick.elo') }} {{ s.opponent.elo }}</template></template>
      </p>
      <p class="sk__kickoff">
        <span class="sk__kickoff-bar" aria-hidden="true"><i></i></span>
        <span>{{ t('arena.spotkick.kickoff') }}</span>
      </p>
    </div>

    <!-- Playing -->
    <div v-else-if="s.phase === 'playing'" class="sk__play">
      <ScoreBug :you="s.you" :score="s.score" :history="s.history" :you-name="session.username || ''" :opponent="s.opponent" />

      <p v-if="s.connection === 'reconnecting'" class="sk__alert" role="alert">{{ t('arena.spotkick.reconnecting') }}</p>
      <p v-else-if="s.oppStatus === 'disconnected'" class="sk__alert" role="status">
        {{ t('arena.spotkick.oppDisconnected', { s: oppReconnectLeft }) }}
      </p>
      <p v-else-if="s.cpuTookOver" class="sk__alert sk__alert--soft" role="status">
        {{ t('arena.spotkick.cpuTookOver') }} <CpuChip />
      </p>

      <div v-if="s.round" class="sk__turn">
        <p class="sk__role" :class="`is-${s.round.role}`">
          <span>{{ s.round.role === 'shooter' ? t('arena.spotkick.roleShoot') : t('arena.spotkick.roleKeep') }}</span>
          <small>{{ s.round.round > 10 ? t('arena.spotkick.suddenDeath') : t('arena.spotkick.kick', { n: kickNo }) }}</small>
        </p>
        <TurnRing v-if="!s.reveal" :remaining-ms="turnLeft" :total-ms="s.round.turnMs" />
      </div>

      <GoalStage
        :reveal="s.reveal"
        :choosing="choosing"
        :role="s.round?.role || 'shooter'"
        :picked="s.round?.myChoice ? (s.round.myChoice.dir || s.round.myChoice.dive) : null"
        @pick="pick"
      />

      <div class="sk__controls">
        <fieldset v-if="choosing && s.round.role === 'shooter'" class="sk__power">
          <legend class="sk__power-legend">{{ t('arena.spotkick.power') }}</legend>
          <label v-for="p in ['soft', 'normal', 'hard']" :key="p" class="sk__power-opt" :class="{ 'is-on': power === p }">
            <input v-model="power" type="radio" name="sk-power" :value="p" />
            <span>{{ t(`arena.spotkick.${p}`) }}</span>
          </label>
        </fieldset>
        <p v-if="choosing" class="sk__hint">{{ s.round.role === 'shooter' ? t('arena.spotkick.pickSide') : t('arena.spotkick.pickDive') }}</p>
        <p v-if="s.round && !s.reveal" class="sk__status" aria-live="polite">
          <span v-if="s.round.committed" class="sk__locked">{{ t('arena.spotkick.lockedIn') }}</span>
          <span v-if="s.round.oppCommitted || s.round.committed" :class="{ 'is-on': s.round.oppCommitted }" class="sk__opp">
            <span class="sk__opp-dot" aria-hidden="true"></span>
            {{ s.round.oppCommitted ? t('arena.spotkick.oppChosen') : (s.round.committed ? t('arena.spotkick.waitingOpp') : '') }}
          </span>
        </p>
        <p v-if="s.reveal && autoNote" class="sk__hint">{{ t('arena.spotkick.auto') }}</p>
      </div>

      <button type="button" class="sk__leave" @click="confirmLeave = true">{{ t('arena.spotkick.leave') }}</button>
    </div>

    <!-- Result -->
    <div v-else-if="s.phase === 'ended'" class="sk__center sk__result">
      <template v-if="s.end">
        <p class="sk__res-title" :class="{ 'is-win': youWon }">{{ youWon ? t('arena.spotkick.youWin') : t('arena.spotkick.youLose') }}</p>
        <p class="sk__res-reason">
          {{ s.end.reason === 'forfeit' ? (youWon ? t('arena.spotkick.reasonForfeitWin') : t('arena.spotkick.reasonForfeitLoss')) : t('arena.spotkick.reasonNormal') }}
        </p>
        <ScoreBug :you="s.you" :score="s.score" :history="s.history" :you-name="session.username || ''" :opponent="s.opponent" class="sk__res-bug" />
        <dl class="sk__res-grid">
          <div v-if="s.end.elo">
            <dt>{{ t('arena.spotkick.elo') }}</dt>
            <dd class="arena-tnum">{{ s.end.elo.before }} → {{ s.end.elo.after }}</dd>
          </div>
          <div>
            <dt>{{ t('arena.spotkick.points') }}</dt>
            <dd class="arena-tnum">+{{ s.end.points_awarded || 0 }}</dd>
          </div>
        </dl>
      </template>
      <template v-else>
        <p class="sk__res-title">{{ t('arena.spotkick.youLose') }}</p>
        <p class="sk__res-reason" role="alert">{{ s.lostByDisconnect ? t('arena.spotkick.reconnectFailed') : t(`arena.${s.error || 'spotkick.matchError'}`) }}</p>
      </template>
      <div class="sk__res-actions">
        <button type="button" class="arena-btn" @click="findMatch">{{ t('arena.cta.playAgain') }}</button>
        <button type="button" class="arena-btn arena-btn--ghost" @click="backToLobby">{{ t('arena.spotkick.backToLobby') }}</button>
        <button
          v-if="canReportOpp"
          type="button"
          class="arena-btn arena-btn--ghost arena-btn--sm"
          @click="reportTarget = { id: opponentId, name: s.opponent?.username }"
        >
          {{ t('arena.spotkick.reportOpp') }}
        </button>
      </div>
    </div>

    <ArenaDialog v-model:open="confirmLeave" :title="t('arena.spotkick.leaveConfirmTitle')">
      <p>{{ t('arena.spotkick.leaveConfirmBody') }}</p>
      <template #actions>
        <button type="button" class="arena-btn arena-btn--ghost arena-btn--sm" @click="confirmLeave = false">{{ t('arena.spotkick.stay') }}</button>
        <button type="button" class="arena-btn arena-btn--danger arena-btn--sm" @click="doLeave">{{ t('arena.spotkick.leaveConfirm') }}</button>
      </template>
    </ArenaDialog>
    <ReportDialog :target="reportTarget" context="match" @close="reportTarget = null" />
  </div>
</template>

<style scoped>
.sk { scroll-margin-top: calc(var(--header-height, 64px) + 8px); }
.sk {
  position: relative;
  border-radius: calc(var(--radius-card) + 4px);
  padding: 18px;
  min-height: 420px;
  display: flex;
  flex-direction: column;
  font-size: 17px;
}
.sk__center { flex: 1; display: grid; place-items: center; align-content: center; gap: 16px; text-align: center; }
.sk__big { min-height: 64px; min-width: 220px; font-size: 22px; }
.sk__err { margin: 0; color: var(--arena-light); font-weight: 700; }

/* Matchmaking radar */
.sk__radar { position: relative; width: 160px; height: 160px; display: grid; place-items: center; }
.sk__radar span {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  border: 2px solid var(--arena-light);
  opacity: 0;
  animation: radar 2.4s ease-out infinite;
}
.sk__radar span:nth-child(2) { animation-delay: 0.8s; }
.sk__radar span:nth-child(3) { animation-delay: 1.6s; }
@keyframes radar { 0% { transform: scale(0.35); opacity: 0.9; } 100% { transform: scale(1); opacity: 0; } }
.sk__radar b {
  position: relative;
  display: grid;
  place-items: center;
  width: 76px;
  height: 76px;
  border-radius: 50%;
  background: var(--arena-light);
  color: var(--arena-on-light);
  font-family: var(--font-heading);
  font-size: 40px;
  font-weight: 800;
}
.sk__mm-text { margin: 0; font-size: 19px; font-weight: 700; }

/* Versus: a compact strip, about half the stage height, while the server counts down to round 1. */
.sk.sk--vs { min-height: 0; padding-block: 16px 14px; }
.sk__vs { display: grid; gap: 8px; justify-items: center; text-align: center; }
.sk__vs-row {
  width: 100%;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  gap: 10px;
}
.sk__vs-name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: var(--font-heading);
  font-size: clamp(20px, 4.4vw, 32px);
  font-weight: 800;
  line-height: 1.15;
}
.sk__vs-name--me { text-align: right; }
.sk__vs-opp { min-width: 0; display: flex; align-items: center; gap: 6px; justify-content: flex-start; }
.sk__vs-cpu { flex: 0 0 auto; }
.sk__vs-x {
  padding: 3px 10px;
  font-family: var(--font-heading);
  font-weight: 800;
  font-size: 15px;
  background: var(--arena-light);
  color: var(--arena-on-light);
  clip-path: polygon(7px 0, 100% 0, calc(100% - 7px) 100%, 0 100%);
}
.sk__vs-note { margin: 0; font-size: 15px; line-height: 1.35; color: var(--arena-on-night-dim); max-width: 40ch; }
/* Kick-off cue: a whistle-length bar that fills once (decorative; the server starts round 1). */
.sk__kickoff { margin: 2px 0 0; display: flex; align-items: center; gap: 10px; font-size: 15px; font-weight: 800; color: var(--arena-on-night); }
.sk__kickoff-bar { width: 72px; height: 6px; border-radius: 3px; overflow: hidden; background: var(--arena-night-line); }
.sk__kickoff-bar i {
  display: block;
  height: 100%;
  background: var(--arena-light);
  transform-origin: left center;
  animation: sk-kickoff 1.8s linear forwards;
}
@keyframes sk-kickoff { from { transform: scaleX(0); } to { transform: scaleX(1); } }

/* Playing */
.sk__play { display: grid; gap: 12px; }
.sk__alert {
  margin: 0;
  padding: 10px 14px;
  border-radius: 10px;
  background: var(--arena-bad);
  color: #ffffff;
  font-weight: 700;
  font-size: 15px;
  display: flex;
  align-items: center;
  gap: 8px;
}
.sk__alert--soft { background: var(--arena-night-2); color: var(--arena-on-night); }
.sk__turn { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.sk__role { margin: 0; display: grid; gap: 2px; }
.sk__role span {
  display: inline-block;
  padding: 4px 16px 6px 12px;
  font-family: var(--font-heading);
  font-size: clamp(22px, 4.5vw, 30px);
  font-weight: 800;
  line-height: 1.1;
  clip-path: polygon(0 0, 100% 0, calc(100% - var(--arena-cut)) 100%, 0 100%);
}
.sk__role.is-shooter span { background: var(--arena-light); color: var(--arena-on-light); }
.sk__role.is-keeper span { background: var(--arena-on-night); color: var(--arena-night); }
.sk__role small { font-size: 14px; font-weight: 700; color: var(--arena-on-night-dim); }

.sk__controls { display: grid; gap: 10px; justify-items: center; min-height: 56px; }
.sk__power { display: flex; gap: 6px; border: 0; margin: 0; padding: 0; flex-wrap: wrap; justify-content: center; }
.sk__power-legend { width: 100%; text-align: center; font-size: 14px; font-weight: 700; color: var(--arena-on-night-dim); margin-bottom: 6px; }
.sk__power-opt {
  position: relative;
  min-width: 92px;
  min-height: 48px;
  display: grid;
  place-items: center;
  padding: 0 14px;
  border-radius: var(--radius-button);
  background: var(--arena-night-2);
  box-shadow: inset 0 0 0 1.5px var(--arena-night-line);
  font-weight: 800;
  cursor: pointer;
}
.sk__power-opt input { position: absolute; opacity: 0; inset: 0; cursor: pointer; }
.sk__power-opt:focus-within { outline: 3px solid var(--arena-light); outline-offset: 2px; }
.sk__power-opt.is-on { background: var(--arena-light); color: var(--arena-on-light); }
.sk__hint { margin: 0; font-size: 15px; color: var(--arena-on-night-dim); text-align: center; }
.sk__status { margin: 0; display: flex; flex-wrap: wrap; gap: 14px; justify-content: center; align-items: center; font-weight: 700; }
.sk__locked { padding: 3px 10px; border-radius: 6px; background: var(--arena-night-2); }
.sk__opp { display: inline-flex; align-items: center; gap: 8px; color: var(--arena-on-night-dim); }
.sk__opp-dot { width: 10px; height: 10px; border-radius: 50%; box-shadow: inset 0 0 0 2px currentColor; }
.sk__opp.is-on { color: var(--arena-on-night); }
.sk__opp.is-on .sk__opp-dot { background: var(--arena-good); box-shadow: none; }
.sk__leave {
  justify-self: end;
  min-height: 44px;
  padding: 0 12px;
  border: 0;
  background: transparent;
  color: var(--arena-on-night-dim);
  font-size: 14px;
  font-weight: 700;
  text-decoration: underline;
  cursor: pointer;
}

/* Result */
.sk__res-title { margin: 0; font-family: var(--font-heading); font-size: clamp(40px, 9vw, 64px); font-weight: 800; line-height: 1; }
.sk__res-title.is-win { color: var(--arena-light); }
.sk__res-reason { margin: 0; color: var(--arena-on-night-dim); }
.sk__res-bug { width: min(420px, 100%); }
.sk__res-grid { display: flex; gap: 10px; margin: 0; }
.sk__res-grid div { padding: 10px 16px; border-radius: 10px; background: var(--arena-night-2); }
.sk__res-grid dt { font-size: 13px; color: var(--arena-on-night-dim); }
.sk__res-grid dd { margin: 4px 0 0; font-family: var(--font-heading); font-size: 24px; font-weight: 800; }
.sk__res-actions { display: flex; flex-wrap: wrap; gap: 10px; justify-content: center; }

@media (max-width: 599px) {
  .sk { padding: 12px; }
}
</style>
