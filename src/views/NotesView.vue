<template>
  <div class="h-screen flex flex-col md:flex-row overflow-hidden">
    <NotesSidebar
      :notes="notes"
      :filtered-notes="filteredNotes"
      :active-id="activeNoteId"
      v-model:search="searchQuery"
      :email="user?.email"
      :mobile-open="sidebarOpen"
      @select="selectNote"
      @open-slug="openSlugNote"
      @logout="onLogout"
      @close-mobile="sidebarOpen = false"
    />

    <main class="flex-1 flex flex-col min-w-0 bg-white">
      <header class="flex items-center gap-2 px-3 py-2 border-b border-neutral-200 md:hidden shrink-0">
        <button
          type="button"
          class="px-2 py-1 text-sm border border-neutral-300 rounded-lg"
          @click="sidebarOpen = true"
        >
          Notes
        </button>
        <SaveIndicator :status="saveStatus" class="ml-auto" />
      </header>

      <div v-if="!activeNote" class="flex-1 flex items-center justify-center text-neutral-400 text-sm px-4">
        <template v-if="loading">Loading notes...</template>
        <template v-else-if="notes.length === 0">
          <div class="w-full max-w-md text-center">
            <p class="mb-4 text-neutral-500">Open a note by URL — same as the home page.</p>
            <form class="flex flex-col sm:flex-row gap-2" @submit.prevent="submitEmptySlug">
              <div
                class="flex-1 flex items-center rounded-xl border border-neutral-300 bg-neutral-50 overflow-hidden focus-within:border-neutral-500 focus-within:ring-1 focus-within:ring-neutral-500"
              >
                <span class="pl-3 text-sm text-neutral-400 shrink-0 select-none">/</span>
                <input
                  v-model="emptySlugInput"
                  type="text"
                  placeholder="your-note"
                  autocapitalize="off"
                  autocorrect="off"
                  spellcheck="false"
                  class="flex-1 py-2.5 pr-3 bg-transparent text-base outline-none min-w-0"
                />
              </div>
              <button
                type="submit"
                class="px-5 py-2.5 bg-neutral-900 text-white rounded-xl font-medium hover:bg-neutral-800 shrink-0"
              >
                Open
              </button>
            </form>
            <p v-if="emptySlugError" class="mt-2 text-sm text-red-600">{{ emptySlugError }}</p>
          </div>
        </template>
        <template v-else>Select a note or open a new one from the sidebar</template>
      </div>

      <template v-else>
        <div class="hidden md:flex items-center justify-end px-4 py-2 border-b border-neutral-100 shrink-0">
          <SaveIndicator :status="saveStatus" />
          <button
            type="button"
            class="ml-4 text-sm text-red-600 hover:text-red-700"
            @click="deleteActiveNote"
          >
            Delete
          </button>
        </div>

        <div class="flex-1 flex flex-col overflow-hidden px-4 md:px-8 py-3 md:py-6">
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
            placeholder="Start writing..."
            class="flex-1 w-full resize-none text-base leading-relaxed text-neutral-800 placeholder:text-neutral-300 border-0 bg-transparent"
            @input="onEdit"
            @blur="saveNow"
          />
        </div>

        <div class="md:hidden flex items-center justify-between px-4 py-2 border-t border-neutral-200 shrink-0">
          <SaveIndicator :status="saveStatus" />
          <button type="button" class="text-sm text-red-600" @click="deleteActiveNote">Delete</button>
        </div>
      </template>
    </main>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import NotesSidebar from '../components/NotesSidebar.vue'
import SaveIndicator from '../components/SaveIndicator.vue'
import { notesApi, getToken } from '../api/client.js'
import { useAuth } from '../composables/useAuth.js'
import { useAutoSave } from '../composables/useAutoSave.js'
import { parseSlugInput } from '../utils/slug.js'

const router = useRouter()
const { user, fetchUser, logout } = useAuth()

const notes = ref([])
const activeNoteId = ref(null)
const searchQuery = ref('')
const loading = ref(true)
const sidebarOpen = ref(false)

const draft = ref({ title: '', content: '' })
const emptySlugInput = ref('')
const emptySlugError = ref('')

const activeNote = computed(() =>
  notes.value.find((n) => n.id === activeNoteId.value) ?? null,
)

const filteredNotes = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  if (!q) return notes.value
  return notes.value.filter(
    (n) =>
      (n.title || '').toLowerCase().includes(q) ||
      (n.content || '').toLowerCase().includes(q),
  )
})

async function persistNote() {
  if (!activeNoteId.value) return
  const payload = {
    title: draft.value.title || 'Untitled',
    content: draft.value.content ?? '',
  }
  const { note } = await notesApi.update(activeNoteId.value, payload)
  const idx = notes.value.findIndex((n) => n.id === note.id)
  if (idx >= 0) notes.value[idx] = note
  else notes.value.unshift(note)
}

const { saveStatus, schedule, saveNow } = useAutoSave({ save: persistNote })

function onEdit() {
  if (!activeNoteId.value) return
  const note = notes.value.find((n) => n.id === activeNoteId.value)
  if (note) {
    note.title = draft.value.title || 'Untitled'
    note.content = draft.value.content
  }
  schedule()
}

function syncDraftFromActive() {
  if (!activeNote.value) {
    draft.value = { title: '', content: '' }
    return
  }
  draft.value = {
    title: activeNote.value.title,
    content: activeNote.value.content,
  }
}

async function loadNotes() {
  loading.value = true
  try {
    const { notes: list } = await notesApi.list()
    notes.value = list
    if (list.length && !activeNoteId.value) {
      activeNoteId.value = list[0].id
    }
    syncDraftFromActive()
  } finally {
    loading.value = false
  }
}

function selectNote(id) {
  const note = notes.value.find((n) => n.id === id)
  if (note?.isSlugNote && note.slug) {
    router.push({ name: 'slug-note', params: { slug: note.slug } })
    return
  }
  if (id === activeNoteId.value) {
    sidebarOpen.value = false
    return
  }
  saveNow().catch(() => {})
  activeNoteId.value = id
  syncDraftFromActive()
  sidebarOpen.value = false
}

function openSlugNote(slug) {
  sidebarOpen.value = false
  router.push({ name: 'slug-note', params: { slug } })
}

function submitEmptySlug() {
  emptySlugError.value = ''
  const result = parseSlugInput(emptySlugInput.value)
  if (result.error) {
    emptySlugError.value = result.error
    return
  }
  openSlugNote(result.slug)
}

async function deleteActiveNote() {
  if (!activeNoteId.value) return
  if (!confirm('Delete this note?')) return
  const id = activeNoteId.value
  await notesApi.remove(id)
  notes.value = notes.value.filter((n) => n.id !== id)
  activeNoteId.value = notes.value[0]?.id ?? null
  syncDraftFromActive()
}

function onLogout() {
  logout()
  router.push({ name: 'login' })
}

function onBeforeUnload() {
  if (!activeNoteId.value || !getToken()) return
  fetch(`/api/notes/${activeNoteId.value}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${getToken()}`,
    },
    body: JSON.stringify({
      title: draft.value.title || 'Untitled',
      content: draft.value.content ?? '',
    }),
    keepalive: true,
  })
}

watch(activeNoteId, () => syncDraftFromActive())

onMounted(async () => {
  await fetchUser()
  if (!user.value) {
    router.replace({ name: 'login' })
    return
  }
  await loadNotes()
  window.addEventListener('beforeunload', onBeforeUnload)
})

onBeforeUnmount(() => {
  window.removeEventListener('beforeunload', onBeforeUnload)
  saveNow().catch(() => {})
})
</script>
