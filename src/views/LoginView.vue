<template>
  <div class="min-h-screen flex items-center justify-center px-4 bg-neutral-50">
    <div class="w-full max-w-sm">
      <h1 class="text-2xl font-semibold text-center mb-1">Anywhere Notes</h1>
      <p class="text-sm text-neutral-500 text-center mb-8">
        Your notes on every device
      </p>

      <form class="space-y-4 bg-white p-6 rounded-xl border border-neutral-200 shadow-sm" @submit.prevent="onSubmit">
        <div>
          <label for="email" class="block text-sm font-medium text-neutral-700 mb-1">Email</label>
          <input
            id="email"
            v-model="email"
            type="email"
            autocomplete="email"
            required
            class="w-full px-3 py-2 border border-neutral-300 rounded-lg text-base focus:border-neutral-500"
          />
        </div>
        <div>
          <label for="password" class="block text-sm font-medium text-neutral-700 mb-1">Password</label>
          <input
            id="password"
            v-model="password"
            type="password"
            autocomplete="current-password"
            required
            minlength="6"
            class="w-full px-3 py-2 border border-neutral-300 rounded-lg text-base focus:border-neutral-500"
          />
        </div>

        <p v-if="errorMessage" class="text-sm text-red-600">{{ errorMessage }}</p>

        <div class="flex flex-col gap-2 pt-1">
          <button
            type="submit"
            :disabled="loading"
            class="w-full py-2.5 bg-neutral-900 text-white rounded-lg font-medium hover:bg-neutral-800 disabled:opacity-50"
          >
            {{ isRegister ? 'Create Account' : 'Login' }}
          </button>
          <button
            type="button"
            :disabled="loading"
            class="w-full py-2.5 border border-neutral-300 rounded-lg font-medium text-neutral-700 hover:bg-neutral-50 disabled:opacity-50"
            @click="toggleMode"
          >
            {{ isRegister ? 'Already have an account? Login' : 'Create Account' }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuth } from '../composables/useAuth.js'

const router = useRouter()
const route = useRoute()
const { login, register } = useAuth()

const email = ref('')
const password = ref('')
const isRegister = ref(false)
const loading = ref(false)
const errorMessage = ref('')

function toggleMode() {
  isRegister.value = !isRegister.value
  errorMessage.value = ''
}

async function onSubmit() {
  errorMessage.value = ''
  loading.value = true
  try {
    if (isRegister.value) {
      await register(email.value, password.value)
    } else {
      await login(email.value, password.value)
    }
    const redirect = route.query.redirect
    if (typeof redirect === 'string' && redirect.startsWith('/')) {
      router.push(redirect)
    } else {
      router.push({ name: 'my-notes' })
    }
  } catch (err) {
    errorMessage.value = err.message || 'Something went wrong'
  } finally {
    loading.value = false
  }
}
</script>
