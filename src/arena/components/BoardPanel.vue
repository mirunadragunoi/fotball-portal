<script setup>
import { ref, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import PeriodTabs from './PeriodTabs.vue'
import ArenaLeaderboard from './ArenaLeaderboard.vue'
import ReportDialog from './ReportDialog.vue'
import { useLeaderboard } from '../composables/useLeaderboard'
import { useArenaSessionStore } from '../stores/arenaSession'

const props = defineProps({
  game: { type: String, required: true },
  limit: { type: Number, default: 10 },
  showTitle: { type: Boolean, default: true },
})
const { t } = useI18n()
const session = useArenaSessionStore()
const { board, loading, error, period, load } = useLeaderboard(props.game, { period: 'week', limit: props.limit })
const reportTarget = ref(null)
onMounted(load)
defineExpose({ reload: load })
</script>

<template>
  <section class="bpanel" role="region" :aria-label="t('arena.board.region', { game: t(`arena.games.${game}.name`) })">
    <div class="bpanel__head">
      <h3 v-if="showTitle" class="bpanel__title">{{ t(`arena.games.${game}.name`) }}</h3>
      <PeriodTabs v-model="period" :id-prefix="`bp-${game}`" />
    </div>
    <ArenaLeaderboard
      :game="game"
      :board="board"
      :loading="loading"
      :error="error"
      :placeholder-rows="limit"
      :can-report="session.isLoggedIn"
      @retry="load"
      @report="reportTarget = $event"
    />
    <ReportDialog :target="reportTarget" context="leaderboard" @close="reportTarget = null" />
  </section>
</template>

<style scoped>
.bpanel { display: grid; gap: 12px; }
.bpanel__head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; }
.bpanel__title { margin: 0; font-family: var(--font-heading); font-size: 22px; font-weight: 800; }
</style>
