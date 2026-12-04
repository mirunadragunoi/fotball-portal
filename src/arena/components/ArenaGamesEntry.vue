<script setup>
/** Prominent Arena entry at the top of /games (flag on only). */
import '../styles/arena-tokens.css'
import { useI18n } from 'vue-i18n'
import GameGlyph from './GameGlyph.vue'

const { t } = useI18n()
</script>

<template>
  <section class="arena-entry arena-root" aria-labelledby="arena-entry-title">
    <RouterLink to="/arena" class="arena-entry__link arena-floodlit">
      <span class="arena-entry__glyphs" aria-hidden="true">
        <GameGlyph game="spotkick" :size="44" />
        <GameGlyph game="quiz" :size="44" />
      </span>
      <span class="arena-entry__text">
        <span id="arena-entry-title" class="arena-entry__title">{{ t('arena.name') }}</span>
        <span class="arena-entry__body">{{ t('arena.tagline') }}</span>
      </span>
      <span class="arena-btn arena-entry__cta">{{ t('arena.cta.enter') }}</span>
    </RouterLink>
  </section>
</template>

<style scoped>
.arena-entry { padding: 24px var(--content-padding) 0; }
.arena-entry__link {
  max-width: var(--max-content-width);
  margin-inline: auto;
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 20px;
  padding: 20px 24px;
  border-radius: var(--radius-card);
  text-decoration: none;
}
.arena-entry__glyphs { display: flex; gap: 8px; color: var(--arena-on-night); }
.arena-entry__text { display: grid; gap: 4px; }
.arena-entry__title { font-family: var(--font-heading); font-size: 28px; font-weight: 800; line-height: 1; color: var(--arena-on-night); }
.arena-entry__body { font-size: 16px; color: var(--arena-on-night-dim); }
@media (max-width: 767px) {
  .arena-entry { padding: 16px 16px 0; }
  .arena-entry__link { grid-template-columns: 1fr; gap: 12px; }
  .arena-entry__cta { justify-self: start; }
}
</style>
