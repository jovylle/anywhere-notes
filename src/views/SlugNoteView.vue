<template>
  <div class="min-h-screen flex flex-col bg-white">
    <header class="flex items-center gap-3 px-4 py-3 border-b border-neutral-200 shrink-0">
      <router-link
        :to="isLoggedIn ? '/my-notes' : '/'"
        class="text-sm text-neutral-500 hover:text-neutral-800"
      >
        {{ isLoggedIn ? 'My notes' : 'Home' }}
      </router-link>
      <span class="text-neutral-300">/</span>
      <span class="text-sm font-medium truncate">{{ slug }}</span>
      <div class="ml-auto flex items-center gap-3">
        <SaveIndicator :status="saveStatus" />
        <span
          v-if="accessLabel"
          class="text-xs px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-600"
        >
          {{ accessLabel }}
        </span>
      </div>
    </header>

    <div v-if="loading" class="flex-1 flex items-center justify-center text-neutral-400 text-sm">
      Loading…
    </div>

  <div
      v-else-if="gate === 'password'"
      class="flex-1 flex items-center justify-center px-4"
    >
      <form class="w-full max-w-sm space-y-4" @submit.prevent="submitPassword">
        <div class="text-center">
          <h2 class="text-lg font-semibold">Password required</h2>
          <p class="text-sm text-neutral-500 mt-1">This note is protected. Enter the link password.</p>
        </div>
        <input
          v-model="passwordInput"
          type="password"
          placeholder="Note password"
          class="w-full px-3 py-2 border border-neutral-300 rounded-lg"
          autofocus
        />
        <p v-if="errorMessage" class="text-sm text-red-600">{{ errorMessage }}</p>
        <button
          type="submit"
          class="w-full py-2.5 bg-neutral-900 text-white rounded-lg font-medium"
        >
          Unlock
        </button>
      </form>
    </div>

    <div
      v-else-if="gate === 'login'"
      class="flex-1 flex items-center justify-center px-4"
    >
      <div class="w-full max-w-sm text-center space-y-4">
        <h2 class="text-lg font-semibold">Account required</h2>
        <p class="text-sm text-neutral-500">
          This note is secured to an account. Log in as the owner to view and edit.
        </p>
        <router-link
          :to="{ name: 'login', query: { redirect: `/${slug}` } }"
          class="inline-block px-4 py-2.5 bg-neutral-900 text-white rounded-lg text-sm font-medium"
        >
          Log in
        </router-link>
      </div>
    </div>

    <template v-else>
      <div
        v-if="canSecure"
        class="px-4 py-2 border-b border-neutral-100 flex flex-wrap gap-2 items-center bg-neutral-50/80"
      >
        <button
          v-if="isLoggedIn && noteMeta?.access === 'public'"
          type="button"
          class="text-xs px-3 py-1.5 border border-neutral-300 rounded-lg hover:bg-white"
          @click="showClaim = true"
        >
          Secure to my account
        </button>
        <button
          v-if="noteMeta?.access === 'public'"
          type="button"
          class="text-xs px-3 py-1.5 border border-neutral-300 rounded-lg hover:bg-white"
          @click="showLock = true"
        >
          Lock with password
        </button>
        <button
          v-if="noteMeta?.isOwner"
          type="button"
          class="text-xs px-3 py-1.5 text-red-600 border border-red-200 rounded-lg hover:bg-red-50"
          @click="deleteNote"
        >
          Delete
        </button>
      </div>

      <div class="flex-1 flex flex-col overflow-hidden px-4 md:px-12 py-4 md:py-8 max-w-3xl mx-auto w-full">
        <input
          v-model="draft.title"
          type="text"
          placeholder="Title"
          class="text-2xl md:text-3xl font-semibold w-full mb-3 border-0 bg-transparent placeholder:text-neutral-300"
          @input="onEdit"
          @blur="saveNow"
        />
        <textarea
          v-model="draft.content"
          placeholder="Start writing…"
          class="flex-1 min-h-[50vh] w-full resize-none text-base leading-relaxed text-neutral-800 placeholder:text-neutral-300 border-0 bg-transparent"
          @input="onEdit"
          @blur="saveNow"
        />
      </div>
    </template>

    <dialog v-if="showLock" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30" open @click.self="showLock = false">
      <form class="bg-white rounded-xl p-6 w-full max-w-sm shadow-lg space-y-3" @submit.prevent="submitLock">
        <h3 class="font-semibold">Lock with password</h3>
        <p class="text-sm text-neutral-500">Anyone with this password can open and edit the note.</p>
        <input
          v-model="lockPassword"
          type="password"
          class="w-full px-3 py-2 border border-neutral-300 rounded-lg"
          placeholder="New password"
          required
        />
        <div class="flex gap-2 pt-1">
          <button type="button" class="flex-1 py-2 border rounded-lg" @click="showLock = false">Cancel</button>
          <button type="submit" class="flex-1 py-2 bg-neutral-900 text-white rounded-lg">Lock</button>
        </div>
      </form>
    </dialog>

    <dialog v-if="showClaim" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30" open @click.self="showClaim = false">
      <form class="bg-white rounded-xl p-6 w-full max-w-sm shadow-lg space-y-3" @submit.prevent="submitClaim">
        <h3 class="font-semibold">Secure to my account</h3>
        <p class="text-sm text-neutral-500">Only you can open this note after logging in. Others lose access.</p>
        <input
          v-model="claimExtraPassword"
          type="password"
          class="w-full px-3 py-2 border border-neutral-300 rounded-lg"
          placeholder="Optional extra password"
        />
        <div class="flex gap-2 pt-1">
          <button type="button" class="flex-1 py-2 border rounded-lg" @click="showClaim = false">Cancel</button>
          <button type="submit" class="flex-1 py-2 bg-neutral-900 text-white rounded-lg">Secure</button>
        </div>
      </form>
    </dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import SaveIndicator from '../components/SaveIndicator.vue'
import {
  slugNotesApi,
  getToken,
  setNoteAccessToken,
  getNoteAccessToken,
} from '../api/client.js'
import { useAuth } from '../composables/useAuth.js'
import { useAutoSave } from '../composables/useAutoSave.js'

const route = useRoute()
const router = useRouter()
const { fetchUser, user } = useAuth()

const slug = computed(() => String(route.params.slug || '').toLowerCase())
const loading = ref(true)
const noteMeta = ref(null)
const draft = ref({ title: '', content: '' })
const gate = ref(null) // null | 'password' | 'login'
const passwordInput = ref('')
const lockPassword = ref('')
const claimExtraPassword = ref('')
const showLock = ref(false)
const showClaim = ref(false)
const errorMessage = ref('')

const isLoggedIn = computed(() => !!getToken())
const canSecure = computed(() => noteMeta.value?.canEdit && gate.value === null)
const accessLabel = computed(() => {
  const a = noteMeta.value?.access
  if (a === 'public') return 'Public'
  if (a === 'password') return 'Password'
  if (a === 'owned') return 'Private'
  if (a === 'new') return 'New'
  return ''
})

async function persistNote() {
  const { note } = await slugNotesApi.save(slug.value, {
    title: draft.value.title || slug.value,
    content: draft.value.content ?? '',
  })
  noteMeta.value = note
}

const { saveStatus, schedule, saveNow } = useAutoSave({ save: persistNote })

function applyNote(note) {
  noteMeta.value = note
  if (!note.exists) {
    gate.value = null
    draft.value = { title: slug.value, content: '' }
    return
  }
  if (note.locked) {
    if (note.access === 'owned') gate.value = 'login'
    else if (note.access === 'password') gate.value = 'password'
    return
  }
  gate.value = null
  draft.value = {
    title: note.title ?? slug.value,
    content: note.content ?? '',
  }
}

async function loadNote() {
  loading.value = true
  errorMessage.value = ''
  try {
    const { note } = await slugNotesApi.get(slug.value)
    applyNote(note)
  } catch (err) {
    errorMessage.value = err.message
  } finally {
    loading.value = false
  }
}

function onEdit() {
  if (gate.value) return
  schedule()
}

async function submitPassword() {
  errorMessage.value = ''
  try {
    const { noteAccessToken, note } = await slugNotesApi.unlock(slug.value, passwordInput.value)
    setNoteAccessToken(slug.value, noteAccessToken)
    passwordInput.value = ''
    applyNote(note)
  } catch (err) {
    errorMessage.value = err.message
  }
}

async function submitLock() {
  await slugNotesApi.lock(slug.value, lockPassword.value)
  setNoteAccessToken(slug.value, null)
  showLock.value = false
  lockPassword.value = ''
  await loadNote()
  gate.value = 'password'
}

async function submitClaim() {
  if (!isLoggedIn.value) {
    router.push({ name: 'login', query: { redirect: `/${slug.value}` } })
    return
  }
  const { note } = await slugNotesApi.claim(
    slug.value,
    claimExtraPassword.value || undefined,
  )
  showClaim.value = false
  claimExtraPassword.value = ''
  applyNote(note)
}

async function deleteNote() {
  if (!confirm('Delete this note permanently?')) return
  await slugNotesApi.remove(slug.value)
  router.push({ name: 'my-notes' })
}

function onBeforeUnload() {
  if (gate.value || !noteMeta.value?.canEdit) return
  const token = getToken()
  const noteAccess = getNoteAccessToken(slug.value)
  const headers = { 'Content-Type': 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`
  if (noteAccess) headers['X-Note-Access'] = noteAccess
  fetch(`/api/s/${encodeURIComponent(slug.value)}`, {
    method: 'PUT',
    headers,
    body: JSON.stringify({
      title: draft.value.title || slug.value,
      content: draft.value.content ?? '',
    }),
    keepalive: true,
  })
}

watch(slug, () => {
  gate.value = null
  loadNote()
})

onMounted(async () => {
  await fetchUser()
  await loadNote()
  window.addEventListener('beforeunload', onBeforeUnload)
})

onBeforeUnmount(() => {
  window.removeEventListener('beforeunload', onBeforeUnload)
  saveNow().catch(() => {})
})
</script>
