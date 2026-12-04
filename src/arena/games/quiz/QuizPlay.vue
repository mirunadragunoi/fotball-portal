<script setup>
/**
 * Quiz Sprint client. Server-authoritative: the client sends choices and a
 * timing hint; correctness, points, streak and the clock come from the server.
 */
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useArenaSessionStore } from '../../stores/arenaSession'
import { startQuizRun, answerQuiz, finishQuiz } from '../../services/arenaApi'
import { errorKey, ARENA_ERR } from '../../services/errors'
import { useArenaFormat } from '../../composables/useArenaFormat'

const emit = defineEmits(['finished'])
const { t } = useI18n()
const { num } = useArenaFormat()
const session = useArenaSessionStore()

const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
const FEEDBACK_MS = reduced ? 300 : 650

const phase = ref('ready') // ready | starting | playing | finishing | results | error
const runId = ref(null)
const durationMs = ref(60_000)
const question = ref(null)
const score = ref(0)
const streak = ref(0)
const timeLeft = ref(60_000)
const pending = ref(false)
const feedback = ref(null) // { choice, correctIndex, ok }
const pops = ref([]) // { id, text, kind }
const shake = ref(false)
const result = ref(null)
const errorMsg = ref('')
const live = ref('') // aria-live announcements

let endLocal = 0
let shownAt = 0
let raf = 0
let finishing = false
let popSeq = 0

const seconds = computed(() => Math.max(0, Math.ceil(timeLeft.value / 1000)))
const clockPct = computed(() => Math.max(0, Math.min(100, (timeLeft.value / durationMs.value) * 100)))
const lowTime = computed(() => timeLeft.value <= 10_000)
const multiplier = computed(() => (streak.value >= 10 ? 2 : streak.value >= 6 ? 1.5 : streak.value >= 3 ? 1.2 : 1))

function pop(text, kind) {
  const id = ++popSeq
  pops.value.push({ id, text, kind })
  setTimeout(() => { pops.value = pops.value.filter((p) => p.id !== id) }, 900)
}

function loop() {
  timeLeft.value = Math.max(0, endLocal - Date.now())
  if (phase.value === 'playing' && timeLeft.value <= 0 && !pending.value) {
    finish()
    return
  }
  if (phase.value === 'playing') raf = requestAnimationFrame(loop)
}

const quizRoot = ref(null)
function bringIntoView(el) {
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  el?.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' })
}

async function start() {
  phase.value = 'starting'
  errorMsg.value = ''
  result.value = null
  score.value = 0
  streak.value = 0
  finishing = false
  try {
    const data = await session.call((tk) => startQuizRun(tk))
    runId.value = data.run_id
    durationMs.value = data.duration_ms || 60_000
    const serverLeft = Date.parse(data.ends_at) - Date.parse(data.server_now)
    endLocal = Date.now() + (Number.isFinite(serverLeft) ? serverLeft : durationMs.value)
    question.value = data.question
    shownAt = performance.now()
    phase.value = 'playing'
    raf = requestAnimationFrame(loop)
    nextTick(() => bringIntoView(quizRoot.value))
  } catch (e) {
    if (e?.code === ARENA_ERR.NAME_REQUIRED) session.needsUsername = true
    errorMsg.value = t(`arena.errors.${errorKey(e)}`)
    phase.value = 'error'
  }
}

async function answer(choice) {
  if (phase.value !== 'playing' || pending.value || feedback.value || !question.value) return
  pending.value = true
  const clientElapsedMs = Math.round(performance.now() - shownAt)
  const q = question.value
  try {
    const r = await session.call((tk) =>
      answerQuiz(tk, runId.value, { questionId: q.id, choice, clientElapsedMs }))
    score.value = r.score
    streak.value = r.streak
    endLocal = Date.now() + Math.max(0, r.time_left_ms ?? 0)
    timeLeft.value = Math.max(0, endLocal - Date.now())
    feedback.value = { choice, correctIndex: r.correct_index, ok: r.correct }
    if (r.correct) {
      pop(`+${r.gained}`, 'gain')
      live.value = t('arena.quiz.srCorrect')
    } else {
      pop(t('arena.quiz.penalty'), 'penalty')
      shake.value = true
      setTimeout(() => { shake.value = false }, 420)
      live.value = t('arena.quiz.srWrong', { answer: q.options[r.correct_index] ?? '' })
    }
    setTimeout(() => {
      feedback.value = null
      pending.value = false
      if (r.finished || !r.next_question) {
        finish()
      } else {
        question.value = r.next_question
        shownAt = performance.now()
      }
    }, FEEDBACK_MS)
  } catch (e) {
    pending.value = false
    if (e?.code === ARENA_ERR.RUN_NOT_OPEN || e?.code === ARENA_ERR.ANSWER_REJECTED) {
      finish()
      return
    }
    errorMsg.value = t(`arena.errors.${errorKey(e)}`)
  }
}

async function finish() {
  if (finishing || !runId.value) return
  finishing = true
  cancelAnimationFrame(raf)
  phase.value = 'finishing'
  timeLeft.value = 0
  try {
    result.value = await session.call((tk) => finishQuiz(tk, runId.value))
    phase.value = 'results'
    emit('finished', result.value)
  } catch (e) {
    errorMsg.value = t(`arena.errors.${errorKey(e)}`)
    phase.value = 'error'
  }
}

function onKey(e) {
  if (phase.value !== 'playing') return
  const n = Number(e.key)
  if (n >= 1 && n <= 4) answer(n - 1)
}
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  window.removeEventListener('keydown', onKey)
})

function optionState(i) {
  const f = feedback.value
  if (!f) return ''
  if (i === f.correctIndex) return 'is-correct'
  if (i === f.choice && !f.ok) return 'is-wrong'
  return 'is-dim'
}
</script>

<template>
  <div ref="quizRoot" class="quiz arena-floodlit" :class="{ 'is-shake': shake }">
    <p class="arena-sr" aria-live="assertive">{{ live }}</p>

    <!-- Ready / error -->
    <div v-if="phase === 'ready' || phase === 'error' || phase === 'starting'" class="quiz__ready">
      <p v-if="errorMsg" class="quiz__err" role="alert">{{ errorMsg }}</p>
      <button type="button" class="arena-btn quiz__start" :disabled="phase === 'starting'" @click="start">
        {{ phase === 'starting' ? t('arena.quiz.starting') : (phase === 'error' ? t('arena.board.retry') : t('arena.quiz.start')) }}
      </button>
    </div>

    <!-- Playing -->
    <template v-else-if="phase === 'playing' || phase === 'finishing'">
      <div class="quiz__hud">
        <div class="quiz__score">
          <span class="quiz__hud-label">{{ t('arena.quiz.score') }}</span>
          <span class="quiz__score-val arena-tnum">{{ num(score) }}</span>
        </div>
        <span v-if="streak >= 2" class="quiz__streak">
          {{ t('arena.quiz.streak', { n: streak }) }}<template v-if="multiplier > 1"> · ×{{ multiplier }}</template>
        </span>
        <div class="quiz__time" :class="{ 'is-low': lowTime }">
          <span class="quiz__hud-label">{{ t('arena.quiz.timeLeft') }}</span>
          <span class="quiz__time-val arena-tnum">{{ t('arena.quiz.seconds', { s: seconds }) }}</span>
        </div>
        <div class="quiz__pops" aria-hidden="true">
          <span v-for="p in pops" :key="p.id" class="quiz__pop" :class="`quiz__pop--${p.kind}`">{{ p.text }}</span>
        </div>
      </div>
      <div
        class="quiz__clock"
        :class="{ 'is-low': lowTime }"
        role="progressbar"
        :aria-label="t('arena.quiz.timeLeft')"
        aria-valuemin="0"
        :aria-valuemax="Math.round(durationMs / 1000)"
        :aria-valuenow="seconds"
      >
        <span class="quiz__clock-fill" :style="{ width: `${clockPct}%` }"></span>
      </div>

      <div v-if="phase === 'finishing'" class="quiz__finishing" aria-busy="true">{{ t('arena.quiz.finishing') }}</div>

      <div v-else-if="question" class="quiz__q" :key="question.id">
        <p class="quiz__qn">{{ t('arena.quiz.question', { n: question.index + 1 }) }}</p>
        <h3 class="quiz__qt">{{ question.text }}</h3>
        <div class="quiz__opts" role="group" :aria-label="question.text">
          <button
            v-for="(opt, i) in question.options"
            :key="i"
            type="button"
            class="quiz__opt"
            :class="optionState(i)"
            :disabled="pending || Boolean(feedback)"
            @click="answer(i)"
          >
            <span class="quiz__opt-key" aria-hidden="true">{{ i + 1 }}</span>
            <span class="quiz__opt-text">{{ opt }}</span>
          </button>
        </div>
      </div>
    </template>

    <!-- Results -->
    <div v-else-if="phase === 'results' && result" class="quiz__results">
      <h3 class="quiz__res-title">{{ t('arena.quiz.resultsTitle') }}</h3>
      <p v-if="result.personal_best" class="quiz__pb">{{ t('arena.quiz.personalBest') }}</p>
      <p class="quiz__res-score arena-tnum">{{ num(result.score) }}</p>
      <p class="quiz__res-line">{{ t('arena.quiz.answered', { correct: result.correct, answered: result.answered }) }}</p>
      <dl class="quiz__res-grid">
        <div>
          <dt>{{ t('arena.quiz.points') }}</dt>
          <dd class="arena-tnum">+{{ result.points_awarded }}</dd>
        </div>
        <div v-for="p in ['day', 'week', 'all']" :key="p">
          <dt>{{ t('arena.quiz.ranks') }} · {{ t(`arena.periods.${p}`) }}</dt>
          <dd class="arena-tnum">{{ result.rank?.[p] ? `#${result.rank[p]}` : '–' }}</dd>
        </div>
      </dl>
      <button type="button" class="arena-btn" @click="start">{{ t('arena.cta.playAgain') }}</button>
    </div>
  </div>
</template>

<style scoped>
.quiz { scroll-margin-top: calc(var(--header-height, 64px) + 8px); }
.quiz {
  position: relative;
  border-radius: calc(var(--radius-card) + 4px);
  padding: 22px;
  min-height: 360px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  font-size: 17px;
}
.quiz.is-shake { animation: qshake 0.4s cubic-bezier(0.36, 0.07, 0.19, 0.97); }
@keyframes qshake {
  10%, 90% { transform: translateX(-2px); }
  20%, 80% { transform: translateX(4px); }
  30%, 50%, 70% { transform: translateX(-7px); }
  40%, 60% { transform: translateX(7px); }
}

.quiz__ready { display: grid; place-items: center; gap: 14px; flex: 1; }
.quiz__start { min-height: 64px; min-width: 200px; font-size: 22px; }
.quiz__err { margin: 0; color: var(--arena-light); font-weight: 700; text-align: center; }

.quiz__hud { position: relative; display: flex; align-items: flex-end; justify-content: space-between; gap: 12px; }
.quiz__hud-label { display: block; font-size: 13px; font-weight: 600; color: var(--arena-on-night-dim); }
.quiz__score-val, .quiz__time-val { font-family: var(--font-heading); font-size: 34px; font-weight: 800; line-height: 1; }
.quiz__time { text-align: right; }
.quiz__time.is-low .quiz__time-val { color: var(--arena-light); }
.quiz__streak {
  align-self: center;
  padding: 6px 12px;
  border-radius: 999px;
  background: var(--arena-light);
  color: var(--arena-on-light);
  font-weight: 800;
  font-size: 15px;
  white-space: nowrap;
}
.quiz__pops { position: absolute; left: 0; top: -6px; pointer-events: none; }
.quiz__pop {
  position: absolute;
  left: 0;
  font-family: var(--font-heading);
  font-weight: 800;
  font-size: 28px;
  white-space: nowrap;
  animation: qpop 0.9s var(--arena-ease) forwards;
}
.quiz__pop--gain { color: var(--arena-light); }
.quiz__pop--penalty { color: var(--arena-bad); left: auto; right: 0; }
@keyframes qpop {
  0% { opacity: 0; transform: translateY(8px) scale(0.8); }
  20% { opacity: 1; transform: translateY(-6px) scale(1.1); }
  100% { opacity: 0; transform: translateY(-34px) scale(1); }
}

.quiz__clock { height: 10px; border-radius: 5px; background: var(--arena-night-line); overflow: hidden; }
.quiz__clock-fill { display: block; height: 100%; background: var(--arena-light); border-radius: 5px; transition: width 0.1s linear; }
.quiz__clock.is-low .quiz__clock-fill { background: var(--arena-bad); }

.quiz__q { display: grid; gap: 12px; }
.quiz__qn { margin: 0; font-size: 14px; font-weight: 700; color: var(--arena-on-night-dim); }
.quiz__qt { margin: 0; font-family: var(--font-heading); font-size: clamp(22px, 3.4vw, 30px); font-weight: 700; line-height: 1.2; }
.quiz__opts { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.quiz__opt {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 72px;
  padding: 10px 16px;
  border: 0;
  border-radius: 12px;
  background: var(--arena-night-2);
  box-shadow: inset 0 0 0 1.5px var(--arena-night-line);
  color: var(--arena-on-night);
  font-family: var(--font-body);
  font-size: 18px;
  font-weight: 700;
  text-align: left;
  cursor: pointer;
  transition: transform 0.12s ease, background 0.15s ease, box-shadow 0.15s ease;
}
.quiz__opt:hover:not(:disabled) { box-shadow: inset 0 0 0 2px var(--arena-light); }
.quiz__opt:active:not(:disabled) { transform: scale(0.98); }
.quiz__opt:disabled { cursor: default; }
.quiz__opt-key {
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  width: 30px;
  height: 30px;
  border-radius: 6px;
  font-size: 14px;
  background: var(--arena-night-line);
}
.quiz__opt.is-correct { background: var(--arena-good); color: var(--arena-on-light); }
.quiz__opt.is-wrong { background: var(--arena-bad); color: #ffffff; }
.quiz__opt.is-dim { opacity: 0.45; }
.quiz__finishing { flex: 1; display: grid; place-items: center; color: var(--arena-on-night-dim); }

.quiz__results { display: grid; justify-items: center; gap: 8px; text-align: center; padding: 8px 0; }
.quiz__res-title { margin: 0; font-family: var(--font-heading); font-size: 26px; font-weight: 800; }
.quiz__pb {
  margin: 0;
  padding: 4px 12px;
  border-radius: 999px;
  background: var(--arena-light);
  color: var(--arena-on-light);
  font-weight: 800;
  font-size: 15px;
}
.quiz__res-score { margin: 0; font-family: var(--font-heading); font-size: clamp(64px, 12vw, 96px); font-weight: 800; line-height: 1; color: var(--arena-light); }
.quiz__res-line { margin: 0; color: var(--arena-on-night-dim); }
.quiz__res-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; width: 100%; margin: 10px 0 14px; }
.quiz__res-grid div { padding: 10px 6px; border-radius: 10px; background: var(--arena-night-2); }
.quiz__res-grid dt { font-size: 12px; color: var(--arena-on-night-dim); }
.quiz__res-grid dd { margin: 4px 0 0; font-family: var(--font-heading); font-size: 24px; font-weight: 800; }

@media (max-width: 599px) {
  .quiz { padding: 16px; }
  .quiz__opts { grid-template-columns: 1fr; }
  .quiz__opt { min-height: 64px; }
  .quiz__res-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
</style>
