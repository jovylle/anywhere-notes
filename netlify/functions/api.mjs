import { getBearerToken, verifyToken } from './lib/auth.js'
import {
  validateEmail,
  registerUser,
  loginUser,
  findUserByEmail,
  publicUser,
} from './lib/users.js'
import {
  listNotesForUser,
  getNote,
  createNote,
  updateNote,
  deleteNote,
} from './lib/notes.js'
import { json, error, parseBody } from './lib/http.js'

export default async function handler(req) {
  const url = new URL(req.url)
  const path = url.pathname.replace(/\/$/, '') || '/'
  const method = req.method

  try {
    if (method === 'POST' && path === '/api/register') {
      return handleRegister(req)
    }
    if (method === 'POST' && path === '/api/login') {
      return handleLogin(req)
    }
    if (method === 'GET' && path === '/api/me') {
      return handleMe(req)
    }
    if (method === 'GET' && path === '/api/notes') {
      return handleListNotes(req)
    }
    if (method === 'POST' && path === '/api/notes') {
      return handleCreateNote(req)
    }

    const noteMatch = path.match(/^\/api\/notes\/([^/]+)$/)
    if (noteMatch) {
      const noteId = noteMatch[1]
      if (method === 'GET') return handleGetNote(req, noteId)
      if (method === 'PUT') return handleUpdateNote(req, noteId)
      if (method === 'DELETE') return handleDeleteNote(req, noteId)
    }

    return error('Not found', 404)
  } catch (err) {
    console.error(err)
    if (err.message === 'JWT_SECRET is not configured') {
      return error('Server misconfigured', 500)
    }
    return error('Internal server error', 500)
  }
}

async function requireAuth(req) {
  const token = getBearerToken(req)
  if (!token) return { error: error('Unauthorized', 401) }

  const payload = verifyToken(token)
  if (!payload?.userId) return { error: error('Unauthorized', 401) }

  const user = await findUserByEmail(payload.email)
  if (!user || user.id !== payload.userId) {
    return { error: error('Unauthorized', 401) }
  }

  return { user }
}

async function handleRegister(req) {
  const body = await parseBody(req)
  if (!body?.email || !body?.password) {
    return error('Email and password are required')
  }
  if (!validateEmail(body.email)) {
    return error('Invalid email')
  }
  if (typeof body.password !== 'string' || body.password.length < 6) {
    return error('Password must be at least 6 characters')
  }

  const result = await registerUser(body.email, body.password)
  if (result.error) return error(result.error, result.status)
  return json(result, 201)
}

async function handleLogin(req) {
  const body = await parseBody(req)
  if (!body?.email || !body?.password) {
    return error('Email and password are required')
  }

  const result = await loginUser(body.email, body.password)
  if (result.error) return error(result.error, result.status)
  return json(result)
}

async function handleMe(req) {
  const auth = await requireAuth(req)
  if (auth.error) return auth.error
  return json({ user: publicUser(auth.user) })
}

async function handleListNotes(req) {
  const auth = await requireAuth(req)
  if (auth.error) return auth.error
  const notes = await listNotesForUser(auth.user.id)
  return json({ notes })
}

async function handleCreateNote(req) {
  const auth = await requireAuth(req)
  if (auth.error) return auth.error
  const body = await parseBody(req)
  const title = body?.title ?? 'Untitled'
  const note = await createNote(auth.user.id, title)
  return json({ note }, 201)
}

async function handleGetNote(req, noteId) {
  const auth = await requireAuth(req)
  if (auth.error) return auth.error
  const note = await getNote(noteId)
  if (!note || note.ownerId !== auth.user.id) {
    return error('Note not found', 404)
  }
  return json({ note })
}

async function handleUpdateNote(req, noteId) {
  const auth = await requireAuth(req)
  if (auth.error) return auth.error
  const body = await parseBody(req)
  if (!body || (body.title === undefined && body.content === undefined)) {
    return error('Nothing to update')
  }
  const result = await updateNote(noteId, auth.user.id, body)
  if (result.error) return error(result.error, result.status)
  return json(result)
}

async function handleDeleteNote(req, noteId) {
  const auth = await requireAuth(req)
  if (auth.error) return auth.error
  const result = await deleteNote(noteId, auth.user.id)
  if (result.error) return error(result.error, result.status)
  return json({ ok: true })
}

export const config = {
  path: '/api/*',
}
