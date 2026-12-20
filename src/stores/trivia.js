import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { getCurrentLocale } from '@/i18n/index.js'
import * as footballApi from '@/services/footballApi'
import { useAuthStore } from '@/stores/auth'

// Quiz from our own backend bank (GET /football/trivia/quiz). A quiz keeps the
// language it was served in until it ends: switching the site language
// mid-quiz only affects the NEXT quiz (the backend already recorded this one).
export const useTriviaStore = defineStore('trivia', () => {
  const status = ref('idle') // idle | loading | playing | finished
  const questions = ref([])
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

  function clearRound() {
    questions.value = []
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
    try {
      const quiz = await footballApi.fetchTriviaQuiz({
        accessCode: creds.accessCode,
        portalName: creds.portalName,
        language,
      })
      const list = quiz.questions.filter(q => Array.isArray(q?.answers) && q.answers.length)
      if (!list.length) {
        error.value = 'empty'
        status.value = 'idle'
        return { ok: false }
      }
      questions.value = list
      quizLanguage.value = quiz.language
      requestedLanguage.value = quiz.requestedLanguage || language
      status.value = 'playing'
      return { ok: true }
    } catch (err) {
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
    selectAnswer,
    nextQuestion,
  }
})
