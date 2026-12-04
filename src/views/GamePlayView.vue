<script setup>
import { computed, ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useGamesStore } from '@/stores/games'
import { useBrandStore } from '@/stores/brand'
import AppIcon from '@/components/shared/AppIcon.vue'

const { t, locale } = useI18n()
const route = useRoute()
const router = useRouter()
const store = useGamesStore()
const brandStore = useBrandStore()

const game = computed(() => store.getById(route.params.id))
const isF2 = computed(() => brandStore.activeBrand === 'football2')
const isFullscreen = ref(false)

// Own HTML5 games (catalogue jocuri_html, v1.2) pick their language from
// document.referrer (the portal subdomain, e.g. pl.nationfoot.com). As a
// safety net, pass the portal's UI locale explicitly too — the games accept
// the portal codes (en, pl, cz, ro, sk; cz == cs). Other products' URLs are
// left exactly as they are. Keep the default referrer policy on the iframe:
// "no-referrer" would break the games' own detection.
const OWN_HTML5_GAMES_PREFIX = 'https://media.rvdhub.com/games4/'
// Languages the games are translated into. Any other portal locale (ar on
// iq.goalplaza.com, fr on fr.goalplaza.com) gets English explicitly instead
// of a code the game would not recognise.
const GAME_LANGS = new Set(['en', 'pl', 'cz', 'cs', 'ro', 'sk'])

const iframeSrc = computed(() => {
  const url = game.value?.playUrl
  if (!url || !url.startsWith(OWN_HTML5_GAMES_PREFIX)) return url
  try {
    const u = new URL(url)
    const lang = GAME_LANGS.has(locale.value) ? locale.value : 'en'
    if (!u.searchParams.has('lang')) u.searchParams.set('lang', lang)
    return u.toString()
  } catch {
    return url
  }
})
const isMuted = ref(false)

onMounted(async () => {
  await store.ensureGame(route.params.id)
  const g = store.getById(route.params.id)
  if (!g) {
    router.replace('/games')
    return
  }
  // Android games are APKs — they aren't playable in an iframe. Bounce the
  // user back to the detail page where the big button triggers a download.
  if (g.platform?.includes('android')) {
    router.replace(`/games/${route.params.id}`)
  }
})

function goBack() {
  router.push(`/games/${route.params.id}`)
}
</script>

<template>
  <div v-if="game" class="game-play" :class="{ 'game-play--fs': isFullscreen, 'game-play--f2': isF2 }">
    <!-- HUD top bar -->
    <div class="game-play__hud">
      <button class="game-play__back" @click="goBack" :aria-label="t('a11y.backToGame', { title: game.title })">
        <AppIcon name="chev-l" :size="16" />
        {{ t('common.back') }}
      </button>

      <div class="game-play__title-wrap">
        <span class="game-play__title">{{ game.title }}</span>
        <div class="game-play__badges">
          <span
            v-for="p in game.platform"
            :key="p"
            class="game-play__badge"
          >{{ p === 'html5' ? 'HTML5' : 'Android' }}</span>
        </div>
      </div>

      <div class="game-play__hud-actions">
        <button
          class="game-play__hud-btn"
          @click="isMuted = !isMuted"
          :aria-label="isMuted ? t('a11y.unmute') : t('a11y.mute')"
          :aria-pressed="isMuted"
        >
          <AppIcon :name="isMuted ? 'x' : 'volume'" :size="16" />
        </button>
        <button
          class="game-play__hud-btn"
          @click="isFullscreen = !isFullscreen"
          :aria-label="isFullscreen ? t('a11y.exitFullscreen') : t('a11y.enterFullscreen')"
          :aria-pressed="isFullscreen"
        >
          <AppIcon name="fs" :size="16" />
        </button>
        <button class="game-play__hud-btn" :aria-label="t('a11y.shareGame')">
          <AppIcon name="share" :size="16" />
        </button>
      </div>
    </div>

    <!-- Game iframe -->
    <div class="game-play__frame-wrap" role="region" :aria-label="t('games.canvasLabel')">
      <iframe
        v-if="game.playUrl"
        :src="iframeSrc"
        :title="t('games.playLabel', { title: game.title })"
        class="game-play__iframe"
        allowfullscreen
        allow="autoplay; fullscreen; gamepad; pointer-lock"
        sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-modals allow-pointer-lock allow-orientation-lock"
      ></iframe>

      <!-- Fallback shown only when the game has no playable URL -->
      <div v-else class="game-play__placeholder" aria-hidden="true">
        <img :src="game.thumbnail" :alt="game.title" class="game-play__placeholder-img" />
        <div class="game-play__placeholder-overlay"></div>
        <div class="game-play__placeholder-content">
          <div class="game-play__launch-icon">
            <AppIcon name="play" :size="32" :stroke="isF2 ? 'var(--color-text)' : '#1a1500'" />
          </div>
          <p class="game-play__launch-text">{{ t('games.playUrlMissing') }}</p>
        </div>
      </div>
    </div>

    <!-- HUD bottom bar -->
    <div class="game-play__hud game-play__hud--bottom">
      <div class="game-play__stats" :aria-label="t('a11y.gameStats')">
        <span v-if="game.rating > 0"><AppIcon name="star" :size="13" stroke="var(--color-accent)" /> {{ game.rating }}</span>
        <span v-if="game.duration !== '—'">
          <AppIcon name="clock" :size="13" /> {{ game.duration }}
        </span>
      </div>
      <div class="game-play__hud-actions">
        <button class="game-play__hud-btn" :aria-label="t('a11y.saveFavourite')">
          <AppIcon name="heart" :size="16" />
        </button>
        <RouterLink :to="`/games/${game.id}`" class="game-play__hud-btn" :aria-label="t('a11y.viewGameDetails')">
          <AppIcon name="settings" :size="16" />
        </RouterLink>
      </div>
    </div>
  </div>
</template>

<style scoped>
.game-play {
  display: flex;
  flex-direction: column;
  min-height: 100dvh;
  background: #000;
  color: var(--color-text);
}

.game-play--f2 {
  background: var(--color-bg);
}

.game-play--fs {
  position: fixed;
  inset: 0;
  z-index: 9999;
}

/* HUD */
.game-play__hud {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 0 var(--content-padding);
  height: 56px;
  background: rgba(13, 17, 23, 0.9);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--color-line);
  flex-shrink: 0;
}

.game-play--f2 .game-play__hud {
  background: var(--color-surface);
  border-color: var(--color-line);
}

.game-play__hud--bottom {
  border-top: 1px solid var(--color-line);
  border-bottom: none;
  margin-top: auto;
}

.game-play__back {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 36px;
  padding: 0 12px;
  border-radius: var(--radius-button);
  background: color-mix(in srgb, var(--color-text) 6%, transparent);
  border: 1px solid var(--color-line);
  color: var(--color-text-secondary);
  font-family: var(--font-body);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: var(--transition-default);
  flex-shrink: 0;
}

.game-play__back:hover {
  color: var(--color-text);
}

.game-play__title-wrap {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 1;
  min-width: 0;
}

.game-play__title {
  font-family: var(--font-heading);
  font-size: 16px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.02em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.game-play--f2 .game-play__title {
  text-transform: none;
  font-family: var(--font-heading);
}

.game-play__badges {
  display: flex;
  gap: 6px;
}

.game-play__badge {
  padding: 2px 8px;
  border-radius: 3px;
  background: color-mix(in srgb, var(--color-text) 8%, transparent);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--color-text-secondary);
}

.game-play__hud-actions {
  display: flex;
  gap: 6px;
  margin-inline-start: auto;
}

.game-play__hud-btn {
  width: 36px;
  height: 36px;
  border-radius: var(--radius-button);
  background: color-mix(in srgb, var(--color-text) 6%, transparent);
  border: 1px solid var(--color-line);
  color: var(--color-text-secondary);
  display: grid;
  place-items: center;
  cursor: pointer;
  transition: var(--transition-default);
  text-decoration: none;
}

.game-play__hud-btn:hover {
  color: var(--color-text);
  background: color-mix(in srgb, var(--color-text) 10%, transparent);
}

.game-play__stats {
  display: flex;
  align-items: center;
  gap: 16px;
  font-size: 12px;
  color: var(--color-text-secondary);
  font-weight: 600;
}

.game-play__stats span {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

/* Frame */
.game-play__frame-wrap {
  flex: 1;
  position: relative;
  display: flex;
  align-items: stretch;
}

.game-play__iframe {
  flex: 1;
  border: none;
  width: 100%;
  min-height: 400px;
  background: #000;
}

.game-play__placeholder {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}

.game-play__placeholder-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0.4;
}

.game-play__placeholder-overlay {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
}

.game-play__placeholder-content {
  position: relative;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}

.game-play__launch-icon {
  width: 88px;
  height: 88px;
  border-radius: 50%;
  background: var(--color-accent);
  display: grid;
  place-items: center;
  box-shadow: 0 0 0 8px color-mix(in srgb, var(--color-accent) 15%, transparent);
}

.game-play--f2 .game-play__launch-icon {
  background: var(--color-surface);
}

.game-play__launch-text {
  font-family: var(--font-heading);
  font-size: 18px;
  font-weight: 700;
  color: var(--color-text);
  text-transform: uppercase;
}

.game-play--f2 .game-play__launch-text {
  text-transform: none;
}

.game-play__launch-sub {
  font-size: 12px;
  color: var(--color-text-secondary);
  font-family: ui-monospace, monospace;
  word-break: break-all;
  max-width: 400px;
}

@media (max-width: 767px) {
  .game-play__hud {
    padding: 0 16px;
    height: 52px;
  }
  .game-play__badges { display: none; }
}
</style>
