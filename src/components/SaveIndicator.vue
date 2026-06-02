<template>
  <span class="text-xs text-neutral-400 tabular-nums min-w-[4.5rem] text-right">
    <template v-if="status === 'saving'">Saving...</template>
    <template v-else-if="status === 'saved'">Saved</template>
  </span>
</template>

<script setup>
defineProps({
  status: {
    type: String,
    default: 'idle',
  },
})
</script>
