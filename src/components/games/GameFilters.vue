<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import FilterBar from '@/components/shared/FilterBar.vue'
import { useGamesStore } from '@/stores/games'

const { t } = useI18n()
const store = useGamesStore()

const categoryColors = {
  Action:   '#E53935',
  Skill:    '#2979FF',
  Strategy: '#00C853',
  Arcade:   '#FFC400',
  Card:     '#7C4DFF',
}

const PLATFORM_LABEL_KEYS = { html5: 'games.filterHtml5', android: 'games.filterAndroid' }

// Data-driven: a platform with 0 games is never offered ("Android (0)"), and
// with a single real platform there is nothing to choose — the bar is hidden
// (FilterBar skips an empty list).
const platformOptions = computed(() => {
  const available = store.availablePlatforms
  if (available.length <= 1) return []
  return [
    { value: 'all', label: t('games.filterAll'), count: store.all.length },
    ...available.map(p => ({ value: p, label: t(PLATFORM_LABEL_KEYS[p]), count: store.platformCounts[p] })),
  ]
})

// Hidden when there is a single category besides "all" (e.g. only "HTML5").
const categoryOptions = computed(() => {
  if (store.categories.length <= 2) return []
  return store.categories.map(c => ({
    value: c,
    label: c === 'all' ? t('games.filterAll') : c,
    color: c === 'all' ? null : categoryColors[c] || null,
  }))
})

const sortOptions = [
  { value: 'rating',  label: t('games.sortRating') },
  { value: 'alpha',   label: t('games.sortAlpha') },
  { value: 'newest',  label: t('games.sortNewest') },
]

function handlePlatform(val) { store.setFilters({ platform: val }) }
function handleCategory(val) { store.setFilters({ category: val }) }
function handleSort(val)     { store.setFilters({ sort: val }) }
</script>

<template>
  <div class="game-filters">
    <FilterBar
      :platform-options="platformOptions"
      :category-options="categoryOptions"
      :sort-options="sortOptions"
      :active-platform="store.selectedPlatform"
      :active-category="store.selectedCategory"
      :active-sort="store.sortBy"
      @platform="handlePlatform"
      @category="handleCategory"
      @sort="handleSort"
    />
  </div>
</template>

<style scoped>
.game-filters {
  position: sticky;
  top: var(--header-height);
  z-index: 40;
  padding: 20px var(--content-padding);
  background: color-mix(in srgb, var(--color-bg) 85%, transparent);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  border-bottom: 1px solid var(--color-line);
}

@media (max-width: 767px) {
  .game-filters {
    padding: 12px 16px;
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
  }
}
</style>
