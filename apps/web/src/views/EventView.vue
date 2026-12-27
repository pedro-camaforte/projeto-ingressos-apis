<script setup>
import { computed, nextTick, onMounted, ref, shallowRef } from 'vue'
import { useRoute } from 'vue-router'
import { api } from '../api.js'
import { coverStyle, longDate, money, shortDate, time } from '../format.js'
import { forgetUser, openLogin, session } from '../session.js'
import { visitorId } from '../visitor.js'
import { useCountUp } from '../countUp.js'
import SectorMap from '../components/SectorMap.vue'
import SeatGrid from '../components/SeatGrid.vue'

const MAX_SEATS = 6
const { slug } = useRoute().params

const event = ref(null)
const sectors = ref([])
const seatMap = shallowRef(null) // até 10.000 assentos: não precisa ser reativo por dentro
const loading = ref(true)
const loadError = ref(null)

const activeSector = ref('')
const seatsPanel = ref(null)
const selected = ref([])
const sold = ref(new Set())
const notice = ref('')
const buying = ref(false)
const purchase = ref(null)
const doneTitle = ref(null)

const seatsBySector = computed(() => {
  const groups = new Map()
  for (const seat of seatMap.value?.seats ?? []) {
    if (!groups.has(seat.sector)) groups.set(seat.sector, [])
    groups.get(seat.sector).push(seat)
  }
  return groups
})
const onSale = computed(() => sectors.value.filter(({ name }) => seatsBySector.value.has(name)))
const selectedIds = computed(() => new Set(selected.value.map(({ id }) => id)))
const priceOf = (seat) => onSale.value.find(({ name }) => name === seat.sector).price
const total = computed(() => selected.value.reduce((sum, seat) => sum + priceOf(seat), 0))
const shownTotal = useCountUp(total)

// O carrinho agrupado por setor: é também o formato que a API recebe
const groups = computed(() => onSale.value
  .map((sector) => ({ ...sector, seats: selected.value.filter((seat) => seat.sector === sector.name) }))
  .filter(({ seats }) => seats.length))
const counts = computed(() => Object.fromEntries(groups.value.map(({ name, seats }) => [name, seats.length])))
const buyLabel = computed(() => {
  if (buying.value) return 'Comprando…'
  if (!selected.value.length) return 'Escolha os assentos'
  return selected.value.length === 1 ? 'Comprar 1 ingresso' : `Comprar ${selected.value.length} ingressos`
})

async function load() {
  loading.value = true
  loadError.value = null

  try {
    event.value = await api.findEvent(slug)
    document.title = `${event.value.name} · Ingressos`

    if (event.value.venueId) {
      [sectors.value, seatMap.value] = await Promise.all([api.listSectors(slug), api.findSeatMap(slug)])
      activeSector.value = onSale.value[0]?.name ?? ''
    }
  } catch (err) {
    loadError.value = err
  } finally {
    loading.value = false
  }
}

async function pickSector(name) {
  activeSector.value = name
  await nextTick()
  const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches
  seatsPanel.value.scrollIntoView({ block: 'start', behavior: smooth ? 'smooth' : 'auto' })
}

// Vai para o painel da Carla e para o antibot. Se falhar, a compra segue igual.
const sendClick = () => api.click(slug, visitorId()).catch(() => {})

function toggle(seat) {
  sendClick()
  notice.value = ''
  if (selectedIds.value.has(seat.id)) {
    selected.value = selected.value.filter(({ id }) => id !== seat.id)
  } else if (selected.value.length === MAX_SEATS) {
    notice.value = `Cada compra leva no máximo ${MAX_SEATS} ingressos.`
  } else {
    selected.value = [...selected.value, seat]
  }
}

async function buy() {
  if (!session.user) return openLogin(buy)

  notice.value = ''
  buying.value = true

  try {
    purchase.value = await api.purchase(slug, groups.value.map(({ id, seats }) => ({ id, seatIds: seats.map((seat) => seat.id) })))
    await nextTick()
    window.scrollTo({ top: 0 })
    doneTitle.value?.focus()
  } catch (err) {
    handleError(err)
  } finally {
    buying.value = false
  }
}

function handleError(err) {
  if (err.status === 401) {
    forgetUser()
    return openLogin(buy)
  }

  if (err.status === 409) {
    // "Assento já vendido: 8802, 8803": tira do carrinho e marca no mapa
    const taken = new Set((err.message.match(/\d+/g) ?? []).map(Number))
    const names = selected.value.filter(({ id }) => taken.has(id)).map(({ row, number }) => `${row}${number}`)
    sold.value = new Set([...sold.value, ...taken])
    selected.value = selected.value.filter(({ id }) => !taken.has(id))
    notice.value = `${names.length > 1 ? 'Os assentos' : 'O assento'} ${names.join(', ')} já ${names.length > 1 ? 'foram vendidos' : 'foi vendido'}. Nada foi comprado: escolha outro lugar.`
    return
  }

  notice.value = err.status === 503 || err.status === 504
    ? 'Não conseguimos confirmar os assentos agora. Nada foi comprado. Tente de novo em instantes.'
    : `Não foi possível concluir a compra. ${err.message}`
}

function buyMore() {
  purchase.value = null
  selected.value = []
}

const paid = computed(() => purchase.value.tickets.reduce((sum, { price }) => sum + price, 0))

onMounted(load)
</script>

<template>
  <div v-if="loading" aria-busy="true" aria-label="Carregando o evento">
    <div class="ui-skeleton banner-skeleton" />
    <div class="ui-skeleton map-skeleton" />
  </div>

  <div v-else-if="loadError" class="empty" role="alert">
    <h1>{{ loadError.status === 404 ? 'Evento não encontrado' : 'Não foi possível abrir este evento' }}</h1>
    <p v-if="loadError.status !== 404">{{ loadError.message }}</p>
    <RouterLink v-if="loadError.status === 404" to="/" class="ui-btn outline">Ver todos os eventos</RouterLink>
    <button v-else class="ui-btn outline" @click="load">Tentar de novo</button>
  </div>

  <section v-else-if="purchase" class="done">
    <span class="done-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 13l4.5 4.5L19 7.5" /></svg></span>
    <h1 ref="doneTitle" tabindex="-1">Compra confirmada</h1>
    <p>Vamos enviar os ingressos para <b>{{ session.user.email }}</b>.</p>

    <div class="ticket">
      <div class="ticket-head cover" :style="coverStyle(slug)" />
      <div class="ticket-body">
        <h2>{{ event.name }}</h2>
        <p>{{ longDate(event.date) }}, {{ time(event.date) }}<br />{{ seatMap.name }}, {{ event.city }}</p>
        <ul class="lines">
          <li v-for="ticket in purchase.tickets" :key="ticket.id">
            <span><b>{{ ticket.sector }}</b><br />Fileira {{ ticket.row }}, assento {{ ticket.number }}</span>
            <span class="num">{{ money(ticket.price) }}</span>
          </li>
        </ul>
        <div class="total"><span>Total</span><span class="num">{{ money(paid) }}</span></div>
        <p class="ui-hint">Compra {{ purchase.id }}</p>
      </div>
    </div>

    <div class="done-actions">
      <RouterLink to="/" class="ui-btn outline">Ver outros eventos</RouterLink>
      <button class="ui-btn outline" @click="buyMore">Comprar mais ingressos</button>
    </div>
  </section>

  <template v-else>
    <RouterLink to="/" class="back">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>Todos os eventos
    </RouterLink>
    <header class="banner cover" :style="coverStyle(slug)">
      <h1>{{ event.name }}</h1>
      <p>{{ longDate(event.date) }}, {{ time(event.date) }}</p>
      <p>{{ seatMap ? `${seatMap.name}, ${event.city}` : event.city }}</p>
    </header>

    <div v-if="!onSale.length" class="empty">
      <h2>As vendas ainda não começaram</h2>
      <p>Os ingressos deste evento aparecem aqui quando estiverem à venda.</p>
    </div>

    <div v-else class="buy">
      <div class="buy-main">
        <section class="ui-card panel">
          <h2><span class="ui-num">1</span>Escolha o setor</h2>
          <SectorMap :names="[...seatsBySector.keys()]" :sectors="onSale" :active="activeSector" :counts="counts" @pick="pickSector" />
        </section>

        <section ref="seatsPanel" class="ui-card panel">
          <h2><span class="ui-num">2</span>Escolha os assentos <small>{{ activeSector }}</small></h2>
          <SeatGrid :seats="seatsBySector.get(activeSector)" :selected="selectedIds" :sold="sold" @toggle="toggle" />
          <ul class="legend" aria-label="Legenda">
            <li><i class="seat" />Assento</li>
            <li><i class="seat on" />Selecionado</li>
            <li><i class="seat accessible" />Acessível</li>
            <li v-if="sold.size"><i class="seat sold" />Vendido</li>
          </ul>
        </section>
      </div>

      <aside class="ui-summary summary" aria-labelledby="summary-title">
        <h2 id="summary-title">Seus ingressos</h2>
        <p class="ui-hint">{{ event.name }}, {{ shortDate(event.date) }}</p>
        <p v-if="!selected.length" class="ui-hint summary-empty">Toque nos assentos do mapa. Dá para misturar setores, até {{ MAX_SEATS }} por compra.</p>
        <TransitionGroup v-else tag="ul" name="line" class="lines">
          <li v-for="seat in groups.flatMap((group) => group.seats)" :key="seat.id">
            <span><b>{{ seat.sector }}</b><br />Fileira {{ seat.row }}, assento {{ seat.number }}</span>
            <span class="num">{{ money(priceOf(seat)) }}</span>
            <button class="ui-icon-btn" :aria-label="`Remover fileira ${seat.row}, assento ${seat.number}`" @click="toggle(seat)">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17" /></svg>
            </button>
          </li>
        </TransitionGroup>
        <div class="pay">
          <p v-if="notice" class="ui-note" role="alert">{{ notice }}</p>
          <div class="total"><span>Total</span><span class="num" aria-hidden="true">{{ money(shownTotal) }}</span><span class="ui-sr" aria-live="polite">{{ money(total) }}</span></div>
          <button class="ui-btn block" :disabled="!selected.length || buying" @click="buy">{{ buyLabel }}</button>
        </div>
      </aside>
    </div>
  </template>
</template>
