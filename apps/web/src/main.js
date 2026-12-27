import { createApp } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import '@fontsource-variable/geist'
import './ui/tokens.css'
import './ui/components.css'
import './style.css'
import './admin/admin.css'
import App from './App.vue'
import HomeView from './views/HomeView.vue'
import EventView from './views/EventView.vue'
import { isAdmin } from './session.js'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: HomeView },
    { path: '/eventos/:slug', component: EventView },
    { path: '/admin/login', component: () => import('./admin/LoginView.vue') },
    { path: '/admin', component: () => import('./admin/DashboardView.vue') },
    { path: '/admin/eventos', component: () => import('./admin/EventsView.vue') },
    { path: '/admin/artistas', component: () => import('./admin/ArtistsView.vue') },
    { path: '/:rest(.*)', redirect: '/' },
  ],
  scrollBehavior: (to, from, saved) => (to.path === from.path ? {} : saved ?? { top: 0 }),
})

// Só muda a tela. Quem protege os dados é a API, que confere o cookie em cada pedido.
router.beforeEach((to) => {
  if (to.path.startsWith('/admin') && to.path !== '/admin/login' && !isAdmin()) return '/admin/login'
})

createApp(App).use(router).mount('#app')
