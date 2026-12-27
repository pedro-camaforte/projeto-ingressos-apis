import { reactive } from 'vue'
import { api } from './api.js'

// O token fica no cookie HttpOnly, fora do alcance do JavaScript.
// Aqui guardamos só o nome e o e-mail, para mostrar na tela.
const KEY = 'ingressos:user'

const read = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY))
  } catch {
    return null
  }
}

export const session = reactive({ user: read(), loginOpen: false, afterLogin: null })

export const isAdmin = () => session.user?.role === 'admin'

export function openLogin(afterLogin = null) {
  session.afterLogin = afterLogin
  session.loginOpen = true
}

export async function login(email, password) {
  const { name, email: userEmail, role } = await api.login(email, password)
  session.user = { name, email: userEmail, role }
  localStorage.setItem(KEY, JSON.stringify(session.user))
}

export function forgetUser() {
  session.user = null
  localStorage.removeItem(KEY)
}
