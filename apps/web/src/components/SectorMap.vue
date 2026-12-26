<script setup>
import { computed } from 'vue'
import { money } from '../format.js'

const props = defineProps({ names: Array, sectors: Array, active: String, counts: Object })
defineEmits(['pick'])

// Onde cada setor fica no desenho. Um setor desconhecido cai numa linha extra, embaixo.
const AREAS = {
  'Pista Premium': 'pista', Camarote: 'camarote',
  'Cadeira Inferior Oeste': 'io', 'Cadeira Superior Oeste': 'so',
  'Cadeira Inferior Leste': 'il', 'Cadeira Superior Leste': 'sl',
  'Arquibancada Norte': 'norte', 'Arquibancada Sul': 'sul',
}

const items = computed(() => props.names.map((name) => ({
  name,
  area: AREAS[name],
  sector: props.sectors.find((sector) => sector.name === name),
})))
</script>

<template>
  <div class="stadium">
    <div class="stage">Palco</div>
    <button
      v-for="{ name, area, sector } in items" :key="name" class="ui-chip sector" :style="{ gridArea: area }"
      :disabled="!sector" :aria-pressed="active === name" @click="$emit('pick', name)"
    >
      <span class="val">{{ name }}</span>
      <span class="sub">{{ sector ? money(sector.price) : 'Indisponível' }}</span>
      <span v-if="counts[name]" class="sector-count">{{ counts[name] }}<span class="ui-sr"> selecionados</span></span>
    </button>
  </div>
</template>
