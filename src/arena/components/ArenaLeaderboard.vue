<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import CpuChip from './CpuChip.vue'
import SignInCta from './SignInCta.vue'
import { useArenaFormat } from '../composables/useArenaFormat'
import { useArenaSessionStore } from '../stores/arenaSession'

const props = defineProps({
  game: { type: String, required: true }, // quiz | spotkick
  board: { type: Object, default: null },
  loading: { type: Boolean, default: false },
  error: { type: [Object, Error], default: null },
  /** Rows shown while loading/masked when the API sent nothing yet. */
  placeholderRows: { type: Number, default: 5 },
  compact: { type: Boolean, default: false },
  canReport: { type: Boolean, default: false },
  signInRedirect: { type: String, default: '' },
})
const emit = defineEmits(['retry', 'report'])
const { t } = useI18n()
const { num } = useArenaFormat()
const session = useArenaSessionStore()

const masked = computed(() => Boolean(props.board?.masked))
const entries = computed(() => {
  if (props.board?.entries?.length) return props.board.entries
  if (props.loading || masked.value) {
    return Array.from({ length: props.placeholderRows }, (_, i) => ({ rank: i + 1, _ph: true }))
  }
  return []
})
const scoreLabel = computed(() => (props.game === 'quiz' ? t('arena.board.score') : t('arena.board.points')))
// Neutral glyph bars — deliberately NOT names or numbers that could look real.
const BAR_WIDTHS = [62, 48, 70, 54, 40, 66, 50, 58, 44, 60]
function barWidth(rank) {
  return `${BAR_WIDTHS[(rank - 1) % BAR_WIDTHS.length]}%`
}
// The flag is only for other real players: never yourself, never a CPU/seed row, never on
// masked (anonymous) rows. The player-id check backs up `is_me` in case a row lacks it.
function reportable(e) {
  if (!props.canReport || masked.value || e._ph || e.masked) return false
  if (e.is_seed || e.is_me || !e.player_id || e.username == null) return false
  const myId = session.player?.id ?? session.player?.player_id
  return !(myId != null && String(myId) === String(e.player_id))
}
</script>

<template>
  <div class="lb" :class="{ 'lb--compact': compact, 'lb--masked': masked }">
    <div v-if="error && !board" class="lb__state" role="alert">
      <p>{{ t('arena.board.error') }}</p>
      <button type="button" class="arena-btn arena-btn--ghost arena-btn--sm" @click="emit('retry')">
        {{ t('arena.board.retry') }}
      </button>
    </div>

    <template v-else>
      <div class="lb__frame" :aria-busy="loading ? 'true' : 'false'">
        <table class="lb__table">
          <thead :class="{ 'arena-sr': compact }">
            <tr>
              <th scope="col" class="lb__c-rank">{{ t('arena.board.rank') }}</th>
              <th scope="col" class="lb__c-name">{{ t('arena.board.player') }}</th>
              <th scope="col" class="lb__c-score">{{ scoreLabel }}</th>
              <th v-if="canReport && !masked" scope="col" class="lb__c-act"><span class="arena-sr">{{ t('arena.board.reportUsername') }}</span></th>
            </tr>
          </thead>
          <tbody :class="{ 'lb__blur': masked || (loading && !board) }" :aria-hidden="masked ? 'true' : undefined">
            <tr
              v-for="e in entries"
              :key="`${e.rank}-${e.player_id ?? e.username ?? 'x'}`"
              class="lb__row"
              :class="{ 'is-me': e.is_me, 'is-seed': e.is_seed, 'is-top': e.rank <= 3 }"
            >
              <td class="lb__c-rank"><span class="lb__rank arena-tnum">{{ e.rank }}</span></td>
              <td class="lb__c-name">
                <template v-if="masked || e._ph || e.username == null">
                  <span class="lb__bar" :style="{ width: barWidth(e.rank) }"></span>
                  <span class="arena-sr">{{ t('arena.board.hiddenRow') }}</span>
                </template>
                <span v-else class="lb__who">
                  <span class="lb__name" :title="e.username">{{ e.username }}</span>
                  <CpuChip v-if="e.is_seed" class="lb__cpu" />
                  <span v-if="e.is_me" class="lb__you">{{ t('arena.board.you') }}</span>
                </span>
              </td>
              <td class="lb__c-score">
                <span v-if="masked || e._ph || e.score == null" class="lb__bar lb__bar--score"></span>
                <span v-else class="lb__score arena-tnum">{{ num(e.score) }}</span>
              </td>
              <td v-if="canReport && !masked" class="lb__c-act">
                <button
                  v-if="reportable(e)"
                  type="button"
                  class="lb__report"
                  :aria-label="t('arena.board.reportUsernameOf', { name: e.username })"
                  :title="t('arena.board.reportUsername')"
                  @click="emit('report', { id: e.player_id, name: e.username })"
                >
                  <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                    <path d="M3.5 14V2.5M3.5 3h8l-1.6 2.8L11.5 8.5h-8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" />
                  </svg>
                </button>
              </td>
            </tr>
          </tbody>
        </table>

        <div v-if="masked" class="lb__lock">
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <rect x="5" y="10.5" width="14" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="1.8" />
            <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="currentColor" stroke-width="1.8" />
          </svg>
          <p class="lb__lock-title">{{ t('arena.board.lockedTitle') }}</p>
          <p v-if="!compact" class="lb__lock-body">{{ t('arena.board.lockedBody') }}</p>
          <SignInCta class="arena-btn--sm" :redirect="signInRedirect" />
        </div>
      </div>

      <p v-if="!loading && !masked && board && !entries.length" class="lb__empty">{{ t('arena.board.empty') }}</p>
      <p v-if="board && !masked && !compact" class="lb__me">
        {{ board.me && board.me.rank ? t('arena.board.me', { rank: board.me.rank }) : t('arena.board.meNone') }}
      </p>
    </template>
  </div>
</template>

<style scoped>
.lb { position: relative; }
.lb__frame { position: relative; }
.lb__table {
  width: 100%;
  table-layout: fixed; /* lets the name column shrink and ellipsise instead of wrapping */
  border-collapse: separate;
  border-spacing: 0 4px;
  font-family: var(--font-body);
}
.lb__table th {
  padding: 0 10px 4px;
  font-size: 12px;
  font-weight: 700;
  color: var(--color-text-secondary);
  text-align: left;
}
.lb__table td {
  padding: 0 10px;
  height: 48px;
  background: color-mix(in srgb, var(--color-text) 4%, var(--color-surface));
  color: var(--color-text);
  font-size: 16px;
  white-space: nowrap;
}
.lb--compact .lb__table td { height: 42px; font-size: 15px; }
.lb__table td:first-child { border-radius: 8px 0 0 8px; }
.lb__table td:last-child { border-radius: 0 8px 8px 0; }
.lb__c-rank { width: 56px; }
.lb__c-name { overflow: hidden; }
.lb__c-score { text-align: right !important; width: 6em; }
.lb__c-act { width: 44px; text-align: right; padding-left: 0 !important; padding-right: 4px !important; }
.lb--compact .lb__c-rank { width: 50px; }
.lb--compact .lb__c-score { width: 5em; }

/* Rank as a broadcast tab with a slanted edge. */
.lb__rank {
  display: inline-grid;
  place-items: center;
  min-width: 34px;
  height: 28px;
  padding: 0 8px 0 6px;
  font-family: var(--font-heading);
  font-weight: 800;
  font-size: 15px;
  color: var(--arena-on-night);
  background: var(--arena-night);
  clip-path: polygon(0 0, 100% 0, calc(100% - 7px) 100%, 0 100%);
}
.lb__row.is-top .lb__rank { background: var(--arena-light); color: var(--arena-on-light); }
.lb__row.is-me td { background: color-mix(in srgb, var(--arena-light) 16%, var(--color-surface)); }
.lb__row.is-me td:first-child { box-shadow: inset 4px 0 0 var(--arena-light); }
.lb__row.is-seed .lb__name { color: var(--color-text-secondary); }

/* One line per row: the name takes what is left and ellipsises; chips never shrink. */
.lb__who { display: flex; align-items: center; gap: 8px; min-width: 0; max-width: 100%; }
.lb__name { min-width: 0; font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.lb__cpu { flex: 0 0 auto; color: var(--color-text-secondary); }
/* Phones: narrower rank/score/flag columns and a text-only CPU chip, so two-word names fit. */
@media (max-width: 420px) {
  .lb__c-rank, .lb--compact .lb__c-rank { width: 42px; }
  .lb__c-score, .lb--compact .lb__c-score { width: 4.2em; }
  .lb__c-act { width: 28px; }
  .lb__who { gap: 6px; }
  .lb__cpu :deep(svg) { display: none; }
  .lb__cpu { padding-left: 5px; }
}
.lb__you {
  flex: 0 0 auto;
  font-size: 12px;
  font-weight: 800;
  color: var(--color-text);
  padding: 1px 6px;
  border-radius: 4px;
  background: color-mix(in srgb, var(--arena-light) 40%, transparent);
}
.lb__score { font-family: var(--font-heading); font-weight: 800; font-size: 18px; }

.lb__bar {
  display: inline-block;
  height: 10px;
  border-radius: 5px;
  background: color-mix(in srgb, var(--color-text) 22%, transparent);
  vertical-align: middle;
}
.lb__bar--score { width: 48px; max-width: 100%; }
.lb__blur { filter: blur(5px); user-select: none; pointer-events: none; }

.lb__lock {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 16px;
  text-align: center;
  color: var(--color-text);
  background: color-mix(in srgb, var(--color-surface) 35%, transparent);
  border-radius: 10px;
}
.lb__lock-title { margin: 0; font-family: var(--font-heading); font-weight: 800; font-size: 18px; }
.lb__lock-body { margin: 0; font-size: 14px; color: var(--color-text-secondary); max-width: 32ch; }

.lb__report {
  display: inline-grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--color-text-secondary);
  cursor: pointer;
}
.lb__report:hover { color: var(--arena-bad); background: color-mix(in srgb, var(--arena-bad) 10%, transparent); }

.lb__state, .lb__empty, .lb__me { font-size: 15px; color: var(--color-text-secondary); }
.lb__state { display: grid; gap: 12px; justify-items: start; padding: 16px 0; }
.lb__me { margin: 10px 2px 0; font-weight: 700; color: var(--color-text); }
</style>
