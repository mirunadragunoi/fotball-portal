<script setup>
import { ref, computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { QUIZ_ATTRIBUTION, QUIZ_ATTRIBUTION_URL, QUIZ_LICENSE_URL } from '../config'
import { getGamesCached } from '../services/arenaApi'

const { t } = useI18n()
// The server's `attribution` (GET /games) wins; the constant is the fallback.
const text = ref(QUIZ_ATTRIBUTION)
onMounted(async () => {
  try {
    const quiz = (await getGamesCached()).find((g) => g.slug === 'quiz')
    if (quiz?.attribution) text.value = quiz.attribution
  } catch {
    // Anonymous or offline: keep the constant. The credits must still render.
  }
})
// The attribution already names the licence; strip every trailing form of it ("…, CC BY-SA 4.0",
// "… (CC BY-SA 4.0)", repeated) so the licence appears exactly once, as the link below.
// Same output for logged-in and anonymous visitors, whatever variant the server sends.
const LICENCE_TAIL = /[\s,;.]*\(?\s*CC BY-SA 4\.0\s*\)?[\s.]*$/i
const source = computed(() => {
  let v = String(text.value || '')
  while (LICENCE_TAIL.test(v)) v = v.replace(LICENCE_TAIL, '')
  return v.trim() || QUIZ_ATTRIBUTION.replace(LICENCE_TAIL, '')
})
</script>

<template>
  <p class="credits">
    {{ t('arena.quiz.credits') }}
    <a :href="QUIZ_ATTRIBUTION_URL" target="_blank" rel="noopener noreferrer">{{ source }}</a>,
    <a :href="QUIZ_LICENSE_URL" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a>.
  </p>
</template>

<style scoped>
.credits { margin: 0; font-size: 13px; line-height: 1.5; color: var(--color-text-secondary); }
.credits a { color: inherit; text-decoration: underline; text-underline-offset: 2px; }
</style>
