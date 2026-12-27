<script setup>
import { computed, ref } from 'vue'
import { adminApi } from '../api.js'
import AdminDialog from './AdminDialog.vue'
import { useAdminErrors } from './useAdmin.js'
import { sectorNames } from './venues.js'

const props = defineProps({ event: { type: Object, required: true } })
defineEmits(['close'])

const onError = useAdminErrors()
const sectors = ref([]) // price em reais, para o campo. A API usa centavos
const loading = ref(true)
const name = ref('')
const price = ref('')
const error = ref('')
const message = ref('')

const available = computed(() => sectorNames.filter((option) => !sectors.value.some((sector) => sector.name === option)))
const toCents = (reais) => Math.round(Number(reais) * 100)

async function run(action, done) {
  error.value = ''
  message.value = ''
  try {
    await action()
    sectors.value = (await adminApi.listSectors(props.event.id)).map((sector) => ({ ...sector, reais: sector.price / 100 }))
    message.value = done
  } catch (err) {
    error.value = onError(err)
  } finally {
    loading.value = false
  }
}

const add = () => run(async () => {
  await adminApi.createSector(props.event.id, { name: name.value, price: toCents(price.value) })
  name.value = price.value = ''
}, 'Setor adicionado')
const save = (sector) => run(() => adminApi.updateSector(props.event.id, sector.id, { price: toCents(sector.reais) }), `Preço de ${sector.name} salvo`)
const remove = (sector) => run(() => adminApi.deleteSector(props.event.id, sector.id), `${sector.name} removido`)

run(() => {}, '')
</script>

<template>
  <AdminDialog title="Setores e preços" @close="$emit('close')">
    <p class="ui-hint">{{ event.name }}</p>
    <div v-if="loading" class="ui-skeleton sector-skeleton" aria-busy="true" aria-label="Carregando os setores" />
    <p v-else-if="!sectors.length" class="ui-hint">Nenhum setor à venda ainda.</p>
    <ul v-else class="sector-list">
      <li v-for="sector in sectors" :key="sector.id">
        <form @submit.prevent="save(sector)">
          <label :for="sector.id">{{ sector.name }}</label>
          <span class="money"><i aria-hidden="true">R$</i><input :id="sector.id" v-model="sector.reais" class="ui-input" type="number" min="0" step="0.01" required /></span>
          <button class="ui-btn outline sm" :disabled="toCents(sector.reais) === sector.price" :aria-label="`Salvar preço de ${sector.name}`">Salvar</button>
          <button type="button" class="ui-icon-btn" :aria-label="`Remover ${sector.name}`" @click="remove(sector)">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17" /></svg>
          </button>
        </form>
      </li>
    </ul>
    <p v-if="error" class="ui-error" role="alert">{{ error }}</p>
    <p class="ui-hint" role="status">{{ message }}</p>

    <form v-if="available.length" class="admin-form add-sector" @submit.prevent="add">
      <div class="form-row">
        <div>
          <label class="ui-label" for="sector-name">Setor</label>
          <select id="sector-name" v-model="name" class="ui-input ui-select" required>
            <option value="" disabled>Escolha</option>
            <option v-for="option in available" :key="option">{{ option }}</option>
          </select>
        </div>
        <div><label class="ui-label" for="sector-price">Preço em reais</label><input id="sector-price" v-model="price" class="ui-input" type="number" min="0" step="0.01" required /></div>
      </div>
      <button class="ui-btn block">Adicionar setor</button>
    </form>
  </AdminDialog>
</template>
