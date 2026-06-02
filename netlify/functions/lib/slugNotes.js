import { getJson, setJson, deleteKey } from './store.js'
import { hashPassword, verifyPassword } from './auth.js'
import { validateEmail, findUserByEmail, registerUser } from './users.js'

const SLUG_RE = /^[a-z0-9][a-z0-9_-]{0,62}$/
const RESERVED = new Set([
  'login',
  'my-notes',
  'api',
  'assets',
  'favicon.ico',
  'robots.txt',
  'sitemap.xml',
])

function slugKey(slug) {
  return `slugs/${slug}`
}

function userSlugIndexKey(userId) {
  return `userSlugs/${userId}`
}

export function normalizeSlug(raw) {
  if (typeof raw !== 'string') return null
  const slug = raw.trim().toLowerCase()
  if (!SLUG_RE.test(slug) || RESERVED.has(slug)) return null
  return slug
}

export async function getSlugNote(slug) {
  return getJson(slugKey(slug))
}

async function saveSlugNote(note) {
  await setJson(slugKey(note.slug), note)
}

async function getUserSlugList(userId) {
  const list = await getJson(userSlugIndexKey(userId))
  return Array.isArray(list) ? list : []
}

async function addSlugToUserIndex(userId, slug) {
  const list = await getUserSlugList(userId)
  if (!list.includes(slug)) {
    list.unshift(slug)
    await setJson(userSlugIndexKey(userId), list)
  }
}

export function getAccessLevel(note) {
  if (!note) return 'none'
  if (!note.passwordHash && !note.ownerId) return 'public'
  if (note.ownerId) return 'owned'
  return 'password'
}

export function toPublicNote(note, access) {
  const level = getAccessLevel(note)
  const base = {
    slug: note.slug,
    exists: true,
    access: level,
    locked: !access.canRead,
    canEdit: access.canEdit,
    isOwner: access.isOwner,
    updatedAt: note.updatedAt,
    createdAt: note.createdAt,
  }
  if (!access.canRead) return base
  return {
    ...base,
    title: note.title,
    content: note.content,
    ownerId: note.ownerId ?? null,
    ownerEmail: note.ownerEmail ?? null,
    hasPassword: !!note.passwordHash,
    hasRecovery: !!note.ownerEmail,
  }
}

export function resolveAccess(note, { user, noteAccessSlug }) {
  if (!note) {
    return { canRead: true, canEdit: true, isOwner: false, reason: 'new' }
  }

  if (getAccessLevel(note) === 'public') {
    return { canRead: true, canEdit: true, isOwner: false, reason: 'public' }
  }

  const isOwner = !!note.ownerId && !!user && user.id === note.ownerId
  const unlocked = note.passwordHash && noteAccessSlug === note.slug

  if (isOwner || unlocked) {
    return {
      canRead: true,
      canEdit: true,
      isOwner,
      reason: isOwner ? 'owner' : 'password',
    }
  }

  return {
    canRead: false,
    canEdit: false,
    isOwner: false,
    reason: note.ownerId ? 'owned' : 'password',
  }
}

export async function upsertSlugNote(slug, { title, content }, access) {
  if (!access.canEdit) {
    return { error: 'Forbidden', status: 403 }
  }

  const now = Math.floor(Date.now() / 1000)
  let note = await getSlugNote(slug)

  if (!note) {
    note = {
      slug,
      title: title ?? slug,
      content: content ?? '',
      ownerId: null,
      passwordHash: null,
      createdAt: now,
      updatedAt: now,
    }
  } else {
    if (title !== undefined) note.title = title
    if (content !== undefined) note.content = content
    note.updatedAt = now
  }

  await saveSlugNote(note)
  return { note }
}

export async function unlockSlugNote(slug, password) {
  const note = await getSlugNote(slug)
  if (!note) return { error: 'Note not found', status: 404 }
  if (!note.passwordHash) {
    return { error: 'This note is not password protected', status: 400 }
  }
  const valid = await verifyPassword(password, note.passwordHash)
  if (!valid) return { error: 'Incorrect password', status: 401 }
  return { note }
}

export async function lockSlugNote(slug, { password, email }, access) {
  const note = await getSlugNote(slug)
  if (!note) return { error: 'Note not found', status: 404 }
  if (!access.canEdit) return { error: 'Forbidden', status: 403 }
  if (note.ownerId || note.passwordHash) {
    return { error: 'Note is already locked', status: 409 }
  }
  if (typeof password !== 'string' || password.length < 1) {
    return { error: 'Password is required', status: 400 }
  }

  note.passwordHash = await hashPassword(password)
  let auth = null

  const trimmedEmail = typeof email === 'string' ? email.trim() : ''
  if (trimmedEmail) {
    if (!validateEmail(trimmedEmail)) {
      return { error: 'Invalid email', status: 400 }
    }
    const normalized = trimmedEmail.toLowerCase()
    let owner = await findUserByEmail(normalized)

    if (!owner) {
      const registered = await registerUser(normalized, password)
      if (registered.error) return { error: registered.error, status: registered.status }
      owner = await findUserByEmail(normalized)
      auth = { token: registered.token, user: registered.user }
    }

    note.ownerId = owner.id
    note.ownerEmail = normalized
    await addSlugToUserIndex(owner.id, slug)
  }

  note.updatedAt = Math.floor(Date.now() / 1000)
  await saveSlugNote(note)
  return { note, auth }
}

export async function listSlugNotesForUser(userId) {
  const slugs = await getUserSlugList(userId)
  const notes = await Promise.all(slugs.map((slug) => getSlugNote(slug)))
  return notes
    .filter((n) => n && n.ownerId === userId)
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .map((n) => ({
      id: `slug:${n.slug}`,
      slug: n.slug,
      ownerId: n.ownerId,
      title: n.title,
      content: n.content,
      createdAt: n.createdAt,
      updatedAt: n.updatedAt,
      isSlugNote: true,
    }))
}

export async function removeSlugFromUserIndex(userId, slug) {
  const list = await getUserSlugList(userId)
  await setJson(
    userSlugIndexKey(userId),
    list.filter((s) => s !== slug),
  )
}

export async function attachSlugNoteEmail(slug, { email, password }, access, sessionUser = null) {
  const note = await getSlugNote(slug)
  if (!note) return { error: 'Note not found', status: 404 }
  if (!access.canEdit) return { error: 'Forbidden', status: 403 }
  if (!note.passwordHash) {
    return { error: 'Lock this note with a password before linking an email', status: 400 }
  }
  if (note.ownerId) {
    return { error: 'Note is already linked to an account', status: 409 }
  }

  const normalized = sessionUser
    ? sessionUser.email
    : typeof email === 'string'
      ? email.trim().toLowerCase()
      : ''

  if (!normalized) return { error: 'Email is required', status: 400 }
  if (!validateEmail(normalized)) return { error: 'Invalid email', status: 400 }

  let auth = null
  let owner = await findUserByEmail(normalized)

  if (!owner) {
    if (typeof password !== 'string' || password.length < 1) {
      return { error: 'Enter your note password to create an account', status: 400 }
    }
    const valid = await verifyPassword(password, note.passwordHash)
    if (!valid) return { error: 'Incorrect password', status: 401 }
    const registered = await registerUser(normalized, password)
    if (registered.error) return { error: registered.error, status: registered.status }
    owner = await findUserByEmail(normalized)
    auth = { token: registered.token, user: registered.user }
  }

  note.ownerId = owner.id
  note.ownerEmail = normalized
  note.updatedAt = Math.floor(Date.now() / 1000)
  await addSlugToUserIndex(owner.id, slug)
  await saveSlugNote(note)
  return { note, auth }
}

export async function deleteSlugNote(slug, user) {
  const note = await getSlugNote(slug)
  if (!note) return { error: 'Note not found', status: 404 }
  if (!note.ownerId || note.ownerId !== user.id) {
    return { error: 'Forbidden', status: 403 }
  }
  await deleteKey(slugKey(slug))
  await removeSlugFromUserIndex(user.id, slug)
  return { ok: true }
}
