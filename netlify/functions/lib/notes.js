import { getJson, setJson, deleteKey } from './store.js'
import { userNotesIndexKey, createId } from './users.js'
import { listSlugNotesForUser } from './slugNotes.js'

function noteKey(noteId) {
  return `notes/${noteId}`
}

async function getUserNoteIds(userId) {
  const ids = await getJson(userNotesIndexKey(userId))
  return Array.isArray(ids) ? ids : []
}

async function setUserNoteIds(userId, ids) {
  await setJson(userNotesIndexKey(userId), ids)
}

export async function listNotesForUser(userId) {
  const ids = await getUserNoteIds(userId)
  const notes = await Promise.all(
    ids.map(async (id) => {
      const note = await getJson(noteKey(id))
      return note
    }),
  )
  const privateNotes = notes
    .filter(Boolean)
    .filter((n) => n.ownerId === userId)
  const slugNotes = await listSlugNotesForUser(userId)
  return [...slugNotes, ...privateNotes].sort((a, b) => b.updatedAt - a.updatedAt)
}

export async function getNote(noteId) {
  return getJson(noteKey(noteId))
}

export async function createNote(userId, title = 'Untitled') {
  const now = Math.floor(Date.now() / 1000)
  const note = {
    id: createId('note'),
    ownerId: userId,
    title: title || 'Untitled',
    content: '',
    createdAt: now,
    updatedAt: now,
  }

  await setJson(noteKey(note.id), note)

  const ids = await getUserNoteIds(userId)
  ids.unshift(note.id)
  await setUserNoteIds(userId, ids)

  return note
}

export async function updateNote(noteId, userId, { title, content }) {
  const note = await getNote(noteId)
  if (!note || note.ownerId !== userId) {
    return { error: 'Note not found', status: 404 }
  }

  if (title !== undefined) note.title = title
  if (content !== undefined) note.content = content
  note.updatedAt = Math.floor(Date.now() / 1000)

  await setJson(noteKey(noteId), note)
  return { note }
}

export async function deleteNote(noteId, userId) {
  const note = await getNote(noteId)
  if (!note || note.ownerId !== userId) {
    return { error: 'Note not found', status: 404 }
  }

  await deleteKey(noteKey(noteId))

  const ids = await getUserNoteIds(userId)
  await setUserNoteIds(
    userId,
    ids.filter((id) => id !== noteId),
  )

  return { ok: true }
}
