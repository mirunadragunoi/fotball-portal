<script setup>
import { shallowRef, onMounted, computed, watch, defineAsyncComponent } from 'vue'
import { useI18n } from 'vue-i18n'
import { useBrandStore } from '@/stores/brand'
import AppIcon from '@/components/shared/AppIcon.vue'
import FeaturedGames from '@/components/home/FeaturedGames.vue'
import FeaturedVideos from '@/components/home/FeaturedVideos.vue'
import HomeShowcase from '@/components/home/HomeShowcase.vue'
import TopCompetitions from '@/components/home/TopCompetitions.vue'
import SectionHeader from '@/components/shared/SectionHeader.vue'
import AuthLink from '@/components/shared/AuthLink.vue'
import { useLandingImages } from '@/composables/useLandingImages'
import LiveNowWidget from '@/components/home/LiveNowWidget.vue'
import NewsWidget from '@/components/news/NewsWidget.vue'
import ServiceClosedBanner from '@/components/shared/ServiceClosedBanner.vue'
import { useNewsStore } from '@/stores/news'
import { useAuthStore } from '@/stores/auth'
import { useGamesStore } from '@/stores/games'
import { useVideosStore } from '@/stores/videos'

// Arena (Phase 1a) — only when VITE_ARENA_ENABLED === 'true' (tree-shaken otherwise).
const ArenaHomeBlock = import.meta.env.VITE_ARENA_ENABLED === 'true'
  ? defineAsyncComponent(() => import('@/arena/components/ArenaHomeBlock.vue'))
  : null

const { t } = useI18n()
const brandStore = useBrandStore()
const { images: landing } = useLandingImages()
const activeBrand = computed(() => brandStore.activeBrand)

const HeroComponent = shallowRef(null)

async function loadHero(brand) {
  try {
    const mod = await import(`@/brands/${brand}/components/AppHero.vue`)
    HeroComponent.value = mod.default
  } catch {
    try {
      const fallback = await import('@/brands/football1/components/AppHero.vue')
      HeroComponent.value = fallback.default
    } catch {
      HeroComponent.value = null
    }
  }
}

onMounted(() => loadHero(activeBrand.value))
watch(activeBrand, loadHero)

// F2 editorial strip content
const isF2 = computed(() => brandStore.activeBrand === 'football2')

// News block only when the backend confirms there is news (not `empty: true`).
const newsStore = useNewsStore()
newsStore.checkAvailability()

// Tile subtitles show a count only when it is the real, loaded catalogue size
// (logged-in users). Anonymous visitors see no number at all.
const authStore = useAuthStore()
const gamesStore = useGamesStore()
const videosStore = useVideosStore()
const f2Tiles = computed(() => {
  const loggedIn = authStore.isAuthenticated
  const games = loggedIn ? gamesStore.all.length : 0
  const videos = loggedIn ? videosStore.all.length : 0
  return [
    { label: t('home.playGames'),   sub: games  ? t('home.tilesChooseFrom', { count: games })  : '', color: '#00C853', icon: 'play-o', path: '/games' },
    { label: t('home.watchVideos'), sub: videos ? t('home.tilesChooseFrom', { count: videos }) : '', color: '#2979FF', icon: 'play',   path: '/videos' },
  ]
})
</script>

<template>
  <main>
    <!-- Discontinued-service notice (markets listed in config/serviceNotices.js) -->
    <ServiceClosedBanner />

    <!-- Dynamic brand hero -->
    <component :is="HeroComponent" v-if="HeroComponent" />

    <!-- Live Now (live matches, or next upcoming from curated competitions) -->
    <LiveNowWidget />

    <!-- F2: Quick category tiles -->
    <section v-if="isF2" class="home-tiles" aria-labelledby="home-tiles-heading">
      <div class="home-tiles__inner">
        <h2 id="home-tiles-heading" class="visually-hidden">{{ t('home.quickLinks') }}</h2>
        <div class="home-tiles__grid">
          <AuthLink
            v-for="tile in f2Tiles"
            :key="tile.label"
            :to="tile.path"
            class="home-tile"
            :style="{ '--tile-color': tile.color }"
          >
            <div class="home-tile__icon" aria-hidden="true">
              <AppIcon :name="tile.icon" :size="22" stroke="currentColor" />
            </div>
            <div>
              <div class="home-tile__label">{{ tile.label }}</div>
              <div v-if="tile.sub" class="home-tile__sub">{{ tile.sub }}</div>
            </div>
          </AuthLink>
        </div>
      </div>
    </section>

    <!-- Top Competitions -->
    <TopCompetitions />

    <FeaturedGames />

    <component :is="ArenaHomeBlock" v-if="ArenaHomeBlock" />

    <HomeShowcase />

    <!-- News widget -->
    <section v-if="newsStore.newsAvailable" class="home-news" aria-label="Football News">
      <div class="home-news__inner">
        <NewsWidget :limit="5" />
      </div>
    </section>

    <!-- F1 editorial strip -->
    <section v-if="!isF2" class="home-editorial" aria-label="Editorial feature">
      <div class="home-editorial__inner">
        <div class="home-editorial__card">
          <div class="home-editorial__text">
            <div class="home-editorial__eyebrow">
              <span class="home-editorial__eyebrow-bar" aria-hidden="true"></span>
              {{ t('home.editorialF1Eyebrow') }}
            </div>
            <h2 class="home-editorial__headline">{{ t('home.editorialF1Headline1') }}<br />{{ t('home.editorialF1Headline2') }}</h2>
            <p class="home-editorial__body">{{ t('home.editorialF1Body') }}</p>
            <button class="home-editorial__cta">{{ t('home.editorialF1Cta') }}</button>
          </div>
          <div class="home-editorial__image" aria-hidden="true">
            <img
              :src="landing.editorial"
              :alt="landing.editorialAlt"
              class="home-editorial__img"
              loading="lazy"
            />
            <div class="home-editorial__img-fade"></div>
          </div>
        </div>
      </div>
    </section>

    <!-- F2 editorial strip -->
    <section v-if="isF2" class="home-editorial home-editorial--f2" aria-label="Editorial feature">
      <div class="home-editorial__inner">
        <div class="home-editorial__card home-editorial__card--f2">
          <div class="home-editorial__image home-editorial__image--f2">
            <img
              :src="landing.editorial"
              :alt="landing.editorialAlt"
              class="home-editorial__img"
              loading="lazy"
            />
          </div>
          <div class="home-editorial__text">
            <div class="home-editorial__eyebrow home-editorial__eyebrow--f2">{{ t('home.editorialF2Eyebrow') }}</div>
            <h2 class="home-editorial__headline home-editorial__headline--f2">{{ t('home.editorialF2Headline1') }}<br />{{ t('home.editorialF2Headline2') }}</h2>
            <p class="home-editorial__body">{{ t('home.editorialF2Body') }}</p>
            <AuthLink to="/videos" class="home-editorial__cta home-editorial__cta--f2">{{ t('home.editorialF2Cta') }}</AuthLink>
          </div>
        </div>
      </div>
    </section>

    <FeaturedVideos />
  </main>
</template>

<style scoped>
/* F2 tiles */
.home-tiles {
  padding: 40px var(--content-padding) 0;
}

.home-tiles__inner {
  max-width: var(--max-content-width);
  margin-inline: auto;
}

.home-tiles__grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px;
  max-width: 560px;
}

.home-tile {
  background: var(--color-surface);
  border-radius: 20px;
  padding: 20px;
  box-shadow: var(--shadow-card);
  display: flex;
  flex-direction: column;
  gap: 12px;
  cursor: pointer;
  text-decoration: none;
  transition: var(--transition-default);
}

.home-tile:hover {
  box-shadow: var(--shadow-card-hover);
  transform: translateY(-2px);
}

.home-tile__icon {
  width: 48px;
  height: 48px;
  border-radius: 14px;
  background: color-mix(in srgb, var(--tile-color) 18%, transparent);
  color: var(--tile-color);
  display: grid;
  place-items: center;
}

.home-tile__label {
  font-family: var(--font-heading);
  font-size: 17px;
  font-weight: 700;
  line-height: 1.2;
  color: var(--color-text);
}

.home-tile__sub {
  margin-top: 4px;
  font-size: 13px;
  color: var(--color-text-secondary);
}

/* News widget section */
.home-news {
  padding: 0 var(--content-padding) 48px;
}

.home-news__inner {
  max-width: var(--max-content-width);
  margin: 0 auto;
}

/* F1 editorial */
.home-editorial {
  padding: 56px var(--content-padding);
}

.home-editorial__inner {
  max-width: var(--max-content-width);
  margin-inline: auto;
}

.home-editorial__card {
  background: var(--color-surface);
  border-radius: 16px;
  overflow: hidden;
  border: 1px solid var(--color-line);
  display: grid;
  grid-template-columns: 1.1fr 1fr;
  min-height: 320px;
}

.home-editorial__text {
  padding: 48px 56px;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.home-editorial__eyebrow {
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

.home-editorial__eyebrow-bar {
  width: 24px;
  height: 1.5px;
  background: var(--color-accent);
}

.home-editorial__headline {
  margin: 16px 0 16px;
  font-family: var(--font-heading);
  font-size: 56px;
  font-weight: 800;
  line-height: 0.95;
  letter-spacing: -0.01em;
  text-transform: uppercase;
  color: var(--color-text);
}

.home-editorial__body {
  max-width: 440px;
  color: var(--color-text-secondary);
  font-size: 16px;
  line-height: 1.55;
}

.home-editorial__cta {
  margin-top: 32px;
  align-self: flex-start;
  height: 44px;
  padding: 0 18px;
  background: transparent;
  color: var(--color-text);
  border: 1px solid var(--color-line-strong);
  border-radius: var(--radius-button);
  font-family: var(--font-body);
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  cursor: pointer;
  transition: var(--transition-default);
}

.home-editorial__cta:hover {
  background: color-mix(in srgb, var(--color-text) 8%, transparent);
}

.home-editorial__image {
  position: relative;
}

.home-editorial__img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.home-editorial__img-fade {
  position: absolute;
  inset: 0;
  background: linear-gradient(270deg, transparent 0%, var(--color-surface) 100%);
}

.home-editorial--f2 {
  padding-top: 0;
}

.home-editorial__card--f2 {
  grid-template-columns: 1fr 1.1fr;
}

.home-editorial__image--f2 {
  min-height: 320px;
}

.home-editorial__eyebrow--f2 {
  color: var(--color-primary);
}

.home-editorial__eyebrow--f2::before {
  content: none;
}

.home-editorial__headline--f2 {
  text-transform: none;
  font-size: clamp(36px, 5vw, 52px);
}

.home-editorial__cta--f2 {
  display: inline-flex;
  align-items: center;
  text-decoration: none;
  background: var(--color-primary);
  color: #fff;
  border: none;
}

.home-editorial__cta--f2:hover {
  filter: brightness(1.06);
  background: var(--color-primary);
}

@media (max-width: 1023px) {
  .home-tiles__grid { max-width: none; }
  .home-editorial__card { grid-template-columns: 1fr; }
  .home-editorial__image { display: none; }
}

@media (max-width: 767px) {
  .home-tiles { padding: 24px 16px 0; }
  .home-tiles__grid { grid-template-columns: repeat(2, 1fr); gap: 12px; }
  .home-editorial { padding: 32px 16px; }
  .home-editorial__text { padding: 32px 24px; }
  .home-editorial__headline { font-size: 40px; }
}
</style>
