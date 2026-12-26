<script setup>
import { computed, nextTick, ref, watch } from 'vue'

const props = defineProps({ seats: Array, selected: Set, sold: Set })
const emit = defineEmits(['toggle'])

const rows = computed(() => {
  const byRow = new Map()
  for (const seat of props.seats) {
    if (!byRow.has(seat.row)) byRow.set(seat.row, [])
    byRow.get(seat.row).push(seat)
  }
  return [...byRow]
})

// Só um assento entra no Tab; dentro do mapa, anda-se com as setas
const grid = ref(null)
const cursor = ref([0, 0])
watch(() => props.seats, () => { cursor.value = [0, 0] })

const MOVES = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }

async function move(event) {
  const step = MOVES[event.key]
  if (!step) return
  event.preventDefault()
  const r = Math.min(Math.max(cursor.value[0] + step[0], 0), rows.value.length - 1)
  const c = Math.min(Math.max(cursor.value[1] + step[1], 0), rows.value[r][1].length - 1)
  cursor.value = [r, c]
  await nextTick()
  grid.value.querySelector('[tabindex="0"]')?.focus()
}

function pick(seat, r, c) {
  cursor.value = [r, c]
  if (!props.sold.has(seat.id)) emit('toggle', seat)
}

const label = (seat) => `Fileira ${seat.row}, assento ${seat.number}`
  + (seat.accessible ? ', acessível' : '') + (props.sold.has(seat.id) ? ', vendido' : '')
</script>

<template>
  <div class="seats-scroll">
    <div ref="grid" class="seats" role="group" aria-label="Assentos do setor" :style="{ '--cols': rows[0]?.[1].length }" @keydown="move">
      <div class="front">Frente do palco</div>
      <div v-for="([row, seats], r) in rows" :key="row" class="seat-row">
        <span class="row-name" aria-hidden="true">{{ row }}</span>
        <button
          v-for="(seat, c) in seats" :key="seat.id" class="seat" :class="{ accessible: seat.accessible, sold: sold.has(seat.id) }"
          :aria-pressed="selected.has(seat.id)" :aria-disabled="sold.has(seat.id)" :aria-label="label(seat)" :title="label(seat)"
          :tabindex="cursor[0] === r && cursor[1] === c ? 0 : -1" @click="pick(seat, r, c)"
        />
        <span class="row-name" aria-hidden="true">{{ row }}</span>
      </div>
    </div>
  </div>
</template>
