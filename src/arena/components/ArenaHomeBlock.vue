<script setup>
/**
 * Homepage block (after <FeaturedGames />): 2 game cards with the weekly
 * top 5. Anonymous → masked + blurred rows and a sign-in CTA (server-masked,
 * see CLAUDE.md "ARENA"). Polls at most every 60 s while on screen.
 */
import '../styles/arena-tokens.css'
import { ref, onMounted, onBeforeUnmount, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { getPortalName } from '@/config/api'
import { useAuthStore } from '@/stores/auth'
import { useArenaSessionStore } from '../stores/arenaSession'
import { getHome } from '../services/arenaApi'
import { ARENA_GAMES, HOME_POLL_MS } from '../config'
import ArenaGameCard from './ArenaGameCard.vue'
import PitchMarks from './PitchMarks.vue'

const { t } = useI18n()
const auth = useAuthStore()
const session = useArenaSessionStore()
const root = ref(null)
const data = ref(null)
const loading = ref(false)
const error = ref(null)
let lastLoad = 0
let timer = null
let observer = null
let onScreen = false

async function load() {
  if (loading.value) return
  loading.value = true
  error.value = null
  try {
    data.value = await session.callPublic((tk) => getHome(tk, { portalName: getPortalName() }))
    lastLoad = Date.now()
  } catch (e) {
    error.value = e
  } finally {
    loading.value = false
  }
}

function tick() {
  if (onScreen && document.visibilityState === 'visible' && Date.now() - lastLoad >= HOME_POLL_MS) load()
}
function onVisibility() { tick() }

onMounted(() => {
  load()
  timer = setInterval(tick, 5000)
  document.addEventListener('visibilitychange', onVisibility)
  if ('IntersectionObserver' in window && root.value) {
    observer = new IntersectionObserver((list) => {
      onScreen = list.some((e) => e.isIntersecting)
      tick()
    })
    observer.observe(root.value)
  } else {
    onScreen = true
  }
})
onBeforeUnmount(() => {
  clearInterval(timer)
  document.removeEventListener('visibilitychange', onVisibility)
  observer?.disconnect()
})
watch(() => auth.isAuthenticated, () => { lastLoad = 0; load() })
</script>

<template>
  <section ref="root" class="arena-home arena-root" aria-labelledby="arena-home-title">
    <div class="arena-home__inner arena-floodlit">
      <PitchMarks side="left" class="arena-home__marks" />
      <div class="arena-home__intro">
        <h2 id="arena-home-title" class="arena-home__title">{{ t('arena.name') }}</h2>
        <p class="arena-home__tagline">{{ t('arena.tagline') }}</p>
        <RouterLink to="/arena" class="arena-btn">{{ t('arena.cta.enter') }}</RouterLink>
        <p class="arena-home__fine">{{ t('arena.noPrizes') }}</p>
      </div>
      <div class="arena-home__cards">
        <ArenaGameCard
          v-for="g in ARENA_GAMES"
          :key="g.slug"
          :game="g"
          :board="data?.leaderboards?.[g.slug] || null"
          :loading="loading && !data"
          :error="error"
          @retry="load"
        />
      </div>
    </div>
  </section>
</template>

<style scoped>
.arena-home { padding: 24px var(--content-padding) 24px; }
.arena-home__inner {
  position: relative;
  overflow: hidden;
  max-width: var(--max-content-width);
  margin-inline: auto;
  display: grid;
  grid-template-columns: minmax(240px, 0.8fr) 2fr;
  gap: 28px;
  padding: 36px;
  border-radius: calc(var(--radius-card) + 4px);
}
/* Chalk pitch under the intro column (mirrored: goal on the left edge), faded toward the copy. */
.arena-home__marks {
  left: 0;
  bottom: 0;
  width: min(520px, 46%);
  height: 78%;
  -webkit-mask-image: linear-gradient(0deg, #000 30%, transparent 100%);
  mask-image: linear-gradient(0deg, #000 30%, transparent 100%);
}
.arena-home__intro, .arena-home__cards { position: relative; z-index: 1; }
.arena-home__intro { display: flex; flex-direction: column; align-items: flex-start; gap: 14px; }
.arena-home__title {
  margin: 0;
  font-family: var(--font-heading);
  font-size: clamp(44px, 6vw, 72px);
  font-weight: 800;
  line-height: 0.9;
  letter-spacing: -0.01em;
  color: var(--arena-on-night);
  /* underline lamp: a floodlight bar under the word */
  padding-bottom: 10px;
  background: linear-gradient(var(--arena-light), var(--arena-light)) left bottom / 64px 5px no-repeat;
}
.arena-home__tagline { margin: 0; font-size: 17px; line-height: 1.5; color: var(--arena-on-night-dim); max-width: 34ch; }
.arena-home__fine { margin: 4px 0 0; font-size: 13px; color: var(--arena-on-night-dim); max-width: 34ch; }
.arena-home__cards { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }

@media (max-width: 1023px) {
  .arena-home__inner { grid-template-columns: minmax(0, 1fr); padding: 28px; }
  .arena-home__marks { width: 100%; height: 300px; top: 0; bottom: auto; transform: scaleX(-1); opacity: 0.8;
    -webkit-mask-image: linear-gradient(180deg, #000 20%, transparent 100%); mask-image: linear-gradient(180deg, #000 20%, transparent 100%); }
}
@media (max-width: 767px) {
  .arena-home { padding: 16px 16px; }
  .arena-home__inner { padding: 22px 16px; gap: 20px; }
  .arena-home__cards { grid-template-columns: minmax(0, 1fr); }
}
</style>
