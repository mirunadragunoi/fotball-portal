<script setup>
/**
 * Decorative chalk pitch markings for Arena headers: half a pitch seen from above (halfway line,
 * centre circle, penalty area, goal area, the D, corner arcs) and one tactics-board run in the
 * brand accent ending on the penalty spot. Original geometry drawn to real proportions (68 m wide
 * pitch -> 224 units); no club marks, no images. Generic on purpose: it fits every Arena game.
 *
 * Lines draw on once (~0.9 s) and are static under prefers-reduced-motion.
 */
defineProps({
  /** 'right' = goal on the right edge (page hero); 'left' = mirrored (home block). */
  side: { type: String, default: 'right' },
})
</script>

<template>
  <svg
    class="pmarks"
    :class="`pmarks--${side}`"
    viewBox="0 0 360 240"
    :preserveAspectRatio="side === 'left' ? 'xMaxYMax meet' : 'xMaxYMid meet'"
    aria-hidden="true"
    focusable="false"
  >
    <g class="pmarks__chalk" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <!-- touchlines + goal line -->
      <path pathLength="1" d="M0 8H352V232H0" />
      <!-- halfway line, centre circle, centre spot -->
      <path pathLength="1" d="M179.3 8V232" />
      <circle pathLength="1" cx="179.3" cy="120" r="30.1" />
      <!-- penalty area, goal area, the D -->
      <path pathLength="1" d="M352 53.6H297.7V186.4H352" />
      <path pathLength="1" d="M352 89.9H333.9V150.1H352" />
      <path pathLength="1" d="M297.7 95.95A30.1 30.1 0 0 0 297.7 144.05" />
      <!-- corner arcs -->
      <path pathLength="1" d="M344 8A8 8 0 0 0 352 16" />
      <path pathLength="1" d="M352 224A8 8 0 0 0 344 232" />
    </g>
    <circle class="pmarks__dot" cx="179.3" cy="120" r="2.2" />
    <!-- the one accent: a chalked run onto the penalty spot -->
    <g class="pmarks__run">
      <path d="M212 206Q238 132 306 124" fill="none" stroke-dasharray="5 6" stroke-linecap="round" />
      <path d="M298 117.5L307 124L298.5 131" fill="none" stroke-linecap="round" stroke-linejoin="round" />
      <circle cx="315.8" cy="120" r="3.4" />
    </g>
  </svg>
</template>

<style scoped>
.pmarks {
  position: absolute;
  pointer-events: none;
  z-index: 0;
  display: block;
}
.pmarks--left { transform: scaleX(-1); }

.pmarks__chalk {
  stroke: var(--arena-on-night);
  stroke-width: 1.4;
  opacity: 0.17;
}
.pmarks__chalk > * {
  stroke-dasharray: 1;
  stroke-dashoffset: 0;
  animation: pmarks-draw 0.9s cubic-bezier(0.3, 0.7, 0.3, 1) both;
}
.pmarks__dot { fill: var(--arena-on-night); opacity: 0.2; }
.pmarks__run { stroke: var(--arena-light); stroke-width: 2; fill: var(--arena-light); opacity: 0.85; animation: pmarks-in 0.4s ease-out 0.6s both; }
.pmarks__run path { fill: none; }

@keyframes pmarks-draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
@keyframes pmarks-in { from { opacity: 0; } to { opacity: 0.85; } }

@media (prefers-reduced-motion: reduce) {
  .pmarks__chalk > *,
  .pmarks__run { animation: none; }
}
</style>
