import { onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { forgetUser } from '../session.js'

// Login vencido ou de outra pessoa: volta para o login. O resto vira mensagem na tela.
export function useAdminErrors() {
  const router = useRouter()

  return (err) => {
    if (err.status === 401 || err.status === 403) {
      forgetUser()
      router.push('/admin/login')
    }
    return err.message
  }
}

export function useToast() {
  const toast = ref('')
  let timer
  onUnmounted(() => clearTimeout(timer))

  const show = (message) => {
    toast.value = message
    clearTimeout(timer)
    timer = setTimeout(() => (toast.value = ''), 3000)
  }
  return { toast, show }
}

// Lista paginada: carrega, troca de página e recarrega depois de salvar
export function useList(fetchPage) {
  const items = ref([])
  const page = ref(1)
  const pages = ref(1)
  const loading = ref(true)
  const error = ref('')
  const onError = useAdminErrors()

  async function load(next = page.value) {
    error.value = ''
    try {
      const { data, pagination } = await fetchPage(next)
      items.value = data
      page.value = next
      pages.value = pagination.totalPages
    } catch (err) {
      error.value = onError(err)
    } finally {
      loading.value = false
    }
  }

  load()
  return { items, page, pages, loading, error, load }
}
