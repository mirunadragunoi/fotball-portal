import { useAuthStore } from '@/stores/auth'
import { getBrandKey, getCountryKey } from '@/config/brand'
import { isSignupClosed } from '@/config/serviceNotices'

const PUBLIC_ROUTE_NAMES = new Set(['Home', 'Login', 'Signup'])

export function setupAuthGuard(router) {
  router.beforeEach((to) => {
    const auth = useAuthStore()
    auth.hydrate()

    const isPublic = PUBLIC_ROUTE_NAMES.has(to.name) || to.meta?.public === true

    // Discontinued market: the sign-up form is closed.
    if (to.name === 'Signup' && isSignupClosed(getBrandKey(), getCountryKey())) {
      return { name: 'Login' }
    }

    if (isPublic && (to.name === 'Login' || to.name === 'Signup') && auth.isAuthenticated) {
      const redirect = typeof to.query.redirect === 'string' ? to.query.redirect : '/'
      const safe =
        redirect.startsWith('/') &&
        !redirect.startsWith('//') &&
        redirect !== '/login' &&
        redirect !== '/signup'
          ? redirect
          : '/games'
      return { path: safe }
    }

    if (!isPublic && !auth.isAuthenticated) {
      return {
        name: 'Login',
        query: { redirect: to.fullPath },
      }
    }

    return true
  })
}
