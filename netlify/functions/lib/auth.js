import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'

const SALT_ROUNDS = 10
const TOKEN_EXPIRY = '7d'

function getJwtSecret() {
  const secret = process.env.JWT_SECRET
  if (!secret) {
    throw new Error('JWT_SECRET is not configured')
  }
  return secret
}

export async function hashPassword(password) {
  return bcrypt.hash(password, SALT_ROUNDS)
}

export async function verifyPassword(password, passwordHash) {
  return bcrypt.compare(password, passwordHash)
}

export function signToken(payload) {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: TOKEN_EXPIRY })
}

export function verifyToken(token) {
  try {
    return jwt.verify(token, getJwtSecret())
  } catch {
    return null
  }
}

export function getBearerToken(req) {
  const header = req.headers.get('authorization') || ''
  const match = header.match(/^Bearer\s+(.+)$/i)
  return match ? match[1] : null
}

export function signNoteAccessToken(slug) {
  return jwt.sign({ type: 'slug-access', slug }, getJwtSecret(), { expiresIn: '7d' })
}

export function verifyNoteAccessToken(token, slug) {
  try {
    const payload = jwt.verify(token, getJwtSecret())
    return payload?.type === 'slug-access' && payload.slug === slug ? payload : null
  } catch {
    return null
  }
}

export function getNoteAccessToken(req) {
  const header = req.headers.get('x-note-access') || ''
  return header.trim() || null
}
