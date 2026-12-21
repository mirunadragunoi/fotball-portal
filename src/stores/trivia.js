import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { getCurrentLocale } from '@/i18n/index.js'
import * as footballApi from '@/services/footballApi'
import { useAuthStore } from '@/stores/auth'

// Quiz from our own backend bank (GET /football/trivia/quiz). Switching the
// site language mid-quiz re-asks the SAME quiz in the new language
// (GET /football/trivia/quiz/<quizId>) and swaps only the texts, by id: the
// current question, the answers given, the feedback and the score stay.
// No quizId, or any error → the quiz silently keeps its current language.
// On the result screen nothing is refetched; Play again uses the new language.
export const useTriviaStore = defineStore('trivia', () => {
  const status = ref('idle') // idle | loading | playing | finished
  const questions = ref([])
  const quizId = ref(null)
  const quizLanguage = ref(null)      // language of the texts received
  const requestedLanguage = ref(null) // language we asked for
  const currentIndex = ref(0)
  const score = ref(0)
  const selectedId = ref(null)
  const answered = ref(false)
  // null | 'empty' (4030) | 'bad-request' (400) | 'load' (500 / network)
  const error = ref(null)

  const total = computed(() => questions.value.length)
  const current = computed(() => questions.value[currentIndex.value] || null)
  const isLastQuestion = computed(() => currentIndex.value >= total.value - 1)
  const languageFallback = computed(() =>
    Boolean(quizLanguage.value && requestedLanguage.value && quizLanguage.value !== requestedLanguage.value)
  )
  const correctAnswer = computed(() =>
    current.value?.answers?.find(a => a.id === current.value.correctAnswerId) || null
  )
  const isCorrect = computed(() =>
    answered.value && current.value != null && selectedId.value === current.value.correctAnswerId
  )

  // Bumped by every new quiz and every relocalize, so a late answer for an
  // older quiz or an older language switch is dropped.
  let seq = 0

  function clearRound() {
    seq += 1
    questions.value = []
    quizId.value = null
    quizLanguage.value = null
    requestedLanguage.value = null
    currentIndex.value = 0
    score.value = 0
    selectedId.value = null
    answered.value = false
  }

  function reset() {
    clearRound()
    status.value = 'idle'
    error.value = null
  }

  async function startQuiz() {
    if (status.value === 'loading') return { ok: false }
    const auth = useAuthStore()
    auth.hydrate()
    const creds = auth.getAuthQuery()

    clearRound()
    error.value = null
    if (!creds) {
      status.value = 'idle'
      return { ok: false }
    }

    status.value = 'loading'
    const language = getCurrentLocale()
    const mySeq = seq
    try {
      const quiz = await footballApi.fetchTriviaQuiz({
        accessCode: creds.accessCode,
        portalName: creds.portalName,
        language,
      })
      if (mySeq !== seq) return { ok: false }
      const list = quiz.questions.filter(q => Array.isArray(q?.answers) && q.answers.length)
      if (!list.length) {
        error.value = 'empty'
        status.value = 'idle'
        return { ok: false }
      }
      questions.value = list
      quizId.value = quiz.quizId
      quizLanguage.value = quiz.language
      requestedLanguage.value = quiz.requestedLanguage || language
      status.value = 'playing'
      // The visitor switched language while the quiz was loading.
      const now = getCurrentLocale()
      if (now !== language) relocalize(now)
      return { ok: true }
    } catch (err) {
      if (mySeq !== seq) return { ok: false }
      // 401 is handled globally (logout + redirect to /login) by request().
      if (err?.status === 404 || err?.errorCode === 4030) {
        error.value = 'empty'
      } else if (err?.status === 400) {
        // We sent a bad request (missing/invalid parameter) — our bug, surface it.
        console.error(`Trivia quiz rejected our request (error_code ${err?.errorCode}):`, err?.message)
        error.value = 'bad-request'
      } else if (err?.status !== 401) {
        error.value = 'load'
      }
      status.value = 'idle'
      return { ok: false }
    }
  }

  // Same quiz, new language: replace question and answer texts by id, keep
  // everything else. Applied only when every question and answer id matches
  // (the contract guarantees it); otherwise the quiz stays as it is.
  async function relocalize(language) {
    if (status.value !== 'playing' || quizId.value == null || !language) return { ok: false }
    if (language === requestedLanguage.value) {
      seq += 1 // back to the current language: drop a switch still in flight
      return { ok: true }
    }
    const auth = useAuthStore()
    const creds = auth.getAuthQuery()
    if (!creds) return { ok: false }

    const mySeq = ++seq
    const myQuizId = quizId.value
    try {
      const quiz = await footballApi.fetchTriviaQuizById(myQuizId, {
        accessCode: creds.accessCode,
        portalName: creds.portalName,
        language,
      })
      if (mySeq !== seq || quizId.value !== myQuizId || status.value !== 'playing') return { ok: false }

      const byId = new Map(quiz.questions.map(q => [q.id, q]))
      const merged = []
      for (const q of questions.value) {
        const fresh = byId.get(q.id)
        if (!fresh || typeof fresh.question !== 'string') return { ok: false }
        const texts = new Map((fresh.answers || []).map(a => [a.id, a.text]))
        if (q.answers.some(a => typeof texts.get(a.id) !== 'string')) return { ok: false }
        merged.push({
          ...q,
          question: fresh.question,
          answers: q.answers.map(a => ({ ...a, text: texts.get(a.id) })),
        })
      }
      questions.value = merged
      quizLanguage.value = quiz.language
      requestedLanguage.value = quiz.requestedLanguage || language
      return { ok: true }
    } catch (err) {
      // 404/4031, network, 500: keep the current language, no message.
      // (401 still goes through the global logout handler in request().)
      if (err?.status !== 401) console.warn('Trivia: quiz not available in the new language, kept as is:', err?.message || err)
      return { ok: false }
    }
  }

  function selectAnswer(answerId) {
    if (answered.value || status.value !== 'playing' || !current.value) return
    selectedId.value = answerId
    answered.value = true
    if (answerId === current.value.correctAnswerId) score.value += 1
  }

  function nextQuestion() {
    if (!answered.value) return
    if (isLastQuestion.value) {
      status.value = 'finished'
      return
    }
    currentIndex.value += 1
    selectedId.value = null
    answered.value = false
  }

  return {
    status,
    questions,
    quizId,
    quizLanguage,
    requestedLanguage,
    currentIndex,
    score,
    selectedId,
    answered,
    error,
    total,
    current,
    isLastQuestion,
    languageFallback,
    correctAnswer,
    isCorrect,
    reset,
    startQuiz,
    relocalize,
    selectAnswer,
    nextQuestion,
  }
})
