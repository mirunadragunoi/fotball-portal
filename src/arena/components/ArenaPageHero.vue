<script setup>
/** The floodlit stage header shared by every Arena page. */
defineProps({
  title: { type: String, required: true },
  lead: { type: String, default: '' },
  game: { type: String, default: '' },
})
</script>

<template>
  <header class="phero arena-floodlit">
    <div class="phero__inner">
      <div class="phero__back"><slot name="back" /></div>
      <h1 class="phero__title">{{ title }}</h1>
      <p v-if="lead" class="phero__lead">{{ lead }}</p>
      <div v-if="$slots.default" class="phero__extra"><slot /></div>
    </div>
    <span class="phero__pitch" aria-hidden="true"></span>
  </header>
</template>

<style scoped>
.phero { position: relative; overflow: hidden; padding: 40px var(--content-padding) 44px; }
.phero__inner { position: relative; z-index: 1; max-width: var(--max-content-width); margin-inline: auto; display: grid; gap: 12px; justify-items: start; }
.phero__back :deep(a) { color: var(--arena-on-night-dim); font-size: 15px; font-weight: 600; text-decoration: none; }
.phero__back :deep(a:hover) { color: var(--arena-on-night); }
.phero__title {
  margin: 0;
  font-family: var(--font-heading);
  font-size: clamp(34px, 7vw, 76px);
  overflow-wrap: anywhere;
  font-weight: 800;
  line-height: 0.92;
  letter-spacing: -0.01em;
  color: var(--arena-on-night);
}
.phero__lead { margin: 0; font-size: 18px; line-height: 1.5; color: var(--arena-on-night-dim); max-width: 52ch; }
.phero__extra { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 6px; }
/* A strip of floodlit turf with the penalty-box arc, bottom edge. */
.phero__pitch {
  position: absolute;
  left: 0; right: 0; bottom: 0;
  height: 18px;
  background: repeating-linear-gradient(90deg, var(--arena-turf) 0 48px, var(--arena-turf-2) 48px 96px);
  box-shadow: 0 -1px 0 var(--arena-night-line);
}
@media (max-width: 767px) {
  .phero { padding: 28px 16px 36px; }
  .phero__lead { font-size: 16px; }
}
</style>
