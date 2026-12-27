<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { isAdmin, login } from '../session.js'

const router = useRouter()
const email = ref('')
const password = ref('')
const error = ref('')
const loading = ref(false)

document.title = 'Administração · Ingressos'

async function submit() {
  error.value = ''
  loading.value = true

  try {
    await login(email.value, password.value)
    if (isAdmin()) return router.push('/admin')
    error.value = 'Esta conta não é de administração.'
  } catch (err) {
    error.value = err.status === 401 ? 'E-mail ou senha incorretos.' : err.message
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <form class="ui-card admin-login" @submit.prevent="submit">
    <div>
      <h1>Administração</h1>
      <p class="ui-hint">Entre para cuidar dos eventos e acompanhar as vendas.</p>
    </div>
    <div><label class="ui-label" for="email">E-mail</label><input id="email" v-model="email" class="ui-input" type="email" autocomplete="username" required autofocus /></div>
    <div><label class="ui-label" for="senha">Senha</label><input id="senha" v-model="password" class="ui-input" type="password" autocomplete="current-password" required /></div>
    <p v-if="error" class="ui-error" role="alert">{{ error }}</p>
    <button class="ui-btn block" :disabled="loading">{{ loading ? 'Entrando…' : 'Entrar' }}</button>
  </form>
</template>
