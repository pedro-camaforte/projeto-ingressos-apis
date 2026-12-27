<script setup>
import { computed, onMounted, onUnmounted, ref, shallowRef } from 'vue'
import { adminApi } from '../api.js'
import { useAdminErrors } from './useAdmin.js'

const panel = shallowRef(null)
const connected = ref(false)
const onError = useAdminErrors()
let source

const seconds = computed(() => panel.value?.seconds ?? [])
const total = computed(() => seconds.value.reduce((sum, clicks) => sum + clicks, 0))
const blocked = computed(() => panel.value?.blocked ?? [])
const scale = computed(() => Math.max(20, ...seconds.value))
const height = (clicks) => `${(clicks / scale.value) * 100}%`
const number = new Intl.NumberFormat('pt-BR')

const error = ref('')
const unblocking = ref('')

async function unblock(user) {
  error.value = ''
  unblocking.value = user.id
  try {
    await adminApi.updateUserStatus(user.id, 'active') // a próxima foto do painel já vem sem ele
  } catch (err) {
    error.value = onError(err)
  } finally {
    unblocking.value = ''
  }
}

onMounted(async () => {
  document.title = 'Painel · Ingressos'

  // O EventSource não diz o status do erro: um pedido comum confere antes se o login vale
  try {
    await adminApi.listEvents(1)
  } catch (err) {
    onError(err)
    if (err.status) return
  }

  // Conexão aberta com a API, uma foto do painel por segundo. Se cair, o navegador reconecta sozinho.
  source = new EventSource('/api/admin/clicks/live')
  source.onmessage = ({ data }) => {
    panel.value = JSON.parse(data)
    connected.value = true
  }
  source.onerror = () => (connected.value = false)
})

onUnmounted(() => source?.close())
</script>

<template>
  <div class="admin-head">
    <h1>Cliques ao vivo</h1>
    <span class="ui-badge" :class="connected ? 'ok' : 'amber'" role="status"><i class="live-dot" />{{ connected ? 'Ao vivo' : 'Conectando…' }}</span>
  </div>

  <div class="stats">
    <div class="ui-card stat"><span>Cliques por segundo</span><b class="num">{{ number.format(seconds.at(-1) ?? 0) }}</b></div>
    <div class="ui-card stat"><span>Cliques no último minuto</span><b class="num">{{ number.format(total) }}</b></div>
    <div class="ui-card stat"><span>Contas bloqueadas</span><b class="num" :class="{ bad: blocked.length }">{{ number.format(blocked.length) }}</b></div>
  </div>

  <section class="ui-card panel chart-card">
    <h2>Último minuto</h2>
    <div class="chart" role="img" :aria-label="`${total} cliques no último minuto`">
      <span class="chart-max num">{{ number.format(scale) }}/s</span>
      <div v-for="(clicks, i) in seconds" :key="i" class="chart-col">
        <i class="bar-ok" :style="{ height: height(clicks) }" />
      </div>
    </div>
    <div class="row-between ui-hint"><span>há 60 s</span><span>agora</span></div>
  </section>

  <div class="admin-cols">
    <section class="ui-card panel">
      <h2>Quem mais clica <small>últimos 5 s</small></h2>
      <p v-if="!panel?.mostActive.length" class="ui-hint">Nenhum clique agora.</p>
      <ul v-else class="rank">
        <li v-for="user in panel.mostActive" :key="user.id">
          <span>{{ user.name }}</span>
          <span v-if="user.status === 'blocked'" class="ui-badge amber">Bloqueado</span>
          <b class="num">{{ number.format(user.clicks) }}</b>
        </li>
      </ul>
    </section>
    <section class="ui-card panel">
      <h2>Contas bloqueadas <small>não compram</small></h2>
      <p v-if="!blocked.length" class="ui-hint">Nenhuma conta bloqueada.</p>
      <ul v-else class="rank" aria-live="polite">
        <li v-for="user in blocked" :key="user.id" class="ui-up">
          <span>{{ user.name }}<br /><small class="ui-hint">{{ user.email }}</small></span>
          <button class="ui-btn outline" :disabled="unblocking === user.id" @click="unblock(user)">Desbloquear</button>
        </li>
      </ul>
      <p v-if="error" class="ui-error" role="alert">{{ error }}</p>
    </section>
  </div>
</template>
