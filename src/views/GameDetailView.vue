<script setup>
import { computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useGamesStore } from '@/stores/games'
import { useBrandStore } from '@/stores/brand'
import PlatformBadge from '@/components/shared/PlatformBadge.vue'
import AppIcon from '@/components/shared/AppIcon.vue'
import GameCard from '@/components/games/GameCard.vue'
import SectionHeader from '@/components/shared/SectionHeader.vue'
import { logEvent } from '@/services/footballApi'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const store = useGamesStore()
const brandStore = useBrandStore()

const game = computed(() => store.getById(route.params.id))

// 602 launch — user started the product (play in browser, or APK download).
function logLaunch() {
  logEvent({ event_type: 602, product: game.value?.id })
}
const isF2 = computed(() => brandStore.activeBrand === 'football2')
const isAndroid = computed(() => game.value?.platform?.includes('android'))

const related = computed(() =>
  store.all.filter(g => g.id !== game.value?.id && g.category === game.value?.category).slice(0, 4)
)

onMounted(async () => {
  await store.ensureGame(route.params.id)
  if (!store.getById(route.params.id)) router.replace('/games')
})
</script>

<template>
  <main v-if="game">
    <!-- Hero section -->
    <section class="gd-hero" aria-labelledby="game-title">
      <div class="gd-hero__inner">
        <!-- Breadcrumb -->
        <nav class="gd-breadcrumb" :aria-label="t('a11y.breadcrumb')">
          <RouterLink to="/games">{{ t('nav.games') }}</RouterLink>
          <span aria-hidden="true">/</span>
          <span>{{ game.category }}</span>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{{ game.title }}</span>
        </nav>

        <div class="gd-hero__layout">
          <!-- Screenshot area -->
          <div class="gd-hero__screenshot" :class="{ 'gd-hero__screenshot--f2': isF2 }">
            <img
              :src="game.thumbnail"
              alt=""
              aria-hidden="true"
              class="gd-hero__screenshot-backdrop"
            />
            <img
              :src="game.thumbnail"
              :alt="t('a11y.gameScreenshot', { title: game.title })"
              class="gd-hero__screenshot-img"
            />
            <div class="gd-hero__screenshot-overlay" aria-hidden="true"></div>

            <!-- Play / Download button — APK files (Android) trigger a browser
                 download instead of opening the iframe player. -->
            <a
              v-if="isAndroid"
              :href="game.playUrl"
              :download="`${game.title}.apk`"
              target="_blank"
              rel="noopener noreferrer"
              class="gd-hero__play-btn"
              :aria-label="t('games.downloadLabel', { title: game.title })"
              @click="logLaunch"
            >
              <AppIcon name="android" :size="28" :stroke="isF2 ? 'var(--color-text)' : '#1a1500'" />
            </a>
            <RouterLink
              v-else
              :to="`/games/${game.id}/play`"
              class="gd-hero__play-btn"
              :aria-label="t('games.playLabel', { title: game.title })"
              @click="logLaunch"
            >
              <AppIcon name="play" :size="28" :stroke="isF2 ? 'var(--color-text)' : '#1a1500'" />
            </RouterLink>

          </div>

          <!-- Info sidebar -->
          <div class="gd-hero__info">
            <div class="gd-hero__eyebrow">
              <span class="gd-hero__eyebrow-bar" aria-hidden="true" v-if="!isF2"></span>
              {{ game.category }}
            </div>

            <h1 id="game-title" class="gd-hero__title">{{ game.title }}</h1>

            <div v-if="game.rating > 0" class="gd-hero__stats" :aria-label="t('a11y.gameStats')">
              <div class="gd-hero__stat">
                <div class="gd-hero__stat-label">{{ t('games.rating') }}</div>
                <div class="gd-hero__stat-value">
                  <AppIcon name="star" :size="14" stroke="var(--color-accent)" />
                  {{ game.rating }}
                </div>
              </div>
            </div>

            <div class="gd-hero__platforms" :aria-label="t('games.platform')">
              <PlatformBadge v-for="p in game.platform" :key="p" :kind="p" />
            </div>

            <p class="gd-hero__description">{{ game.description }}</p>

            <div class="gd-hero__actions">
              <a
                v-if="isAndroid"
                :href="game.playUrl"
                :download="`${game.title}.apk`"
                target="_blank"
                rel="noopener noreferrer"
                class="gd-hero__cta-play"
                @click="logLaunch"
              >
                <AppIcon name="android" :size="18" :stroke="isF2 ? 'var(--color-text)' : '#1a1500'" />
                {{ t('games.download') }}
              </a>
              <RouterLink
                v-else
                :to="`/games/${game.id}/play`"
                class="gd-hero__cta-play"
                @click="logLaunch"
              >
                <AppIcon name="play" :size="18" :stroke="isF2 ? 'var(--color-text)' : '#1a1500'" />
                {{ t('games.playInBrowser') }}
              </RouterLink>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- About + sidebar -->
    <section class="gd-about" :aria-label="t('a11y.gameInfo')">
      <div class="gd-about__inner">
        <div class="gd-about__main">
          <h2 class="gd-about__heading">{{ t('games.about') }}</h2>
          <p class="gd-about__body">{{ game.description }}</p>

          <template v-if="game.instructions">
            <h3 class="gd-about__sub-heading">{{ t('games.howToPlay') }}</h3>
            <p class="gd-about__body">{{ game.instructions }}</p>
          </template>
        </div>
      </div>
    </section>

    <!-- Related games -->
    <section v-if="related.length" class="gd-related" aria-labelledby="related-games-heading">
      <div class="gd-related__inner">
        <SectionHeader
          :eyebrow="t('games.moreToPlay')"
          :title="t('games.relatedGames')"
          :link="t('games.seeAll')"
          link-to="/games"
          id="related-games-heading"
        />
        <div class="gd-related__grid">
          <GameCard v-for="g in related" :key="g.id" :game="g" />
        </div>
      </div>
    </section>
  </main>
</template>

<style scoped>
/* Hero section */
.gd-hero {
  padding: 56px var(--content-padding) 40px;
  border-bottom: 1px solid var(--color-line);
}

.gd-hero__inner {
  max-width: var(--max-content-width);
  margin-inline: auto;
}

.gd-breadcrumb {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--color-text-secondary);
  margin-bottom: 28px;
  flex-wrap: wrap;
}

.gd-breadcrumb a {
  text-decoration: none;
  color: var(--color-text-secondary);
  transition: color 0.15s;
}

.gd-breadcrumb a:hover {
  color: var(--color-text);
}

.gd-hero__layout {
  display: grid;
  grid-template-columns: 1.4fr 1fr;
  gap: 48px;
  align-items: start;
}

.gd-hero__screenshot {
  border-radius: 16px;
  overflow: hidden;
  border: 1px solid var(--color-line);
  aspect-ratio: 16 / 10;
  position: relative;
  box-shadow: 0 24px 64px rgba(0,0,0,0.5);
}

.gd-hero__screenshot--f2 {
  box-shadow: var(--shadow-card);
}

.gd-hero__screenshot-img {
  position: relative;
  display: block;
  width: 100%;
  height: 100%;
  /* Whole poster visible whatever its shape (posters are square 480x480). */
  object-fit: contain;
}

.gd-hero__screenshot-backdrop {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  filter: blur(24px) saturate(1.2);
  transform: scale(1.15);
  opacity: 0.6;
}

.gd-hero__screenshot-overlay {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, transparent 60%, rgba(0,0,0,0.6) 100%);
}

.gd-hero__play-btn {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
}

.gd-hero__play-btn > * {
  width: 88px;
  height: 88px;
  border-radius: 50%;
  background: var(--color-accent);
  border: none;
  cursor: pointer;
  display: grid;
  place-items: center;
  box-shadow: 0 0 0 8px color-mix(in srgb, var(--color-accent) 15%, transparent),
              0 18px 48px color-mix(in srgb, var(--color-accent) 40%, transparent);
  transition: transform 0.2s ease, box-shadow 0.2s ease;
  text-decoration: none;
}

.gd-hero__screenshot--f2 .gd-hero__play-btn > * {
  background: var(--color-surface);
  box-shadow: 0 12px 32px rgba(0,0,0,0.2);
}

.gd-hero__play-btn:hover > * {
  transform: scale(1.06);
}

.gd-hero__screenshot-bottom {
  position: absolute;
  inset-inline-start: 16px;
  bottom: 16px;
  inset-inline-end: 16px;
}

.gd-hero__trending {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 8px 12px;
  border-radius: 8px;
  background: rgba(13, 17, 23, 0.7);
  backdrop-filter: blur(8px);
  font-family: var(--font-body);
  font-size: 12px;
  font-weight: 600;
  color: var(--color-text);
}

/* Info */
.gd-hero__eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  font-family: var(--font-body);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--color-accent);
}

:root[data-brand="football2"] .gd-hero__eyebrow {
  padding: 6px 12px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--color-primary) 18%, transparent);
  color: var(--color-primary);
  gap: 8px;
}

.gd-hero__eyebrow-bar {
  display: inline-block;
  width: 24px;
  height: 1.5px;
  background: var(--color-accent);
}

.gd-hero__title {
  margin: 16px 0 0;
  font-family: var(--font-heading);
  font-size: clamp(36px, 5vw, 64px);
  font-weight: 800;
  line-height: 0.92;
  letter-spacing: -0.01em;
  text-transform: uppercase;
  color: var(--color-text);
}

:root[data-brand="football2"] .gd-hero__title {
  text-transform: none;
  letter-spacing: -0.02em;
  line-height: 1;
}

.gd-hero__stats {
  margin-top: 18px;
  display: flex;
  flex-wrap: wrap;
  gap: 18px;
  padding: 16px 0;
  border-top: 1px solid var(--color-line);
  border-bottom: 1px solid var(--color-line);
}

.gd-hero__stat-label {
  font-size: 11px;
  color: var(--color-text-secondary);
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.gd-hero__stat-value {
  margin-top: 4px;
  font-family: var(--font-body);
  font-size: 18px;
  font-weight: 700;
  color: var(--color-text);
  display: flex;
  align-items: center;
  gap: 6px;
}

.gd-hero__platforms {
  margin-top: 20px;
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.gd-hero__description {
  margin-top: 24px;
  color: color-mix(in srgb, var(--color-text) 80%, transparent);
  font-size: 16px;
  line-height: 1.6;
}

.gd-hero__actions {
  margin-top: 28px;
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.gd-hero__cta-play {
  height: 56px;
  flex: 1;
  min-width: 140px;
  padding: 0 26px;
  border-radius: var(--radius-button);
  border: none;
  background: var(--color-accent);
  color: #1a1500;
  font-family: var(--font-body);
  font-size: 14px;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  box-shadow: 0 8px 28px color-mix(in srgb, var(--color-accent) 27%, transparent);
  transition: var(--transition-default);
  min-height: 44px;
}

:root[data-brand="football2"] .gd-hero__cta-play {
  background: var(--color-text);
  color: var(--color-surface);
  border-radius: 28px;
  text-transform: none;
  box-shadow: none;
}

.gd-hero__cta-play:hover {
  filter: brightness(1.08);
  transform: translateY(-1px);
}

.gd-hero__action-icon {
  width: 56px;
  height: 56px;
  border-radius: var(--radius-button);
  border: 1px solid var(--color-line-strong);
  background: color-mix(in srgb, var(--color-text) 5%, transparent);
  color: var(--color-text);
  cursor: pointer;
  display: grid;
  place-items: center;
  transition: var(--transition-default);
  min-height: 44px;
}

.gd-hero__action-icon:hover {
  background: color-mix(in srgb, var(--color-text) 10%, transparent);
}

/* About section */
.gd-about {
  padding: 56px var(--content-padding);
}

.gd-about__inner {
  max-width: var(--max-content-width);
  margin-inline: auto;
  display: grid;
  grid-template-columns: 1fr;
  gap: 56px;
  align-items: start;
}

.gd-about__heading {
  font-family: var(--font-heading);
  font-size: 28px;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.01em;
  color: var(--color-text);
  margin: 0;
}

:root[data-brand="football2"] .gd-about__heading {
  text-transform: none;
}

.gd-about__body {
  margin-top: 16px;
  color: color-mix(in srgb, var(--color-text) 80%, transparent);
  font-size: 16px;
  line-height: 1.65;
  max-width: 720px;
}

.gd-about__sub-heading {
  margin-top: 40px;
  font-family: var(--font-heading);
  font-size: 28px;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.01em;
  color: var(--color-text);
}

:root[data-brand="football2"] .gd-about__sub-heading {
  text-transform: none;
}

.gd-about__controls {
  margin-top: 16px;
  list-style: none;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
  color: color-mix(in srgb, var(--color-text) 85%, transparent);
  font-size: 15px;
}

.gd-about__controls li {
  display: grid;
  grid-template-columns: 120px 1fr;
  gap: 18px;
  align-items: center;
}

.gd-about__kbd {
  font-family: ui-monospace, 'SF Mono', Menlo, monospace;
  font-size: 13px;
  font-weight: 600;
  color: var(--color-accent);
  padding: 8px 10px;
  border-radius: 6px;
  background: var(--color-surface);
  border: 1px solid var(--color-line);
}


/* Related */
.gd-related {
  padding: 16px var(--content-padding) 80px;
}

.gd-related__inner {
  max-width: var(--max-content-width);
  margin-inline: auto;
  display: flex;
  flex-direction: column;
  gap: 32px;
}

.gd-related__grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 20px;
}

@media (max-width: 1023px) {
  .gd-hero__layout { grid-template-columns: 1fr; }
  .gd-about__inner { grid-template-columns: 1fr; }
  .gd-related__grid { grid-template-columns: repeat(2, 1fr); }
}

@media (max-width: 767px) {
  .gd-hero { padding: 32px 16px 24px; }
  .gd-about { padding: 32px 16px; }
  .gd-related { padding: 16px 16px 48px; }
  .gd-about__controls li { grid-template-columns: 1fr; gap: 6px; }
  .gd-related__grid { grid-template-columns: repeat(2, 1fr); gap: 12px; }
}
</style>
