<script setup>
import { onMounted, ref } from 'vue'

defineProps({ title: { type: String, required: true } })
const emit = defineEmits(['close'])
const dialog = ref(null)

onMounted(() => dialog.value.showModal())
</script>

<template>
  <dialog ref="dialog" class="dialog admin-dialog" aria-labelledby="dialog-title" @close="emit('close')">
    <div class="dialog-in">
      <div class="row-between">
        <h2 id="dialog-title">{{ title }}</h2>
        <button type="button" class="ui-icon-btn" aria-label="Fechar" @click="dialog.close()">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
      </div>
      <slot />
    </div>
  </dialog>
</template>
