<script setup>
import { onMounted, ref } from 'vue'
import { login, session } from '../session.js'

const dialog = ref(null)
const email = ref('')
const password = ref('')
const error = ref('')
const loading = ref(false)

onMounted(() => dialog.value.showModal())

function close() {
  session.loginOpen = false
  session.afterLogin = null
}

async function submit() {
  error.value = ''
  loading.value = true

  try {
    await login(email.value, password.value)
    const next = session.afterLogin
    close()
    next?.()
  } catch (err) {
    error.value = err.status === 401 ? 'E-mail ou senha incorretos.' : err.message
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <dialog ref="dialog" class="dialog" aria-labelledby="login-title" @close="close" @click.self="dialog.close()">
    <form class="dialog-in" @submit.prevent="submit">
      <div class="row-between">
        <h2 id="login-title">{{ session.afterLogin ? 'Falta pouco' : 'Entrar' }}</h2>
        <button type="button" class="ui-icon-btn" aria-label="Fechar" @click="dialog.close()">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
      </div>
      <p v-if="session.afterLogin" class="lead">Para prosseguir com a compra, faça login. Seus assentos continuam selecionados.</p>
      <div><label class="ui-label" for="email">E-mail</label><input id="email" v-model="email" class="ui-input" type="email" autocomplete="username" required autofocus /></div>
      <div><label class="ui-label" for="senha">Senha</label><input id="senha" v-model="password" class="ui-input" type="password" autocomplete="current-password" required /></div>
      <p v-if="error" class="ui-error" role="alert">{{ error }}</p>
      <button class="ui-btn block" :disabled="loading">
        {{ loading ? 'Entrando…' : session.afterLogin ? 'Entrar e concluir a compra' : 'Entrar' }}
      </button>
    </form>
  </dialog>
</template>
