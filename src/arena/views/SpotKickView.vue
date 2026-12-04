<script setup>
import '../styles/arena-tokens.css'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import ArenaPageHero from '../components/ArenaPageHero.vue'
import PlayGate from '../components/PlayGate.vue'
import BoardPanel from '../components/BoardPanel.vue'
import SpotKickPlay from '../games/spotkick/SpotKickPlay.vue'

const { t } = useI18n()
const panel = ref(null)
</script>

<template>
  <main class="arena-root arena-game-page">
    <ArenaPageHero :title="t('arena.games.spotkick.name')" :lead="t('arena.games.spotkick.short')">
      <template #back><RouterLink to="/arena">← {{ t('arena.cta.back') }}</RouterLink></template>
    </ArenaPageHero>

    <div class="agp__grid">
      <section class="agp__play" :aria-label="t('arena.games.spotkick.name')">
        <ul class="agp__rules">
          <li>{{ t('arena.spotkick.rule1') }}</li>
          <li>{{ t('arena.spotkick.rule2') }}</li>
          <li>{{ t('arena.spotkick.rule3') }}</li>
          <li>{{ t('arena.spotkick.rule4') }}</li>
        </ul>
        <PlayGate>
          <SpotKickPlay @ended="panel?.reload()" />
        </PlayGate>
      </section>
      <aside class="agp__board">
        <BoardPanel ref="panel" game="spotkick" :show-title="false" />
      </aside>
    </div>

    <footer class="agp__foot">
      <p>{{ t('arena.noPrizes') }}</p>
    </footer>
  </main>
</template>

<style src="./gamePage.css" scoped></style>
