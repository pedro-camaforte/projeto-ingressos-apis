<script setup>
import { session, openLogin } from './session.js'
import LoginDialog from './components/LoginDialog.vue'
</script>

<template>
  <a class="skip" href="#conteudo">Ir para o conteúdo</a>
  <header class="ui-header">
    <div class="ui-container top-in">
      <RouterLink to="/" class="brand"><img src="/ticket.svg" alt="" width="30" height="30" />Ingressos</RouterLink>
      <span v-if="session.user" class="user">Olá, {{ session.user.name }}</span>
      <button v-else class="signin" @click="openLogin()">Entrar</button>
    </div>
  </header>
  <main id="conteudo" class="ui-container"><RouterView :key="$route.path" /></main>
  <LoginDialog v-if="session.loginOpen" />
</template>
