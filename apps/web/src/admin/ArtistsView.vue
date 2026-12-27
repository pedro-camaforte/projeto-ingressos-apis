<script setup>
import { reactive, ref } from 'vue'
import { adminApi } from '../api.js'
import { shortDate } from '../format.js'
import AdminDialog from './AdminDialog.vue'
import ListState from './ListState.vue'
import { useAdminErrors, useList, useToast } from './useAdmin.js'

const { items, page, pages, loading, error, load } = useList((n) => adminApi.listArtists(n))
const { toast, show } = useToast()
const onError = useAdminErrors()

const editing = ref(null) // null: fechado · {}: novo · artista: edição
const form = reactive({ name: '', genre: '' })
const formError = ref('')
const saving = ref(false)

document.title = 'Artistas · Ingressos'

function open(artist = {}) {
  editing.value = artist
  formError.value = ''
  Object.assign(form, { name: artist.name ?? '', genre: artist.genre ?? '' })
}

async function save() {
  saving.value = true
  formError.value = ''
  try {
    const { id } = editing.value
    await (id ? adminApi.updateArtist(id, form) : adminApi.createArtist(form))
    editing.value = null
    show(id ? 'Artista atualizado' : 'Artista cadastrado')
    await load()
  } catch (err) {
    formError.value = onError(err)
  } finally {
    saving.value = false
  }
}

async function toggleActive(artist) {
  try {
    await adminApi.updateArtist(artist.id, { active: !artist.active })
    show(artist.active ? 'Artista desativado' : 'Artista ativado')
    await load()
  } catch (err) {
    show(onError(err))
  }
}
</script>

<template>
  <div class="admin-head"><h1>Artistas</h1><button class="ui-btn" @click="open()">Novo artista</button></div>

  <ListState v-bind="{ loading, error, page, pages }" :empty="!items.length" empty-text="Nenhum artista cadastrado ainda." @load="load">
    <table class="ui-table admin-table">
      <thead><tr><th>Nome</th><th>Gênero</th><th>Cadastro</th><th>Situação</th><th><span class="ui-sr">Ações</span></th></tr></thead>
      <tbody>
        <tr v-for="artist in items" :key="artist.id">
          <td><b>{{ artist.name }}</b></td>
          <td>{{ artist.genre }}</td>
          <td class="num">{{ shortDate(artist.registeredAt) }}</td>
          <td><span class="ui-badge" :class="{ ok: artist.active }">{{ artist.active ? 'Ativo' : 'Desativado' }}</span></td>
          <td class="actions">
            <button class="ui-link" :aria-label="`Editar ${artist.name}`" @click="open(artist)">Editar</button>
            <button class="ui-link" :aria-label="`${artist.active ? 'Desativar' : 'Ativar'} ${artist.name}`" @click="toggleActive(artist)">{{ artist.active ? 'Desativar' : 'Ativar' }}</button>
          </td>
        </tr>
      </tbody>
    </table>
  </ListState>

  <AdminDialog v-if="editing" :title="editing.id ? 'Editar artista' : 'Novo artista'" @close="editing = null">
    <form class="admin-form" @submit.prevent="save">
      <div><label class="ui-label" for="name">Nome</label><input id="name" v-model.trim="form.name" class="ui-input" required autofocus /></div>
      <div><label class="ui-label" for="genre">Gênero</label><input id="genre" v-model.trim="form.genre" class="ui-input" required /></div>
      <p v-if="formError" class="ui-error" role="alert">{{ formError }}</p>
      <button class="ui-btn block" :disabled="saving">{{ saving ? 'Salvando…' : editing.id ? 'Salvar alterações' : 'Cadastrar artista' }}</button>
    </form>
  </AdminDialog>
  <div v-if="toast" class="ui-toast" role="status">{{ toast }}</div>
</template>
