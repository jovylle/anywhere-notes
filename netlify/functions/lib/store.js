import { getStore } from '@netlify/blobs'

const STORE_NAME = 'anywhere-notes'

export function getBlobStore() {
  return getStore(STORE_NAME)
}

export async function getJson(key) {
  const store = getBlobStore()
  const raw = await store.get(key, { type: 'text' })
  if (!raw) return null
  try {
    return JSON.parse(raw)
  } catch {
    return null
  }
}

export async function setJson(key, value) {
  const store = getBlobStore()
  await store.set(key, JSON.stringify(value))
}

export async function deleteKey(key) {
  const store = getBlobStore()
  await store.delete(key)
}
