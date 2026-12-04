import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { i18n } from './i18n/index.js'
import router from './router/index.js'
import App from './App.vue'
import './styles/main.scss'
import { getBrandKey, getBrandConfig } from './config/brand.js'

// Apply default brand to <html> before app mounts (prevents FOUC)
const brandKey = getBrandKey()
const brandConfig = getBrandConfig()
document.documentElement.setAttribute('data-brand', brandKey)
document.title = brandConfig.displayName || 'Football Portal'

const app = createApp(App)
const pinia = createPinia()

function start() {
  app.use(pinia)
  app.use(router)
  app.use(i18n)

  app.mount('#app')
}

// Arena (Phase 1a) — behind VITE_ARENA_ENABLED (default off). Vite inlines the
// flag, so with it off this branch and the whole src/arena tree are dropped.
// Routes must exist before app.use(router) starts the initial navigation.
if (import.meta.env.VITE_ARENA_ENABLED === 'true') {
  import('./arena/install.js')
    .then((m) => m.installArena(router))
    .catch((e) => console.error('[arena] install failed', e))
    .finally(start)
} else {
  start()
}
