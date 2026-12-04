<script setup>
import { useI18n } from 'vue-i18n'
import GameGlyph from './GameGlyph.vue'
import ArenaLeaderboard from './ArenaLeaderboard.vue'

const props = defineProps({
  game: { type: Object, required: true }, // { slug, kind, route }
  board: { type: Object, default: null },
  loading: { type: Boolean, default: false },
  error: { type: [Object, Error], default: null },
  showBoard: { type: Boolean, default: true },
})
defineEmits(['retry'])
const { t } = useI18n()
</script>

<template>
  <article class="gcard" :aria-labelledby="`gcard-${game.slug}`">
    <header class="gcard__head">
      <GameGlyph :game="game.slug" :size="52" class="gcard__glyph" />
      <div class="gcard__titles">
        <span class="gcard__kind">{{ t(`arena.games.${game.slug}.kind`) }}</span>
        <h3 :id="`gcard-${game.slug}`" class="gcard__name">{{ t(`arena.games.${game.slug}.name`) }}</h3>
      </div>
    </header>
    <p class="gcard__short">{{ t(`arena.games.${game.slug}.short`) }}</p>

    <div v-if="showBoard" class="gcard__board" :aria-label="t('arena.board.region', { game: t(`arena.games.${game.slug}.name`) })" role="region">
      <p class="gcard__board-title">{{ t('arena.board.weekTop') }}</p>
      <ArenaLeaderboard
        :game="game.slug"
        :board="board"
        :loading="loading"
        :error="error"
        compact
        :sign-in-redirect="game.route"
        @retry="$emit('retry')"
      />
    </div>

    <RouterLink :to="game.route" class="arena-btn gcard__cta" :aria-label="t('arena.cta.open', { game: t(`arena.games.${game.slug}.name`) })">
      {{ t('arena.cta.play') }}
    </RouterLink>
  </article>
</template>

<style scoped>
.gcard {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 20px;
  border-radius: var(--radius-card);
  background: var(--color-surface);
  color: var(--color-text);
  box-shadow: var(--shadow-card);
  border: 1px solid var(--color-line);
  overflow: hidden;
}
.gcard::before {
  /* the broadcast slant: a night tab behind the glyph */
  content: '';
  position: absolute;
  inset: 0 auto auto 0;
  width: 92px;
  height: 92px;
  background: var(--arena-night);
  clip-path: polygon(0 0, 100% 0, calc(100% - var(--arena-cut)) 100%, 0 100%);
}
.gcard__head { position: relative; display: flex; align-items: center; gap: 22px; min-height: 72px; }
.gcard__glyph { color: var(--arena-on-night); flex: 0 0 auto; margin: -2px 0 0 0; }
.gcard__titles { display: grid; gap: 2px; padding-left: 4px; }
.gcard__kind { font-size: 13px; font-weight: 700; color: var(--color-text-secondary); }
.gcard__name { margin: 0; font-family: var(--font-heading); font-size: 24px; font-weight: 800; line-height: 1.05; }
.gcard__short { margin: 0; font-size: 16px; line-height: 1.5; color: var(--color-text-secondary); max-width: 46ch; }
.gcard__board-title { margin: 0 0 6px; font-size: 14px; font-weight: 700; }
.gcard__cta { align-self: flex-start; margin-top: auto; }
</style>
