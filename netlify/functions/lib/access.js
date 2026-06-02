import { getBearerToken, verifyToken, getNoteAccessToken, verifyNoteAccessToken } from './auth.js'
import { findUserByEmail } from './users.js'

export async function getOptionalUser(req) {
  const token = getBearerToken(req)
  if (!token) return null
  const payload = verifyToken(token)
  if (!payload?.userId) return null
  const user = await findUserByEmail(payload.email)
  if (!user || user.id !== payload.userId) return null
  return user
}

export function getNoteAccessSlug(req, slug) {
  const token = getNoteAccessToken(req)
  if (!token) return null
  return verifyNoteAccessToken(token, slug) ? slug : null
}
