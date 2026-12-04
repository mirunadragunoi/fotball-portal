<script setup>
/**
 * The goal, seen from behind the penalty spot (same view for both roles, so
 * L/C/R always mean the same side of the goal). Choosing = three big zone
 * buttons over the goal mouth. Reveal = ball + keeper animate together, ≤ 900 ms.
 */
import { ref, watch, nextTick, computed } from 'vue'
import { useI18n } from 'vue-i18n'

const props = defineProps({
  reveal: { type: Object, default: null }, // round_result
  choosing: { type: Boolean, default: false },
  role: { type: String, default: 'shooter' },
  picked: { type: String, default: null }, // my committed side
})
const emit = defineEmits(['pick'])
const { t } = useI18n()

const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

const SPOT = { x: 180, y: 214 }
const IN_GOAL = { L: { x: 110, y: 92 }, C: { x: 180, y: 86 }, R: { x: 250, y: 92 } }
const MISS = { L: { x: 30, y: 74 }, C: { x: 180, y: 18 }, R: { x: 330, y: 74 } }
const SAVED = { L: { x: 124, y: 120 }, C: { x: 180, y: 106 }, R: { x: 236, y: 120 } }
const POWER_DY = { soft: 16, normal: 0, hard: -14 }
const DIVE = {
  L: 'translate(-64px, 8px) rotate(-64deg)',
  C: 'translate(0px, -16px)',
  R: 'translate(64px, 8px) rotate(64deg)',
}

const moving = ref(false)
const ballTransform = ref('translate(0px, 0px) scale(1)')
const keeperTransform = ref('none')
const banner = ref(null) // goal | save | miss
const netHit = ref(false)
let timers = []

function clearTimers() {
  timers.forEach(clearTimeout)
  timers = []
}

watch(() => props.reveal, async (r) => {
  clearTimers()
  moving.value = false
  banner.value = null
  netHit.value = false
  ballTransform.value = 'translate(0px, 0px) scale(1)'
  keeperTransform.value = 'none'
  if (!r) return
  await nextTick()
  // two frames so the reset is painted before the transition starts
  requestAnimationFrame(() => requestAnimationFrame(() => {
    moving.value = !reduced
    const dir = r.shot?.dir || 'C'
    let target
    if (r.outcome === 'miss') target = MISS[dir]
    else if (r.outcome === 'save') target = SAVED[dir]
    else target = { x: IN_GOAL[dir].x, y: IN_GOAL[dir].y + (POWER_DY[r.shot?.power] || 0) }
    ballTransform.value = `translate(${target.x - SPOT.x}px, ${target.y - SPOT.y}px) scale(0.6)`
    keeperTransform.value = DIVE[r.dive] || 'none'
    timers.push(setTimeout(() => {
      banner.value = r.outcome
      netHit.value = r.outcome === 'goal'
    }, reduced ? 0 : 600))
  }))
}, { immediate: true })

const zones = ['L', 'C', 'R']
const zoneLabel = (z) => (props.role === 'shooter'
  ? t('arena.spotkick.shootTo', { side: t(`arena.spotkick.${z}`) })
  : t('arena.spotkick.diveTo', { side: t(`arena.spotkick.${z}`) }))
const bannerText = computed(() => (banner.value ? t(`arena.spotkick.${banner.value}`) : ''))
</script>

<template>
  <div class="stage" :class="{ 'is-choosing': choosing }">
    <svg class="stage__svg" viewBox="0 0 360 240" role="img" :aria-label="bannerText || t('arena.spotkick.pickSide')">
      <defs>
        <pattern id="sk-net" width="12" height="12" patternUnits="userSpaceOnUse">
          <path d="M0 0 L12 12 M12 0 L0 12" stroke="currentColor" stroke-width="0.7" opacity="0.28" />
        </pattern>
        <radialGradient id="sk-lamp" cx="50%" cy="0%" r="80%">
          <stop offset="0%" style="stop-color: var(--arena-light); stop-opacity: 0.22" />
          <stop offset="100%" style="stop-color: var(--arena-light); stop-opacity: 0" />
        </radialGradient>
      </defs>
      <rect x="0" y="0" width="360" height="240" fill="url(#sk-lamp)" />
      <!-- turf -->
      <g class="stage__turf">
        <rect x="0" y="170" width="360" height="70" class="t1" />
        <rect x="0" y="184" width="360" height="14" class="t2" />
        <rect x="0" y="212" width="360" height="14" class="t2" />
        <path d="M40 170 L20 240 M320 170 L340 240 M40 170 H320" class="lines" />
        <ellipse :cx="SPOT.x" :cy="SPOT.y + 6" rx="5" ry="2" class="spot" />
      </g>
      <!-- net + frame -->
      <g class="stage__goal" :class="{ 'is-hit': netHit }">
        <rect x="60" y="40" width="240" height="130" fill="url(#sk-net)" />
        <path d="M60 170 V40 H300 V170" class="frame" />
      </g>
      <!-- keeper -->
      <g class="stage__keeper" :class="{ 'is-moving': moving }" :style="{ transform: keeperTransform }">
        <rect x="170" y="150" width="8" height="20" rx="3" class="kp-leg" />
        <rect x="182" y="150" width="8" height="20" rx="3" class="kp-leg" />
        <rect x="165" y="124" width="30" height="32" rx="9" class="kp-body" />
        <path d="M167 132 L146 118 M193 132 L214 118" class="kp-arm" />
        <circle cx="145" cy="117" r="5.5" class="kp-glove" />
        <circle cx="215" cy="117" r="5.5" class="kp-glove" />
        <circle cx="180" cy="114" r="9" class="kp-head" />
      </g>
      <!-- ball -->
      <g class="stage__ball" :class="{ 'is-moving': moving }" :style="{ transform: ballTransform }">
        <circle :cx="SPOT.x" :cy="SPOT.y" r="9" class="ball" />
        <path :d="`M${SPOT.x - 3} ${SPOT.y - 2} l3 -2.2 3 2.2 -1.2 3.4 h-3.6z`" class="ball-patch" />
      </g>
    </svg>

    <div v-if="choosing" class="stage__zones" role="group" :aria-label="role === 'shooter' ? t('arena.spotkick.pickSide') : t('arena.spotkick.pickDive')">
      <button
        v-for="z in zones"
        :key="z"
        type="button"
        class="stage__zone"
        :class="{ 'is-picked': picked === z }"
        :aria-label="zoneLabel(z)"
        :disabled="Boolean(picked)"
        @click="emit('pick', z)"
      >
        <span class="stage__zone-label">{{ t(`arena.spotkick.${z}`) }}</span>
      </button>
    </div>

    <p v-if="banner" class="stage__banner" :class="`is-${banner}`" role="status">{{ bannerText }}</p>
  </div>
</template>

<style scoped>
.stage { position: relative; width: 100%; aspect-ratio: 3 / 2; color: var(--arena-on-night); }
.stage__svg { display: block; width: 100%; height: 100%; }
.t1 { fill: var(--arena-turf); }
.t2 { fill: var(--arena-turf-2); }
.lines { fill: none; stroke: var(--arena-on-night); stroke-opacity: 0.45; stroke-width: 1.5; }
.spot { fill: var(--arena-on-night); opacity: 0.7; }
.frame { fill: none; stroke: var(--arena-on-night); stroke-width: 5; stroke-linejoin: round; }
.stage__goal { transform-box: fill-box; transform-origin: 50% 0%; }
.stage__goal.is-hit { animation: net 0.45s ease-out; }
@keyframes net { 0% { transform: scale(1, 1); } 40% { transform: scale(1.02, 1.05); } 100% { transform: scale(1, 1); } }

.stage__keeper { transform-box: fill-box; transform-origin: 50% 85%; }
.stage__keeper.is-moving { transition: transform 0.42s cubic-bezier(0.2, 0.8, 0.3, 1) 0.08s; }
.kp-body { fill: var(--arena-light); }
.kp-head { fill: var(--arena-on-night); }
.kp-leg { fill: var(--arena-on-night); opacity: 0.85; }
.kp-arm { stroke: var(--arena-light); stroke-width: 7; stroke-linecap: round; }
.kp-glove { fill: var(--arena-on-night); }

.stage__ball { transform-box: fill-box; transform-origin: 50% 50%; }
.stage__ball.is-moving { transition: transform 0.56s cubic-bezier(0.15, 0.7, 0.3, 1); }
.ball { fill: #ffffff; stroke: var(--arena-night); stroke-width: 1.2; }
.ball-patch { fill: var(--arena-night); }

.stage__zones {
  position: absolute;
  left: 16.6%;
  width: 66.8%;
  top: 16.6%;
  height: 54.2%;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
}
.stage__zone {
  min-height: 64px;
  border: 2px dashed color-mix(in srgb, var(--arena-on-night) 55%, transparent);
  border-radius: 10px;
  background: color-mix(in srgb, var(--arena-night) 25%, transparent);
  color: var(--arena-on-night);
  cursor: pointer;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  padding-bottom: 8px;
  transition: background 0.12s ease, border-color 0.12s ease;
}
.stage__zone:hover:not(:disabled) { background: color-mix(in srgb, var(--arena-light) 22%, transparent); border-color: var(--arena-light); border-style: solid; }
.stage__zone.is-picked { background: color-mix(in srgb, var(--arena-light) 40%, transparent); border: 3px solid var(--arena-light); }
.stage__zone:disabled:not(.is-picked) { opacity: 0.35; cursor: default; }
.stage__zone-label {
  padding: 3px 10px;
  border-radius: 6px;
  background: var(--arena-night);
  font-size: 16px;
  font-weight: 800;
}

.stage__banner {
  position: absolute;
  left: 50%;
  top: 38%;
  margin: 0;
  transform: translate(-50%, -50%);
  padding: 6px 22px 8px;
  font-family: var(--font-heading);
  font-size: clamp(30px, 7vw, 52px);
  font-weight: 800;
  line-height: 1;
  white-space: nowrap;
  clip-path: polygon(var(--arena-cut) 0, 100% 0, calc(100% - var(--arena-cut)) 100%, 0 100%);
  animation: bannerIn 0.25s var(--arena-ease);
}
.stage__banner.is-goal { background: var(--arena-light); color: var(--arena-on-light); }
.stage__banner.is-save, .stage__banner.is-miss { background: var(--arena-on-night); color: var(--arena-night); }
@keyframes bannerIn { from { transform: translate(-50%, -50%) scale(0.7); opacity: 0; } to { transform: translate(-50%, -50%) scale(1); opacity: 1; } }
</style>
