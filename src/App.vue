<script setup>
import { onMounted, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { getBrandKey } from '@/config/brand'
import { useBrandStore } from '@/stores/brand'
import { useAuthStore } from '@/stores/auth'
import { prefetchCatalog } from '@/composables/useCatalog'
import { useGamesStore } from '@/stores/games'
import { useVideosStore } from '@/stores/videos'
import AppHeader from '@/components/layout/AppHeader.vue'
import AppFooter from '@/components/layout/AppFooter.vue'

const brandStore = useBrandStore()
const authStore = useAuthStore()

// Game/video titles and descriptions come translated from the backend in the
// requested language (getLanguage follows the UI language), so a language
// switch reloads the catalogue (IQ ar/en, GB en/ro).
const { locale } = useI18n()
watch(locale, () => {
  if (!authStore.isAuthenticated) return
  useGamesStore().loadGames(true).catch(() => {})
  useVideosStore().loadVideos(true).catch(() => {})
})

onMounted(() => {
  brandStore.loadBrand(getBrandKey())
  authStore.hydrate()
  if (authStore.isAuthenticated) {
    prefetchCatalog().catch(() => {})
  }
})
</script>

<template>
  <div id="app-root">
    <AppHeader />
    <RouterView v-slot="{ Component }">
      <Transition name="page" mode="out-in">
        <component :is="Component" :key="$route.path" />
      </Transition>
    </RouterView>
    <!-- Rendered on every page, auth pages included: the footer carries the
         operator identification, price and cancellation info (operatorInfo.js). -->
    <AppFooter />
  </div>
</template>

<style>
.page-enter-active,
.page-leave-active {
  transition: opacity 0.15s ease, transform 0.15s ease;
}

.page-enter-from {
  opacity: 0;
  transform: translateY(6px);
}

.page-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

#app-root {
  display: flex;
  flex-direction: column;
  min-height: 100dvh;
}
</style>
