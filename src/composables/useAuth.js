import { ref, computed } from 'vue'
import { authApi, setToken, getToken } from '../api/client.js'

const user = ref(null)
const loading = ref(false)

export function useAuth() {
  const isAuthenticated = computed(() => !!getToken())

  async function fetchUser() {
    if (!getToken()) {
      user.value = null
      return null
    }
    loading.value = true
    try {
      const { user: me } = await authApi.me()
      user.value = me
      return me
    } catch {
      setToken(null)
      user.value = null
      return null
    } finally {
      loading.value = false
    }
  }

  async function register(email, password) {
    const data = await authApi.register(email, password)
    setToken(data.token)
    user.value = data.user
    return data
  }

  async function login(email, password) {
    const data = await authApi.login(email, password)
    setToken(data.token)
    user.value = data.user
    return data
  }

  function logout() {
    setToken(null)
    user.value = null
  }

  return {
    user,
    loading,
    isAuthenticated,
    fetchUser,
    register,
    login,
    logout,
  }
}
