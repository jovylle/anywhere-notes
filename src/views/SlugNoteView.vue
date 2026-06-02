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
          <p class="text-sm text-neutral-500 mt-1">Enter the note password to open and edit.</p>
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
        <p
          v-if="noteMeta?.hasRecovery"
          class="text-center text-sm text-neutral-500 pt-1"
        >
          Tied to an account?
          <router-link
            :to="{ name: 'login', query: { redirect: `/${slug}` } }"
            class="text-neutral-900 font-medium hover:underline"
          >
            Log in
          </router-link>
          instead.
        </p>
      </form>
    </div>

    <template v-else>
      <div
        v-if="canSecure"
        class="px-4 py-2 border-b border-neutral-100 flex flex-wrap gap-2 items-center bg-neutral-50/80"
      >
        <button
          v-if="noteMeta?.access === 'public' || noteMeta?.access === 'new'"
          type="button"
          class="text-xs px-3 py-1.5 border border-neutral-300 rounded-lg hover:bg-white"
          @click="openLockDialog"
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

      <div
        v-if="needsEmailLink"
        class="px-4 py-3 border-b border-amber-100 bg-amber-50/80"
      >
        <form
          class="max-w-3xl mx-auto w-full flex flex-col sm:flex-row sm:flex-wrap gap-2 sm:items-end"
          @submit.prevent="submitAttachEmail"
        >
          <div class="flex-1 min-w-[12rem]">
            <p class="text-sm font-medium text-amber-950">Link to your account</p>
            <p class="text-xs text-amber-800/80 mt-0.5">
              Add your email so this note shows in My notes and you can recover access later.
            </p>
          </div>
          <div v-if="!isLoggedIn" class="flex-1 min-w-[10rem]">
            <label class="sr-only" for="attach-email">Email</label>
            <input
              id="attach-email"
              v-model="attachEmailInput"
              type="email"
              autocomplete="email"
              placeholder="you@example.com"
              class="w-full px-3 py-2 text-sm border border-amber-200 rounded-lg bg-white"
              required
            />
          </div>
          <div v-if="!isLoggedIn" class="flex-1 min-w-[10rem]">
            <label class="sr-only" for="attach-password">Note password</label>
            <input
              id="attach-password"
              v-model="attachPasswordInput"
              type="password"
              placeholder="Note password (new accounts)"
              class="w-full px-3 py-2 text-sm border border-amber-200 rounded-lg bg-white"
            />
          </div>
          <p v-if="attachError" class="w-full text-sm text-red-600">{{ attachError }}</p>
          <button
            type="submit"
            class="shrink-0 px-4 py-2 text-sm font-medium bg-amber-900 text-white rounded-lg hover:bg-amber-950"
            :disabled="attachSaving"
          >
            {{ isLoggedIn ? 'Link to my account' : 'Link email' }}
          </button>
        </form>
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

    <dialog
      v-if="showLock"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30"
      open
      @click.self="showLock = false"
    >
      <form class="bg-white rounded-xl p-6 w-full max-w-sm shadow-lg space-y-3" @submit.prevent="submitLock">
        <h3 class="font-semibold">Lock with password</h3>
        <p class="text-sm text-neutral-500">
          The note will require this password to open. Add your email to attach it to your account and recover the password later.
        </p>
        <div>
          <label class="block text-sm font-medium text-neutral-700 mb-1">Password</label>
          <input
            v-model="lockPassword"
            type="password"
            class="w-full px-3 py-2 border border-neutral-300 rounded-lg"
            placeholder="Note password"
            required
            minlength="1"
          />
        </div>
        <div>
          <label class="block text-sm font-medium text-neutral-700 mb-1">
            Email <span class="font-normal text-neutral-400">(optional)</span>
          </label>
          <input
            v-model="lockEmail"
            type="email"
            autocomplete="email"
            class="w-full px-3 py-2 border border-neutral-300 rounded-lg"
            placeholder="you@example.com"
          />
          <p class="text-xs text-neutral-500 mt-1">
            Links this note to your account. New accounts use the same password above. Password reset by email coming soon.
          </p>
        </div>
        <p v-if="lockError" class="text-sm text-red-600">{{ lockError }}</p>
        <div class="flex gap-2 pt-1">
          <button type="button" class="flex-1 py-2 border rounded-lg" @click="showLock = false">Cancel</button>
          <button type="submit" class="flex-1 py-2 bg-neutral-900 text-white rounded-lg">Lock</button>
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
  setToken,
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
const gate = ref(null)
const passwordInput = ref('')
const lockPassword = ref('')
const lockEmail = ref('')
const showLock = ref(false)
const errorMessage = ref('')
const lockError = ref('')
const attachEmailInput = ref('')
const attachPasswordInput = ref('')
const attachError = ref('')
const attachSaving = ref(false)

const isLoggedIn = computed(() => !!getToken())
const canSecure = computed(() => noteMeta.value?.canEdit && gate.value === null)
const needsEmailLink = computed(
  () =>
    gate.value === null &&
    noteMeta.value?.canEdit &&
    noteMeta.value?.hasPassword &&
    !noteMeta.value?.hasRecovery,
)
const accessLabel = computed(() => {
  const a = noteMeta.value?.access
  if (a === 'public' || a === 'new') return a === 'new' ? 'New' : 'Public'
  if (a === 'password') return 'Locked'
  if (a === 'owned') return 'Yours'
  return ''
})

function openLockDialog() {
  lockError.value = ''
  lockPassword.value = ''
  lockEmail.value = user.value?.email ?? ''
  showLock.value = true
}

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
    gate.value = 'password'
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

async function submitAttachEmail() {
  attachError.value = ''
  attachSaving.value = true
  try {
    const payload = isLoggedIn.value
      ? {}
      : {
          email: attachEmailInput.value.trim(),
          password: attachPasswordInput.value || undefined,
        }
    const { note, auth } = await slugNotesApi.attachEmail(slug.value, payload)
    if (auth?.token) {
      setToken(auth.token)
      await fetchUser()
    }
    attachEmailInput.value = ''
    attachPasswordInput.value = ''
    applyNote(note)
  } catch (err) {
    attachError.value = err.message
  } finally {
    attachSaving.value = false
  }
}

async function submitLock() {
  lockError.value = ''
  try {
    const { noteAccessToken, note, auth } = await slugNotesApi.lock(slug.value, {
      password: lockPassword.value,
      email: lockEmail.value.trim() || undefined,
    })
    if (auth?.token) {
      setToken(auth.token)
      await fetchUser()
    }
    setNoteAccessToken(slug.value, noteAccessToken)
    showLock.value = false
    lockPassword.value = ''
    lockEmail.value = ''
    applyNote(note)
  } catch (err) {
    lockError.value = err.message
  }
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

watch(user, (me) => {
  if (me?.email && !attachEmailInput.value) {
    attachEmailInput.value = me.email
  }
})

onMounted(async () => {
  await fetchUser()
  if (user.value?.email) {
    attachEmailInput.value = user.value.email
  }
  await loadNote()
  window.addEventListener('beforeunload', onBeforeUnload)
})

onBeforeUnmount(() => {
  window.removeEventListener('beforeunload', onBeforeUnload)
  saveNow().catch(() => {})
})
</script>
