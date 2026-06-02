<template>
  <aside
    class="flex flex-col border-r border-neutral-200 bg-neutral-50/80 h-full"
    :class="{ 'hidden md:flex': !mobileOpen, 'flex fixed inset-0 z-30 md:relative md:inset-auto': mobileOpen }"
  >
    <div class="p-3 border-b border-neutral-200 space-y-2 bg-white md:bg-transparent">
      <div class="flex items-center justify-between md:hidden">
        <span class="font-semibold text-sm">Notes</span>
        <button type="button" class="text-sm text-neutral-500 px-2" @click="$emit('close-mobile')">
          Done
        </button>
      </div>
      <input
        :value="search"
        type="search"
        placeholder="Search notes..."
        class="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg bg-white"
        @input="$emit('update:search', $event.target.value)"
      />
      <form class="space-y-1.5" @submit.prevent="submitNewNote">
        <div
          class="flex items-center rounded-lg border border-neutral-300 bg-white overflow-hidden focus-within:border-neutral-500 focus-within:ring-1 focus-within:ring-neutral-500"
        >
          <span class="pl-2.5 text-xs text-neutral-400 shrink-0 select-none">/</span>
          <input
            v-model="slugInput"
            type="text"
            placeholder="your-note"
            autocapitalize="off"
            autocorrect="off"
            spellcheck="false"
            class="flex-1 py-2 pr-2 text-sm bg-transparent outline-none min-w-0"
          />
        </div>
        <button
          type="submit"
          class="w-full py-2 text-sm font-medium bg-neutral-900 text-white rounded-lg hover:bg-neutral-800"
        >
          Open note
        </button>
        <p v-if="slugError" class="text-xs text-red-600">{{ slugError }}</p>
      </form>
    </div>

    <ul class="flex-1 overflow-y-auto p-2 space-y-0.5">
      <li v-if="filteredNotes.length === 0" class="px-3 py-6 text-sm text-neutral-400 text-center">
        {{ search ? 'No matches' : 'No notes yet' }}
      </li>
      <li v-for="note in filteredNotes" :key="note.id">
        <button
          type="button"
          class="w-full text-left px-3 py-2.5 rounded-lg text-sm transition-colors"
          :class="
            note.id === activeId
              ? 'bg-white shadow-sm border border-neutral-200 font-medium'
              : 'hover:bg-white/70 text-neutral-700'
          "
          @click="$emit('select', note.id)"
        >
          <span class="block truncate">{{ note.title || 'Untitled' }}</span>
          <span class="block truncate text-xs text-neutral-400 mt-0.5">
            {{ preview(note.content) }}
          </span>
        </button>
      </li>
    </ul>

    <div class="p-3 border-t border-neutral-200 text-xs text-neutral-500 flex items-center justify-between bg-white md:bg-transparent">
      <span class="truncate">{{ email }}</span>
      <button type="button" class="text-neutral-600 hover:text-neutral-900 shrink-0 ml-2" @click="$emit('logout')">
        Log out
      </button>
    </div>
  </aside>
  <div
    v-if="mobileOpen"
    class="fixed inset-0 bg-black/20 z-20 md:hidden"
    @click="$emit('close-mobile')"
  />
</template>

<script setup>
import { ref } from 'vue'
import { parseSlugInput } from '../utils/slug.js'

const slugInput = ref('')
const slugError = ref('')

defineProps({
  notes: { type: Array, default: () => [] },
  filteredNotes: { type: Array, default: () => [] },
  activeId: { type: String, default: null },
  search: { type: String, default: '' },
  email: { type: String, default: '' },
  mobileOpen: { type: Boolean, default: false },
})

const emit = defineEmits(['select', 'open-slug', 'logout', 'update:search', 'close-mobile'])

function submitNewNote() {
  slugError.value = ''
  const result = parseSlugInput(slugInput.value)
  if (result.error) {
    slugError.value = result.error
    return
  }
  slugInput.value = ''
  emit('open-slug', result.slug)
}

function preview(content) {
  const text = (content || '').replace(/\s+/g, ' ').trim()
  return text.slice(0, 60) || 'No additional text'
}
</script>
