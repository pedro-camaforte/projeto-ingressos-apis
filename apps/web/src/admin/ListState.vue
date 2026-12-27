<script setup>
defineProps({ loading: Boolean, error: String, empty: Boolean, emptyText: String, page: Number, pages: Number })
defineEmits(['load'])
</script>

<template>
  <div v-if="loading" class="ui-skeleton table-skeleton" aria-busy="true" aria-label="Carregando" />
  <div v-else-if="error" class="empty" role="alert">
    <h2>Não foi possível carregar a lista</h2>
    <p>{{ error }}</p>
    <button class="ui-btn outline" @click="$emit('load', page)">Tentar de novo</button>
  </div>
  <div v-else-if="empty" class="empty"><p>{{ emptyText }}</p></div>
  <template v-else>
    <div class="ui-card table-card"><slot /></div>
    <nav v-if="pages > 1" class="pager" aria-label="Páginas">
      <button class="ui-btn outline sm" :disabled="page === 1" @click="$emit('load', page - 1)">Anterior</button>
      <span>Página {{ page }} de {{ pages }}</span>
      <button class="ui-btn outline sm" :disabled="page === pages" @click="$emit('load', page + 1)">Próxima</button>
    </nav>
  </template>
</template>
