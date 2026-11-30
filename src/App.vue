<script setup>
import { onMounted } from 'vue'
import { getBrandKey } from '@/config/brand'
import { useBrandStore } from '@/stores/brand'
import { useAuthStore } from '@/stores/auth'
import { prefetchCatalog } from '@/composables/useCatalog'
import AppHeader from '@/components/layout/AppHeader.vue'
import AppFooter from '@/components/layout/AppFooter.vue'

const brandStore = useBrandStore()
const authStore = useAuthStore()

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
