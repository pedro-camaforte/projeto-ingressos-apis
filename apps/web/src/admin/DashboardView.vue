<script setup>
import { computed, onMounted, onUnmounted, ref, shallowRef } from 'vue'
import { adminApi } from '../api.js'
import { useAdminErrors } from './useAdmin.js'

const panel = shallowRef(null)
const connected = ref(false)
const onError = useAdminErrors()
let source

const seconds = computed(() => panel.value?.seconds ?? [])
const last = computed(() => seconds.value.at(-1) ?? { accepted: 0, refused: 0 })
const sum = (field) => seconds.value.reduce((total, second) => total + second[field], 0)
const accepted = computed(() => sum('accepted'))
const refused = computed(() => sum('refused'))
const scale = computed(() => Math.max(20, ...seconds.value.map((second) => second.accepted + second.refused)))
const height = (clicks) => `${(clicks / scale.value) * 100}%`

const number = new Intl.NumberFormat('pt-BR')
const clock = (iso) => new Date(iso).toLocaleTimeString('pt-BR')
const isBlocked = (visitorId) => panel.value.blocked.some((block) => block.visitorId === visitorId)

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
    <div class="ui-card stat"><span>Cliques por segundo</span><b class="num">{{ number.format(last.accepted) }}</b></div>
    <div class="ui-card stat"><span>Aceitos no último minuto</span><b class="num">{{ number.format(accepted) }}</b></div>
    <div class="ui-card stat"><span>Recusados no último minuto</span><b class="num" :class="{ bad: refused }">{{ number.format(refused) }}</b></div>
  </div>

  <section class="ui-card panel chart-card">
    <div class="row-between">
      <h2>Último minuto</h2>
      <ul class="chart-legend"><li><i class="bar-ok" />Aceitos</li><li><i class="bar-bad" />Recusados pelo antibot</li></ul>
    </div>
    <div class="chart" role="img" :aria-label="`Último minuto: ${accepted} cliques aceitos e ${refused} recusados`">
      <span class="chart-max num">{{ number.format(scale) }}/s</span>
      <div v-for="(second, i) in seconds" :key="i" class="chart-col">
        <i class="bar-bad" :style="{ height: height(second.refused) }" />
        <i class="bar-ok" :style="{ height: height(second.accepted) }" />
      </div>
    </div>
    <div class="row-between ui-hint"><span>há 60 s</span><span>agora</span></div>
  </section>

  <div class="admin-cols">
    <section class="ui-card panel">
      <h2>Quem mais clica <small>últimos 5 s</small></h2>
      <p v-if="!panel?.mostActive.length" class="ui-hint">Nenhum clique agora.</p>
      <ul v-else class="rank">
        <li v-for="{ visitorId, clicks } in panel.mostActive" :key="visitorId">
          <span>{{ visitorId }}</span>
          <span v-if="isBlocked(visitorId)" class="ui-badge amber">Bloqueado</span>
          <b class="num">{{ clicks }}</b>
        </li>
      </ul>
    </section>
    <section class="ui-card panel">
      <h2>Bloqueados pelo antibot <small>mais recentes</small></h2>
      <p v-if="!panel?.blocked.length" class="ui-hint">Nenhum visitante bloqueado.</p>
      <ul v-else class="rank" aria-live="polite">
        <li v-for="{ visitorId, at } in panel.blocked" :key="visitorId" class="ui-up"><span>{{ visitorId }}</span><span class="num">{{ clock(at) }}</span></li>
      </ul>
    </section>
  </div>
</template>
