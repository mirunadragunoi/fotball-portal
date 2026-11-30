import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { getNews } from '@/services/newsApi'

export const useNewsStore = defineStore('news', () => {
  const articles    = ref([])
  const total       = ref(0)
  const page        = ref(1)
  // 40, not 20: newsApi drops every non-football article (often more than half
  // of a general-sport feed), so ask for more to keep a usable page.
  const limit       = ref(40)
  const hasMore     = ref(false)
  const loading     = ref(false)
  const error       = ref(null)
  const lastFetched = ref(null)
  const sourceFilter = ref(null)   // null = all, 'bbc' | 'sky' | 'espn'
  const language = ref(null)       // null = all feed languages; else 'en'|'ro'|'pl'|'sk'|'cs'
  // Whether this portal has news at all — drives the News nav entry and the
  // homepage widget. 'unknown' until the first default (all-languages, page 1)
  // response; the section stays hidden until it is confirmed 'available'.
  const availability = ref('unknown') // 'unknown' | 'available' | 'empty'
  const newsAvailable = computed(() => availability.value === 'available')
  let availabilityPromise = null

  const authStore = useAuthStore()
  const creds = computed(() => authStore.getAuthQuery() || {})

  const featuredArticles = computed(() =>
    articles.value.filter(a => a.image).slice(0, 5)
  )

  const filteredArticles = computed(() => {
    if (!sourceFilter.value) return articles.value
    return articles.value.filter(a => a.source?.slug === sourceFilter.value)
  })

  const sources = computed(() => {
    const map = new Map()
    articles.value.forEach(a => {
      if (a.source?.slug && !map.has(a.source.slug)) {
        map.set(a.source.slug, a.source.name)
      }
    })
    return [...map.entries()].map(([slug, name]) => ({ slug, name }))
  })

  async function fetchNews(options = {}) {
    loading.value = true
    error.value = null
    try {
      const result = await getNews(creds.value, {
        limit: limit.value,
        page: options.page || 1,
        langs: language.value || undefined,
      })

      if ((options.page || 1) > 1) {
        articles.value = [...articles.value, ...result.articles]
      } else {
        articles.value = result.articles
      }
      // Only the default view (no language filter, first page) decides whether
      // the portal has news: a single language with no feed must not hide the
      // section. Backend `empty: true` hides it; so does a first page left with
      // nothing after the football-only filter in newsApi.
      if (!language.value && (options.page || 1) === 1) {
        availability.value = result.empty || result.articles.length === 0 ? 'empty' : 'available'
      }
      total.value    = result.total
      page.value     = result.page
      hasMore.value  = result.hasMore
      lastFetched.value = new Date()
    } catch (e) {
      error.value = e?.message || 'load'
    } finally {
      loading.value = false
    }
  }

  // One shared check for the header + homepage. Uses the default view so it
  // agrees with the rule in fetchNews. Never throws.
  function checkAvailability() {
    if (availability.value !== 'unknown') return Promise.resolve(newsAvailable.value)
    if (!availabilityPromise) {
      availabilityPromise = getNews(creds.value, { limit: limit.value, page: 1 })
        .then((result) => {
          availability.value = result.empty || result.articles.length === 0 ? 'empty' : 'available'
          // Seed the list for the widget if nothing else has loaded yet.
          if (!articles.value.length && !language.value && availability.value === 'available') {
            articles.value = result.articles
            total.value = result.total
            page.value = result.page
            hasMore.value = result.hasMore
            lastFetched.value = new Date()
          }
          return newsAvailable.value
        })
        .catch(() => {
          // Network/API failure: keep the section hidden, allow a later retry.
          availabilityPromise = null
          return false
        })
    }
    return availabilityPromise
  }

  async function loadMore() {
    if (!hasMore.value || loading.value) return
    await fetchNews({ page: page.value + 1 })
  }

  function setSource(slug) {
    sourceFilter.value = slug || null
  }

  // Switching feed language re-queries the backend (server-side filter + fetch).
  async function setLanguage(lang) {
    const next = lang || null
    if (next === language.value) return
    language.value = next
    sourceFilter.value = null
    await fetchNews({ page: 1 })
  }

  return {
    articles,
    featuredArticles,
    filteredArticles,
    sources,
    total,
    page,
    limit,
    hasMore,
    loading,
    error,
    lastFetched,
    sourceFilter,
    language,
    availability,
    newsAvailable,
    checkAvailability,
    fetchNews,
    loadMore,
    setSource,
    setLanguage,
  }
})
