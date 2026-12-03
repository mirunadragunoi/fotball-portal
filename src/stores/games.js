import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import { PRODUCT_TYPES, GAME_PRODUCT_TYPES, isGameProductType } from '@/config/api'
import * as footballApi from '@/services/footballApi'
import { mapProductToGame } from '@/utils/productMapper'
import { useAuthStore } from '@/stores/auth'

export const useGamesStore = defineStore('games', () => {
  const all = ref([])
  const loading = ref(false)
  const error = ref(null)
  const loaded = ref(false)
  const selectedPlatform = ref('all')
  const selectedCategory = ref('all')
  const sortBy = ref('rating')
  const selectedGame = ref(null)

  const platforms = ['all', 'html5', 'android']

  const categories = computed(() => {
    const cats = [...new Set(all.value.map((g) => g.category).filter(Boolean))]
    return ['all', ...cats]
  })

  // Games per real platform. Android support stays in the code even when the
  // catalogue has none (since the HTML5 v1.2 swap the API returns 0 Android).
  const platformCounts = computed(() => ({
    html5:   all.value.filter((g) => g.productType === PRODUCT_TYPES.html).length,
    android: all.value.filter((g) => g.productType === PRODUCT_TYPES.android).length,
  }))

  // Platforms that actually have games, in display order.
  const availablePlatforms = computed(() =>
    platforms.filter((p) => p !== 'all' && platformCounts.value[p] > 0)
  )

  function isValidPlatform(p) {
    return p === 'all' || availablePlatforms.value.includes(p)
  }

  function isValidCategory(c) {
    return c === 'all' || categories.value.includes(c)
  }

  // A selection that no longer exists in the data (e.g. 'android' kept in
  // state from an older catalogue) silently falls back to 'all'. Only once the
  // catalogue is loaded — an empty list must not wipe a valid choice.
  watch([availablePlatforms, categories, loaded], () => {
    if (!loaded.value) return
    if (!isValidPlatform(selectedPlatform.value)) selectedPlatform.value = 'all'
    if (!isValidCategory(selectedCategory.value)) selectedCategory.value = 'all'
  })

  const filtered = computed(() => {
    let list = all.value

    if (selectedPlatform.value === 'html5') {
      list = list.filter((g) => g.productType === PRODUCT_TYPES.html)
    } else if (selectedPlatform.value === 'android') {
      list = list.filter((g) => g.productType === PRODUCT_TYPES.android)
    }

    if (selectedCategory.value !== 'all') {
      list = list.filter((g) => g.category === selectedCategory.value)
    }

    return [...list].sort((a, b) => {
      if (sortBy.value === 'plays') {
        return parseFloat(String(b.plays).replace(/[^\d.]/g, '')) - parseFloat(String(a.plays).replace(/[^\d.]/g, ''))
      }
      if (sortBy.value === 'rating') {
        return b.rating - a.rating
      }
      if (sortBy.value === 'alpha') {
        return a.title.localeCompare(b.title)
      }
      if (sortBy.value === 'newest') {
        return new Date(b.releaseDate || 0) - new Date(a.releaseDate || 0)
      }
      return 0
    })
  })

  const featured = computed(() => {
    const flagged = all.value.filter((g) => g.featured)
    return (flagged.length ? flagged : all.value).slice(0, 6)
  })

  function getBySlug(slug) {
    return all.value.find((g) => g.slug === slug || g.id === String(slug)) || null
  }

  function getById(id) {
    return all.value.find((g) => g.id === String(id)) || null
  }

  async function loadGames(force = false) {
    if (loaded.value && !force) return { ok: true }
    const auth = useAuthStore()
    auth.hydrate()
    const creds = auth.getAuthQuery()
    if (!creds) {
      error.value = 'Not authenticated'
      return { ok: false }
    }

    loading.value = true
    error.value = null
    try {
      const results = await Promise.all(
        GAME_PRODUCT_TYPES.map((productType) =>
          footballApi.fetchProducts({
            accessCode: creds.accessCode,
            portalName: creds.portalName,
            productType,
          })
        )
      )
      const products = results.flat()
      all.value = products.map(mapProductToGame)
      loaded.value = true
      return { ok: true }
    } catch (err) {
      error.value = err.message || 'Failed to load games'
      all.value = []
      return { ok: false }
    } finally {
      loading.value = false
    }
  }

  async function ensureGame(id) {
    const key = String(id)
    let existing = getById(key)
    if (existing) return existing

    if (!loaded.value) await loadGames()
    existing = getById(key)
    if (existing) return existing

    const auth = useAuthStore()
    const creds = auth.getAuthQuery()
    if (!creds) return null

    try {
      const product = await footballApi.fetchProductById(key, creds)
      if (!isGameProductType(product?.type)) return null
      const game = mapProductToGame(product)
      const idx = all.value.findIndex((g) => g.id === game.id)
      if (idx >= 0) all.value[idx] = game
      else all.value.push(game)
      return game
    } catch {
      return null
    }
  }

  function setFilters({ platform, category, sort }) {
    if (platform !== undefined) {
      selectedPlatform.value = !loaded.value || isValidPlatform(platform) ? platform : 'all'
    }
    if (category !== undefined) {
      selectedCategory.value = !loaded.value || isValidCategory(category) ? category : 'all'
    }
    if (sort !== undefined) sortBy.value = sort
  }

  function resetFilters() {
    selectedPlatform.value = 'all'
    selectedCategory.value = 'all'
    sortBy.value = 'rating'
  }

  function clear() {
    all.value = []
    loaded.value = false
    error.value = null
  }

  return {
    all,
    filtered,
    featured,
    loading,
    error,
    loaded,
    selectedPlatform,
    selectedCategory,
    sortBy,
    selectedGame,
    platforms,
    platformCounts,
    availablePlatforms,
    categories,
    getBySlug,
    getById,
    loadGames,
    ensureGame,
    setFilters,
    resetFilters,
    clear,
  }
})
