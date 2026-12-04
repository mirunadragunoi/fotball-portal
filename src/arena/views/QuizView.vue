<script setup>
import '../styles/arena-tokens.css'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import ArenaPageHero from '../components/ArenaPageHero.vue'
import PlayGate from '../components/PlayGate.vue'
import BoardPanel from '../components/BoardPanel.vue'
import ArenaCredits from '../components/ArenaCredits.vue'
import QuizPlay from '../games/quiz/QuizPlay.vue'

const { t } = useI18n()
const panel = ref(null)
</script>

<template>
  <main class="arena-root arena-game-page">
    <ArenaPageHero :title="t('arena.games.quiz.name')" :lead="t('arena.games.quiz.short')">
      <template #back><RouterLink to="/arena">← {{ t('arena.cta.back') }}</RouterLink></template>
    </ArenaPageHero>

    <div class="agp__grid">
      <section class="agp__play" :aria-label="t('arena.games.quiz.name')">
        <ul class="agp__rules">
          <li>{{ t('arena.quiz.rule1') }}</li>
          <li>{{ t('arena.quiz.rule2') }}</li>
          <li>{{ t('arena.quiz.rule3') }}</li>
          <li>{{ t('arena.quiz.rule4') }}</li>
        </ul>
        <PlayGate>
          <QuizPlay @finished="panel?.reload()" />
        </PlayGate>
      </section>
      <aside class="agp__board">
        <BoardPanel ref="panel" game="quiz" :show-title="false" />
      </aside>
    </div>

    <footer class="agp__foot">
      <p>{{ t('arena.noPrizes') }}</p>
      <ArenaCredits />
    </footer>
  </main>
</template>

<style src="./gamePage.css" scoped></style>
