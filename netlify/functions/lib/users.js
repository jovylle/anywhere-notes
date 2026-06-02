import { getJson, setJson } from './store.js'
import { hashPassword, verifyPassword, signToken } from './auth.js'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function userKey(email) {
  return `users/${email.toLowerCase().trim()}`
}

function userNotesIndexKey(userId) {
  return `userNotes/${userId}`
}

function createId(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`
}

export function validateEmail(email) {
  return typeof email === 'string' && EMAIL_RE.test(email.trim())
}

export async function findUserByEmail(email) {
  return getJson(userKey(email))
}

export async function registerUser(email, password) {
  const normalized = email.toLowerCase().trim()
  const existing = await findUserByEmail(normalized)
  if (existing) {
    return { error: 'User already exists', status: 409 }
  }

  const user = {
    id: createId('user'),
    email: normalized,
    passwordHash: await hashPassword(password),
    createdAt: Math.floor(Date.now() / 1000),
  }

  await setJson(userKey(normalized), user)
  await setJson(userNotesIndexKey(user.id), [])

  const token = signToken({ userId: user.id, email: user.email })
  return {
    token,
    user: { id: user.id, email: user.email, createdAt: user.createdAt },
  }
}

export async function loginUser(email, password) {
  const normalized = email.toLowerCase().trim()
  const user = await findUserByEmail(normalized)
  if (!user) {
    return { error: 'Invalid email or password', status: 401 }
  }

  const valid = await verifyPassword(password, user.passwordHash)
  if (!valid) {
    return { error: 'Invalid email or password', status: 401 }
  }

  const token = signToken({ userId: user.id, email: user.email })
  return {
    token,
    user: { id: user.id, email: user.email, createdAt: user.createdAt },
  }
}

export function publicUser(user) {
  return { id: user.id, email: user.email, createdAt: user.createdAt }
}

export { userNotesIndexKey, createId }
