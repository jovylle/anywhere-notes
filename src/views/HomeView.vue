<template>
  <div class="min-h-screen flex flex-col bg-white">
    <header class="flex items-center justify-between px-4 md:px-8 py-4 border-b border-neutral-100">
      <span class="font-semibold text-lg">Anywhere Notes</span>
      <router-link
        v-if="isLoggedIn"
        to="/my-notes"
        class="text-sm font-medium text-neutral-700 hover:text-neutral-900"
      >
        My notes →
      </router-link>
      <router-link
        v-else
        to="/login"
        class="text-sm font-medium px-3 py-1.5 border border-neutral-300 rounded-lg hover:bg-neutral-50"
      >
        Log in
      </router-link>
    </header>

    <main class="flex-1 flex flex-col items-center justify-center px-4 py-12 md:py-20">
      <div class="w-full max-w-lg text-center">
        <h1 class="text-3xl md:text-4xl font-semibold tracking-tight text-neutral-900">
          Notes at any URL
        </h1>
        <p class="mt-3 text-neutral-500 text-base md:text-lg leading-relaxed">
          Open a link, start writing — no account required. Share a public pad, lock it with a password, or save it to your account later.
        </p>

        <form class="mt-10 flex flex-col sm:flex-row gap-2" @submit.prevent="openNote">
          <div class="flex-1 flex items-center rounded-xl border border-neutral-300 bg-neutral-50 overflow-hidden focus-within:border-neutral-500 focus-within:ring-1 focus-within:ring-neutral-500">
            <span class="pl-4 text-sm text-neutral-400 shrink-0 select-none">notes.uft1.com/</span>
            <input
              v-model="slugInput"
              type="text"
              placeholder="your-note"
              autocapitalize="off"
              autocorrect="off"
              spellcheck="false"
              class="flex-1 py-3 pr-4 bg-transparent text-base outline-none min-w-0"
            />
          </div>
          <button
            type="submit"
            class="px-6 py-3 bg-neutral-900 text-white rounded-xl font-medium hover:bg-neutral-800 shrink-0"
          >
            Open
          </button>
        </form>
        <p v-if="slugError" class="mt-2 text-sm text-red-600">{{ slugError }}</p>

        <div class="mt-12 grid sm:grid-cols-3 gap-6 text-left text-sm">
          <div>
            <p class="font-medium text-neutral-800">Public</p>
            <p class="mt-1 text-neutral-500">Anyone with the link can read and edit.</p>
          </div>
          <div>
            <p class="font-medium text-neutral-800">Lock</p>
            <p class="mt-1 text-neutral-500">Set a password; add your email to attach the note to your account and recover access later.</p>
          </div>
          <div>
            <p class="font-medium text-neutral-800">Your notebook</p>
            <p class="mt-1 text-neutral-500">Locked notes with your email appear in My notes when you log in.</p>
          </div>
        </div>

        <p v-if="!isLoggedIn" class="mt-10 text-sm text-neutral-500">
          Want a private notebook?
          <router-link to="/login" class="text-neutral-900 font-medium hover:underline">Log in</router-link>
          or
          <router-link to="/login" class="text-neutral-900 font-medium hover:underline">create an account</router-link>.
        </p>
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { getToken } from '../api/client.js'
import { useAuth } from '../composables/useAuth.js'

const router = useRouter()
const { fetchUser } = useAuth()

const slugInput = ref('')
const slugError = ref('')
const isLoggedIn = computed(() => !!getToken())

const SLUG_RE = /^[a-z0-9][a-z0-9_-]{0,62}$/

function normalizeSlug(raw) {
  return raw.trim().toLowerCase().replace(/\s+/g, '-')
}

function openNote() {
  slugError.value = ''
  const slug = normalizeSlug(slugInput.value)
  if (!slug) {
    slugError.value = 'Enter a note name'
    return
  }
  if (!SLUG_RE.test(slug)) {
    slugError.value = 'Use letters, numbers, hyphens, and underscores only'
    return
  }
  router.push({ name: 'slug-note', params: { slug } })
}

onMounted(async () => {
  await fetchUser()
  if (getToken()) {
    router.replace({ name: 'my-notes' })
  }
})
</script>
