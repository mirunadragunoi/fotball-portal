<script setup>
import '../styles/arena-tokens.css'
import { useI18n } from 'vue-i18n'
import { useArenaSessionStore } from '../stores/arenaSession'
import { ARENA_GAMES } from '../config'
import ArenaPageHero from '../components/ArenaPageHero.vue'
import ArenaGameCard from '../components/ArenaGameCard.vue'
import BoardPanel from '../components/BoardPanel.vue'
import ArenaCredits from '../components/ArenaCredits.vue'
import SignInCta from '../components/SignInCta.vue'

const { t } = useI18n()
const session = useArenaSessionStore()
</script>

<template>
  <main class="arena-root arena-page">
    <ArenaPageHero :title="t('arena.name')" :lead="t('arena.tagline')">
      <RouterLink v-if="session.isLoggedIn" to="/arena/profile" class="arena-btn arena-btn--ghost">
        {{ t('arena.hub.profile') }}
      </RouterLink>
      <SignInCta v-else />
    </ArenaPageHero>

    <section class="arena-page__section" aria-labelledby="arena-pick">
      <h2 id="arena-pick" class="arena-page__h2">{{ t('arena.hub.pickGame') }}</h2>
      <div class="arena-page__cards">
        <ArenaGameCard v-for="g in ARENA_GAMES" :key="g.slug" :game="g" :show-board="false" />
      </div>
    </section>

    <section class="arena-page__section" aria-labelledby="arena-boards">
      <h2 id="arena-boards" class="arena-page__h2">{{ t('arena.hub.leaderboards') }}</h2>
      <div class="arena-page__boards">
        <BoardPanel v-for="g in ARENA_GAMES" :key="g.slug" :game="g.slug" />
      </div>
    </section>

    <footer class="arena-page__foot">
      <p>{{ t('arena.noPrizes') }}</p>
      <ArenaCredits />
    </footer>
  </main>
</template>

<style scoped>
.arena-page__section { padding: 36px var(--content-padding) 0; }
.arena-page__section > * { max-width: var(--max-content-width); margin-inline: auto; }
.arena-page__h2 { margin-bottom: 16px !important; font-family: var(--font-heading); font-size: 28px; font-weight: 800; color: var(--color-text); }
.arena-page__cards, .arena-page__boards { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px; }
.arena-page__boards { gap: 32px; }
.arena-page__foot { padding: 40px var(--content-padding) 64px; }
.arena-page__foot > * { max-width: var(--max-content-width); margin-inline: auto; }
.arena-page__foot p { margin-bottom: 6px; font-size: 14px; color: var(--color-text-secondary); }
@media (max-width: 899px) {
  .arena-page__cards, .arena-page__boards { grid-template-columns: minmax(0, 1fr); }
}
@media (max-width: 767px) {
  .arena-page__section { padding: 28px 16px 0; }
  .arena-page__foot { padding: 32px 16px 48px; }
}
</style>
