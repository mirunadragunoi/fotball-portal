<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import {
  parseScoreString,
  matchMinuteLabel,
  isLiveStatus,
  isFinishedStatus,
  formatKickoff,
} from '@/utils/liveScoreFormat'

const router = useRouter()

const props = defineProps({
  match: { type: Object, required: true },
  compact: { type: Boolean, default: false },
  selected: { type: Boolean, default: false },
})

const emit = defineEmits(['select', 'select-competition'])

const { t, locale } = useI18n()

const score    = computed(() => parseScoreString(props.match?.scores?.score))
const minute   = computed(() => matchMinuteLabel(props.match))
const live     = computed(() => isLiveStatus(props.match?.status))
const finished = computed(() => isFinishedStatus(props.match?.status))
const scheduled = computed(() => !live.value && !finished.value)

const scheduledDate = computed(() => {
  if (!scheduled.value) return null
  const raw = props.match?.date || props.match?.match_date || props.match?.fixture?.date || ''
  if (!raw) return null
  const { date } = formatKickoff(raw, props.match?.time, { locale: locale.value })
  return date || raw
})

// Fixtures may use flat fields (home_name / away_name) instead of nested home.name / away.name
const homeName = computed(() =>
  props.match?.home?.name || props.match?.home_name || props.match?.home_team_name || ''
)
const awayName = computed(() =>
  props.match?.away?.name || props.match?.away_name || props.match?.away_team_name || ''
)
const homeLogo = computed(() => props.match?.home?.logo || props.match?.home_logo || null)
const awayLogo = computed(() => props.match?.away?.logo || props.match?.away_logo || null)
const homeId = computed(() => props.match?.home?.id ?? props.match?.home_id ?? null)
const awayId = computed(() => props.match?.away?.id ?? props.match?.away_id ?? null)

// Team names link to the team page; stop propagation so the row's match-detail
// click doesn't also fire.
function goTeam(id) {
  if (id) router.push({ name: 'TeamDetail', params: { teamId: id } })
}

const statusLabel = computed(() => {
  if (live.value) return t('live.statusLive')
  if (finished.value) return t('live.statusFinished')
  return props.match?.status || t('live.statusScheduled')
})

function onClick() {
  emit('select', props.match)
}

// Competition label is a secondary link — stop propagation so it doesn't also
// trigger the row's match-detail navigation.
function onCompetitionClick() {
  const cid = props.match?.competition?.id
  if (cid) emit('select-competition', cid)
}
</script>

<template>
  <button
    type="button"
    class="live-row"
    :class="{
      'live-row--compact': compact,
      'live-row--selected': selected,
      'live-row--live': live,
    }"
    @click="onClick"
  >
    <div v-if="!compact" class="live-row__meta">
      <span
        v-if="match.competition?.name"
        class="live-row__competition"
        :class="{ 'live-row__competition--link': match.competition?.id }"
        :role="match.competition?.id ? 'link' : undefined"
        :tabindex="match.competition?.id ? 0 : undefined"
        @click.stop="onCompetitionClick"
        @keydown.enter.stop.prevent="onCompetitionClick"
      >{{ match.competition?.name }}</span>
      <span class="live-row__status" :class="{ 'live-row__status--live': live }">
        <span v-if="live" class="live-row__dot" aria-hidden="true"></span>
        <template v-if="scheduled && scheduledDate">{{ scheduledDate }}</template>
        <template v-else>{{ statusLabel }}</template>
      </span>
    </div>

    <div class="live-row__teams">
      <div class="live-row__team live-row__team--home">
        <img
          v-if="homeLogo"
          :src="homeLogo"
          :alt="''"
          class="live-row__logo"
          loading="lazy"
          width="24"
          height="24"
        />
        <span
          class="live-row__name"
          :class="{ 'live-row__name--link': homeId }"
          :role="homeId ? 'link' : undefined"
          :tabindex="homeId ? 0 : undefined"
          @click.stop="goTeam(homeId)"
          @keydown.enter.stop.prevent="goTeam(homeId)"
        >{{ homeName }}</span>
      </div>

      <div class="live-row__score-block" :aria-label="t('a11y.score')">
        <span class="live-row__goals">{{ score.home ?? '–' }}</span>
        <span
          class="live-row__minute"
          :class="{ 'live-row__minute--ft': minute === 'FT' }"
        >
          {{ minute || '–' }}
        </span>
        <span class="live-row__goals">{{ score.away ?? '–' }}</span>
      </div>

      <div class="live-row__team live-row__team--away">
        <img
          v-if="awayLogo"
          :src="awayLogo"
          :alt="''"
          class="live-row__logo"
          loading="lazy"
          width="24"
          height="24"
        />
        <span
          class="live-row__name"
          :class="{ 'live-row__name--link': awayId }"
          :role="awayId ? 'link' : undefined"
          :tabindex="awayId ? 0 : undefined"
          @click.stop="goTeam(awayId)"
          @keydown.enter.stop.prevent="goTeam(awayId)"
        >{{ awayName }}</span>
      </div>
    </div>

    <p v-if="compact && match.competition?.name" class="live-row__competition-compact">
      {{ match.competition?.name }}
    </p>
  </button>
</template>

<style scoped>
.live-row {
  width: 100%;
  text-align: start;
  padding: 14px 16px;
  border: 1px solid color-mix(in srgb, var(--color-text) 10%, transparent);
  border-radius: var(--radius-card);
  background: var(--color-surface);
  color: var(--color-text);
  cursor: pointer;
  transition: var(--transition-default);
  min-height: 44px;
}

.live-row:hover,
.live-row--selected {
  border-color: color-mix(in srgb, var(--color-primary) 45%, transparent);
  box-shadow: var(--shadow-card-hover);
}

.live-row--compact {
  padding: 10px 12px;
}

.live-row__meta {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 10px;
  font-size: 11px;
  color: var(--color-text-secondary);
}

.live-row__competition--link {
  cursor: pointer;
  transition: var(--transition-default);
}

.live-row__competition--link:hover,
.live-row__competition--link:focus-visible {
  color: var(--color-primary);
  text-decoration: underline;
  outline: none;
}

.live-row__status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.live-row__status--live {
  color: var(--color-accent);
}

.live-row__dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--color-accent);
  animation: live-pulse 1.2s ease-in-out infinite;
}

@keyframes live-pulse {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.35;
  }
}

.live-row__teams {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 10px;
}

.live-row__team {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.live-row__team--away {
  flex-direction: row-reverse;
  text-align: end;
}

.live-row__logo {
  flex-shrink: 0;
  object-fit: contain;
}

.live-row__name {
  font-size: 14px;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.live-row__name--link {
  cursor: pointer;
  transition: var(--transition-default);
}

.live-row__name--link:hover,
.live-row__name--link:focus-visible {
  color: var(--color-primary);
  text-decoration: underline;
  outline: none;
}

.live-row__score-block {
  display: flex;
  align-items: center;
  gap: 8px;
  font-family: var(--font-heading);
  font-weight: 800;
}

.live-row__goals {
  font-size: 20px;
  min-width: 1ch;
  text-align: center;
}

.live-row__minute {
  font-size: 11px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--color-text) 10%, transparent);
  color: var(--color-text-secondary);
}

.live-row__minute--ft {
  color: var(--color-text-secondary);
}

.live-row--live .live-row__minute {
  color: var(--color-accent);
  background: color-mix(in srgb, var(--color-accent) 18%, transparent);
}

.live-row__competition-compact {
  margin: 8px 0 0;
  font-size: 11px;
  color: var(--color-text-secondary);
}
</style>
