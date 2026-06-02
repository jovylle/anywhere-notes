const TOKEN_KEY = 'anywhere_notes_token'

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
}

export async function api(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  }

  const token = getToken()
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  const res = await fetch(path, {
    ...options,
    headers,
  })

  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const err = new Error(data.error || 'Request failed')
    err.status = res.status
    throw err
  }
  return data
}

export const authApi = {
  register(email, password) {
    return api('/api/register', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
  },
  login(email, password) {
    return api('/api/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
  },
  me() {
    return api('/api/me')
  },
}

export const notesApi = {
  list() {
    return api('/api/notes')
  },
  get(id) {
    return api(`/api/notes/${id}`)
  },
  create(title = 'Untitled') {
    return api('/api/notes', {
      method: 'POST',
      body: JSON.stringify({ title }),
    })
  },
  update(id, payload) {
    return api(`/api/notes/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    })
  },
  remove(id) {
    return api(`/api/notes/${id}`, { method: 'DELETE' })
  },
}
