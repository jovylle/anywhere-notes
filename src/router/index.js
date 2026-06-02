import { createRouter, createWebHistory } from 'vue-router'
import { getToken } from '../api/client.js'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/login',
      name: 'login',
      component: () => import('../views/LoginView.vue'),
      meta: { guest: true },
    },
    {
      path: '/',
      name: 'notes',
      component: () => import('../views/NotesView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/:slug',
      name: 'slug-note',
      component: () => import('../views/SlugNoteView.vue'),
      meta: { public: true },
    },
  ],
})

const RESERVED = new Set(['login'])

router.beforeEach((to) => {
  const token = getToken()
  if (to.meta.requiresAuth && !token) {
    return { name: 'login' }
  }
  if (to.meta.guest && token) {
    const redirect = to.query.redirect
    if (typeof redirect === 'string' && redirect.startsWith('/')) {
      return redirect
    }
    return { name: 'notes' }
  }
  if (to.name === 'slug-note' && RESERVED.has(to.params.slug)) {
    return { name: 'notes' }
  }
  return true
})

export default router
