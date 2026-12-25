import { createRouter, createWebHistory } from 'vue-router'
import { routes } from './routes'
import { useAuthStore } from '@/stores/auth'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

router.beforeEach(async (to, _from, next) => {
  const authStore = useAuthStore()

  // Ensure auth is initialized before checking meta
  if (authStore.loading) {
    try {
      await authStore.initialize()
    } catch (error) {
      console.error('Auth initialization failed:', error)
    }
  }

  const requiresAuth = to.matched.some((record) => record.meta.requiresAuth)
  const guestOnly = to.matched.some((record) => record.meta.guestOnly)
  const hasAccess = Boolean(authStore.session || authStore.isGuest)

  if (requiresAuth && !hasAccess) {
    next({ name: 'login', query: to.query, hash: to.hash })
  } else if (guestOnly && authStore.session) {
    next({ name: 'dashboard' })
  } else {
    next()
  }
})

export default router
