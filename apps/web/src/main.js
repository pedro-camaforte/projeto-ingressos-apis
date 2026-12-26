import { createApp } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import '@fontsource-variable/geist'
import './ui/tokens.css'
import './ui/components.css'
import './style.css'
import App from './App.vue'
import HomeView from './views/HomeView.vue'
import EventView from './views/EventView.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: HomeView },
    { path: '/eventos/:slug', component: EventView },
    { path: '/:rest(.*)', redirect: '/' },
  ],
  scrollBehavior: (to, from, saved) => (to.path === from.path ? {} : saved ?? { top: 0 }),
})

createApp(App).use(router).mount('#app')
