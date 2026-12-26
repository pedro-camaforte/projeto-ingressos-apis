<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api } from '../api.js'
import { coverStyle, day, longDate, month, time } from '../format.js'

const route = useRoute()
const router = useRouter()
const events = ref([])
const loading = ref(true)
const error = ref('')
const search = ref(route.query.busca ?? '')
const city = ref(route.query.cidade ?? '')

const normalize = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
const cities = computed(() => [...new Set(events.value.map((event) => event.city))].sort())

const results = computed(() => {
  const words = normalize(search.value).split(/\s+/).filter(Boolean)
  const now = Date.now()
  const isPast = (event) => new Date(event.date) < now

  return events.value
    .filter((event) => !city.value || event.city === city.value)
    .filter((event) => words.every((word) => normalize(`${event.name} ${event.city}`).includes(word)))
    .sort((a, b) => isPast(a) - isPast(b) || new Date(a.date) - new Date(b.date))
})

async function load() {
  loading.value = true
  error.value = ''
  try {
    events.value = await api.listEvents()
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
}

function saveFilters() {
  router.replace({ query: { ...(search.value && { busca: search.value }), ...(city.value && { cidade: city.value }) } })
}

function pickCity(name) {
  city.value = name
  saveFilters()
}

function clear() {
  search.value = ''
  pickCity('')
}

onMounted(() => {
  document.title = 'Ingressos'
  load()
})
</script>

<template>
  <section class="hero">
    <h1>Qual é o próximo show?</h1>
    <form class="search" role="search" @submit.prevent="saveFilters">
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
      <label class="ui-sr" for="busca">Buscar evento ou cidade</label>
      <input id="busca" v-model="search" class="ui-input" type="search" placeholder="Evento ou cidade" autocomplete="off" @input="saveFilters" />
    </form>
    <div v-if="cities.length > 1" class="pills" role="group" aria-label="Filtrar por cidade">
      <button class="pill" :aria-pressed="!city" @click="pickCity('')">Todas as cidades</button>
      <button v-for="name in cities" :key="name" class="pill" :aria-pressed="city === name" @click="pickCity(name)">{{ name }}</button>
    </div>
  </section>

  <div v-if="loading" class="cards" aria-busy="true" aria-label="Carregando eventos">
    <div v-for="n in 6" :key="n" class="ui-skeleton card-skeleton" />
  </div>

  <div v-else-if="error" class="empty" role="alert">
    <h2>Não foi possível carregar os eventos</h2>
    <p>{{ error }}</p>
    <button class="ui-btn outline" @click="load">Tentar de novo</button>
  </div>

  <div v-else-if="!results.length" class="empty">
    <h2>Nenhum evento encontrado</h2>
    <template v-if="events.length">
      <p>Tente outro nome ou outra cidade.</p>
      <button class="ui-btn outline" @click="clear">Limpar busca</button>
    </template>
  </div>

  <template v-else>
    <p class="ui-sr" aria-live="polite">{{ results.length }} eventos</p>
    <ul class="cards">
      <li v-for="event in results" :key="event.id">
        <RouterLink :to="`/eventos/${event.slug}`" class="ui-choice event-card">
          <div class="cover" :style="coverStyle(event.slug)">
            <span class="date"><b>{{ day(event.date) }}</b>{{ month(event.date) }}</span>
          </div>
          <div class="card-body">
            <h2>{{ event.name }}</h2>
            <p>{{ longDate(event.date) }}, {{ time(event.date) }}</p>
            <p>{{ event.city }}</p>
            <span v-if="!event.venueId" class="ui-badge">Vendas em breve</span>
          </div>
        </RouterLink>
      </li>
    </ul>
  </template>
</template>
