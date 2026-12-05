<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { RouterLink } from 'vue-router'
import { getCompetitionRoute, competitionName, competitionCountry } from '@/config/europeanCompetitions'

const props = defineProps({
  competition: { type: Object, required: true },
})

const { t, locale } = useI18n()

// Name / country in the UI language when the config has one (names.ar, …).
const displayName = computed(() => competitionName(props.competition, locale.value))

// Cup competitions with groups (UCL/UEL/UECL/Club WC) go to the rich
// TournamentView; leagues go to CompetitionDetail.
const target = computed(() => getCompetitionRoute(props.competition))

// Two-letter monogram used as a lightweight crest stand-in (no logo assets).
const monogram = computed(() => {
  const name = String(props.competition?.name || '').trim()
  const words = name.split(/\s+/)
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase()
  return (name || '?').slice(0, 2).toUpperCase()
})

const subtitle = computed(() => {
  const c = props.competition
  if (c?.country) return competitionCountry(c, locale.value)
  if (c?.isCup) return t('competitions.continental', 'European competition')
  return ''
})
</script>

<template>
  <RouterLink :to="target" class="comp-card">
    <span class="comp-card__crest" aria-hidden="true">{{ monogram }}</span>
    <span class="comp-card__text">
      <!-- dir="auto": competition names are Latin data; in an RTL page the
           ellipsis must still cut the END of the name, not its start. -->
      <span class="comp-card__name" dir="auto">{{ displayName }}</span>
      <span v-if="subtitle" class="comp-card__sub">{{ subtitle }}</span>
    </span>
    <span class="comp-card__arrow rtl-flip" aria-hidden="true">→</span>
  </RouterLink>
</template>

<style scoped>
.comp-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 16px;
  border-radius: var(--radius-card);
  border: 1px solid color-mix(in srgb, var(--color-text) 10%, transparent);
  background: var(--color-surface);
  color: var(--color-text);
  text-decoration: none;
  box-shadow: var(--shadow-card);
  transition: var(--transition-default);
  min-height: 44px;
}

.comp-card:hover {
  border-color: color-mix(in srgb, var(--color-primary) 45%, transparent);
  box-shadow: var(--shadow-card-hover);
  transform: translateY(-2px);
}

.comp-card__crest {
  flex-shrink: 0;
  width: 44px;
  height: 44px;
  border-radius: 12px;
  display: grid;
  place-items: center;
  font-family: var(--font-heading);
  font-size: 16px;
  font-weight: 800;
  letter-spacing: 0.02em;
  color: var(--color-primary);
  background: color-mix(in srgb, var(--color-primary) 12%, transparent);
}

.comp-card__text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  flex: 1;
}

.comp-card__name {
  font-family: var(--font-heading);
  font-size: 16px;
  font-weight: 700;
  line-height: 1.2;
  /* Up to two lines: localized names (Arabic) are much longer than the
     English config labels; clamp instead of a one-line ellipsis. */
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  overflow: hidden;
  overflow-wrap: anywhere;
}

/* Latin name in an RTL card: keep it next to the crest (right), see dir="auto". */
[dir="rtl"] .comp-card__name {
  text-align: right;
}

.comp-card__sub {
  font-size: 12px;
  color: var(--color-text-secondary);
}

.comp-card__arrow {
  flex-shrink: 0;
  color: var(--color-text-secondary);
  font-weight: 700;
  transition: var(--transition-default);
}

.comp-card:hover .comp-card__arrow {
  color: var(--color-primary);
  transform: translateX(2px);
}

/* RTL: keep the mirrored arrow mirrored on hover (nudge goes the other way).
   Plain ancestor selector on purpose: in scoped CSS `:global(...)` would
   replace the WHOLE selector and hit <html>. */
[dir="rtl"] .comp-card:hover .comp-card__arrow {
  transform: scaleX(-1) translateX(2px);
}
</style>
