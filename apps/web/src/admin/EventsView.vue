<script setup>
import { computed, reactive, ref } from 'vue'
import { adminApi } from '../api.js'
import { shortDate, time } from '../format.js'
import AdminDialog from './AdminDialog.vue'
import ListState from './ListState.vue'
import SectorsDialog from './SectorsDialog.vue'
import { useAdminErrors, useList, useToast } from './useAdmin.js'
import { venues } from './venues.js'

const { items, page, pages, loading, error, load } = useList((n) => adminApi.listEvents(n))
const { toast, show } = useToast()
const onError = useAdminErrors()

const artists = ref([])
const editing = ref(null) // null: fechado · {}: novo · evento: edição
const pricing = ref(null) // evento com os setores abertos
const removing = ref(null) // evento esperando a confirmação
const form = reactive({ name: '', artistId: '', city: '', date: '', venueId: '' })
const formError = ref('')
const saving = ref(false)

document.title = 'Eventos · Ingressos'
adminApi.listArtists(1, 100).then(({ data }) => (artists.value = data)).catch(onError)

const artistName = (id) => artists.value.find((artist) => artist.id === id)?.name ?? '—'
const venueName = (id) => venues.find((venue) => venue.id === id)?.name ?? 'A definir'
// Artista desativado não recebe evento novo, mas continua no evento que já é dele
const artistOptions = computed(() => artists.value.filter(({ id, active }) => active || id === editing.value?.artistId))

// O campo de data do navegador usa "2027-03-13T20:00", sem fuso. A API guarda com o fuso.
const toInput = (iso) => new Date(iso).toLocaleString('sv-SE', { timeZone: 'America/Sao_Paulo' }).slice(0, 16).replace(' ', 'T')
const toIso = (value) => `${value}:00-03:00`

function open(event = {}) {
  editing.value = event
  formError.value = ''
  Object.assign(form, {
    name: event.name ?? '',
    artistId: event.artistId ?? '',
    city: event.city ?? '',
    date: event.date ? toInput(event.date) : '',
    venueId: event.venueId ?? '',
  })
}

async function save() {
  saving.value = true
  formError.value = ''
  try {
    const { id, artistId } = editing.value
    const { venueId, date, ...rest } = form
    const data = { ...rest, date: toIso(date), ...(venueId && { venueId }) }
    // A API recusa artista desativado, mesmo que ele já seja o do evento: só manda se mudou
    if (data.artistId === artistId) delete data.artistId

    await (id ? adminApi.updateEvent(id, data) : adminApi.createEvent(data))
    editing.value = null
    show(id ? 'Evento atualizado' : 'Evento cadastrado')
    await load()
  } catch (err) {
    formError.value = onError(err)
  } finally {
    saving.value = false
  }
}

async function toggleActive(event) {
  try {
    await adminApi.updateEvent(event.id, { active: !event.active })
    show(event.active ? 'Evento desativado: saiu do site' : 'Evento ativado')
    await load()
  } catch (err) {
    show(onError(err))
  }
}

async function remove() {
  saving.value = true
  formError.value = ''
  try {
    await adminApi.deleteEvent(removing.value.id)
    removing.value = null
    show('Evento removido')
    await load(items.value.length === 1 ? Math.max(1, page.value - 1) : page.value)
  } catch (err) {
    formError.value = onError(err)
  } finally {
    saving.value = false
  }
}

function askRemove(event) {
  formError.value = ''
  removing.value = event
}
</script>

<template>
  <div class="admin-head"><h1>Eventos</h1><button class="ui-btn" @click="open()">Novo evento</button></div>

  <ListState v-bind="{ loading, error, page, pages }" :empty="!items.length" empty-text="Nenhum evento cadastrado ainda." @load="load">
    <table class="ui-table admin-table">
      <thead><tr><th>Evento</th><th>Data</th><th>Local</th><th>Situação</th><th><span class="ui-sr">Ações</span></th></tr></thead>
      <tbody>
        <tr v-for="event in items" :key="event.id">
          <td><b>{{ event.name }}</b><small>{{ artistName(event.artistId) }}</small></td>
          <td class="num">{{ shortDate(event.date) }}<small>{{ time(event.date) }}</small></td>
          <td>{{ venueName(event.venueId) }}<small>{{ event.city }}</small></td>
          <td><span class="ui-badge" :class="{ ok: event.active }">{{ event.active ? 'Ativo' : 'Desativado' }}</span></td>
          <td class="actions">
            <button class="ui-link" :aria-label="`Editar ${event.name}`" @click="open(event)">Editar</button>
            <button class="ui-link" :aria-label="`Setores de ${event.name}`" @click="pricing = event">Setores</button>
            <button class="ui-link" :aria-label="`${event.active ? 'Desativar' : 'Ativar'} ${event.name}`" @click="toggleActive(event)">{{ event.active ? 'Desativar' : 'Ativar' }}</button>
            <button class="ui-link" :aria-label="`Remover ${event.name}`" @click="askRemove(event)">Remover</button>
          </td>
        </tr>
      </tbody>
    </table>
  </ListState>

  <AdminDialog v-if="editing" :title="editing.id ? 'Editar evento' : 'Novo evento'" @close="editing = null">
    <form class="admin-form" @submit.prevent="save">
      <div><label class="ui-label" for="name">Nome</label><input id="name" v-model.trim="form.name" class="ui-input" required autofocus /></div>
      <div>
        <label class="ui-label" for="artist">Artista</label>
        <select id="artist" v-model="form.artistId" class="ui-input ui-select" required>
          <option value="" disabled>Escolha</option>
          <option v-for="artist in artistOptions" :key="artist.id" :value="artist.id">{{ artist.name }}</option>
        </select>
      </div>
      <div class="form-row">
        <div><label class="ui-label" for="city">Cidade</label><input id="city" v-model.trim="form.city" class="ui-input" required /></div>
        <div><label class="ui-label" for="date">Data e hora</label><input id="date" v-model="form.date" class="ui-input" type="datetime-local" required /></div>
      </div>
      <div>
        <label class="ui-label" for="venue">Local <span class="opt">(opcional)</span></label>
        <select id="venue" v-model="form.venueId" class="ui-input ui-select">
          <option value="" :disabled="!!editing.venueId">A definir</option>
          <option v-for="venue in venues" :key="venue.id" :value="venue.id">{{ venue.name }}</option>
        </select>
      </div>
      <p v-if="formError" class="ui-error" role="alert">{{ formError }}</p>
      <button class="ui-btn block" :disabled="saving">{{ saving ? 'Salvando…' : editing.id ? 'Salvar alterações' : 'Cadastrar evento' }}</button>
    </form>
  </AdminDialog>

  <SectorsDialog v-if="pricing" :event="pricing" @close="pricing = null" />

  <AdminDialog v-if="removing" title="Remover evento" @close="removing = null">
    <p class="lead-text"><b>{{ removing.name }}</b> e os preços dos setores serão apagados. Não dá para desfazer.</p>
    <p v-if="formError" class="ui-error" role="alert">{{ formError }}</p>
    <button class="ui-btn block" :disabled="saving" @click="remove">{{ saving ? 'Removendo…' : 'Remover evento' }}</button>
  </AdminDialog>
  <div v-if="toast" class="ui-toast" role="status">{{ toast }}</div>
</template>
