<script setup>
/** Drawn game marks (no logos, crests or photos). */
defineProps({
  game: { type: String, required: true },
  size: { type: Number, default: 56 },
})
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 64 64" aria-hidden="true" class="glyph">
    <template v-if="game === 'quiz'">
      <circle cx="32" cy="35" r="21" fill="none" stroke="currentColor" stroke-width="4" />
      <path d="M27 9h10M32 9v5M48 16l3-3" stroke="currentColor" stroke-width="4" stroke-linecap="round" />
      <path d="M32 35 V21" style="stroke: var(--arena-light)" stroke-width="4.5" stroke-linecap="round" />
      <path d="M32 35 L42 41" stroke="currentColor" stroke-width="3" stroke-linecap="round" opacity="0.55" />
      <circle cx="32" cy="35" r="3.2" style="fill: var(--arena-light)" />
    </template>
    <template v-else>
      <path d="M6 50 V18 H58 V50" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round" />
      <path d="M10 22 H54 M10 30 H54 M10 38 H54 M18 18 V50 M28 18 V50 M38 18 V50 M48 18 V50"
        stroke="currentColor" stroke-width="1.2" opacity="0.35" />
      <circle cx="44" cy="31" r="7.5" style="fill: var(--arena-light)" />
      <path d="M41 28.5l3 -1.6 3 1.6 -0.8 3.3h-4.4z" style="fill: var(--arena-on-light)" opacity="0.7" />
      <path d="M2 56 H62" stroke="currentColor" stroke-width="3" stroke-linecap="round" opacity="0.6" />
    </template>
  </svg>
</template>
