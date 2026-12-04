<script setup>
/** Broadcast-style score bug: names, score, 5 kick dots per side + sudden death. */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import CpuChip from '../../components/CpuChip.vue'

const props = defineProps({
  you: { type: String, default: 'a' },
  score: { type: Object, default: () => ({ a: 0, b: 0 }) },
  history: { type: Array, default: () => [] },
  youName: { type: String, default: '' },
  opponent: { type: Object, default: null },
})
const { t } = useI18n()
const opp = computed(() => (props.you === 'a' ? 'b' : 'a'))
const suddenDeath = computed(() => props.history.length >= 10)

function kicks(side) {
  return props.history.filter((h) => h.shooter === side).map((h) => h.outcome === 'goal')
}
function dots(side) {
  const k = kicks(side)
  const reg = Array.from({ length: 5 }, (_, i) => (i < k.length ? (k[i] ? 'goal' : 'no') : 'pending'))
  const sd = k.slice(5).map((g) => (g ? 'goal' : 'no'))
  return { reg, sd }
}
const rows = computed(() => [
  { side: props.you, name: props.youName || t('arena.spotkick.you'), tag: t('arena.spotkick.you'), isCpu: false, ...dots(props.you) },
  {
    side: opp.value,
    name: props.opponent?.username || '',
    tag: props.opponent?.is_cpu ? '' : t('arena.spotkick.onlineOpponent'),
    isCpu: Boolean(props.opponent?.is_cpu),
    ...dots(opp.value),
  },
])
const dotLabel = (d) => (d === 'goal' ? t('arena.spotkick.scored') : d === 'no' ? t('arena.spotkick.notScored') : t('arena.spotkick.pending'))
</script>

<template>
  <div class="bug" role="group" :aria-label="`${rows[0].name} ${score[you]} – ${score[opp]} ${rows[1].name}`">
    <div v-for="(r, i) in rows" :key="r.side" class="bug__row" :class="{ 'is-you': i === 0 }">
      <div class="bug__who">
        <span class="bug__name">{{ r.name }}</span>
        <CpuChip v-if="r.isCpu" class="bug__chip" />
        <span v-else-if="i === 1 && r.tag" class="bug__tag">{{ r.tag }}</span>
      </div>
      <ol class="bug__dots" :aria-label="t('arena.spotkick.kicksOf', { name: r.name })">
        <li v-for="(d, j) in r.reg" :key="`r${j}`" class="bug__dot" :class="`is-${d}`">
          <span class="arena-sr">{{ dotLabel(d) }}</span>
        </li>
        <li v-if="r.sd.length" class="bug__sep" aria-hidden="true"></li>
        <li v-for="(d, j) in r.sd" :key="`s${j}`" class="bug__dot" :class="`is-${d}`">
          <span class="arena-sr">{{ dotLabel(d) }}</span>
        </li>
      </ol>
      <span class="bug__score arena-tnum">{{ score[r.side] }}</span>
    </div>
    <span v-if="suddenDeath" class="bug__sd">{{ t('arena.spotkick.suddenDeath') }}</span>
  </div>
</template>

<style scoped>
.bug {
  position: relative;
  display: grid;
  gap: 2px;
  color: var(--arena-on-night);
  font-family: var(--font-body);
}
.bug__row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto 44px;
  align-items: center;
  gap: 10px;
  min-height: 40px;
  padding-left: 12px;
  background: var(--arena-night-2);
  clip-path: polygon(0 0, 100% 0, 100% 100%, 0 100%);
}
.bug__row.is-you { box-shadow: inset 4px 0 0 var(--arena-light); }
.bug__who { display: flex; align-items: center; gap: 8px; min-width: 0; }
.bug__name { font-weight: 800; font-size: 16px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.bug__tag { font-size: 12px; font-weight: 700; color: var(--arena-on-night-dim); white-space: nowrap; }
.bug__chip { color: var(--arena-on-night); }
.bug__dots { display: flex; align-items: center; gap: 5px; margin: 0; padding: 0; list-style: none; }
.bug__dot { width: 12px; height: 12px; border-radius: 50%; box-shadow: inset 0 0 0 2px var(--arena-on-night-dim); position: relative; }
.bug__dot.is-goal { background: var(--arena-light); box-shadow: none; }
.bug__dot.is-no { box-shadow: inset 0 0 0 2px var(--arena-bad); }
.bug__dot.is-no::after {
  content: '';
  position: absolute;
  inset: 5px 2px;
  background: var(--arena-bad);
  transform: rotate(45deg);
}
.bug__sep { width: 2px; height: 14px; background: var(--arena-on-night-dim); margin: 0 2px; }
.bug__score {
  display: grid;
  place-items: center;
  height: 100%;
  font-family: var(--font-heading);
  font-size: 24px;
  font-weight: 800;
  background: var(--arena-light);
  color: var(--arena-on-light);
}
.bug__sd {
  position: absolute;
  right: 0;
  top: -24px;
  padding: 2px 10px;
  font-size: 12px;
  font-weight: 800;
  background: var(--arena-bad);
  color: #ffffff;
  clip-path: polygon(8px 0, 100% 0, 100% 100%, 0 100%);
}
@media (max-width: 420px) {
  .bug__dot { width: 10px; height: 10px; }
  .bug__dots { gap: 3px; }
  .bug__tag { display: none; }
}
</style>
