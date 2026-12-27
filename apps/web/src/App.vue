<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { session, openLogin, isAdmin } from './session.js'
import LoginDialog from './components/LoginDialog.vue'

const route = useRoute()
const inAdmin = computed(() => route.path.startsWith('/admin'))
</script>

<template>
  <a class="skip" href="#conteudo">Ir para o conteúdo</a>
  <header class="ui-header">
    <div class="ui-container top-in">
      <RouterLink to="/" class="brand"><img src="/ticket.svg" alt="" width="30" height="30" />Ingressos</RouterLink>
      <nav v-if="inAdmin && isAdmin()" class="admin-nav" aria-label="Administração">
        <RouterLink to="/admin">Painel</RouterLink>
        <RouterLink to="/admin/eventos">Eventos</RouterLink>
        <RouterLink to="/admin/artistas">Artistas</RouterLink>
      </nav>
      <span v-if="session.user" class="user">Olá, {{ session.user.name }}</span>
      <button v-else-if="!inAdmin" class="signin" @click="openLogin()">Entrar</button>
    </div>
  </header>
  <main id="conteudo" class="ui-container"><RouterView :key="$route.path" /></main>
  <LoginDialog v-if="session.loginOpen" />
</template>
