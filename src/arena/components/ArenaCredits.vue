<script setup>
import { useI18n } from 'vue-i18n'
import { QUIZ_ATTRIBUTION, QUIZ_ATTRIBUTION_URL, QUIZ_LICENSE_URL } from '../config'

const { t } = useI18n()
</script>

<template>
  <p class="credits">
    {{ t('arena.quiz.credits') }}
    <a :href="QUIZ_ATTRIBUTION_URL" target="_blank" rel="noopener noreferrer">{{ QUIZ_ATTRIBUTION }}</a>
    (<a :href="QUIZ_LICENSE_URL" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a>).
  </p>
</template>

<style scoped>
.credits { margin: 0; font-size: 13px; line-height: 1.5; color: var(--color-text-secondary); }
.credits a { color: inherit; text-decoration: underline; text-underline-offset: 2px; }
</style>
