import { ref, onBeforeUnmount } from 'vue'

export function useAutoSave({ save, delayMs = 2000 }) {
  const saveStatus = ref('idle') // idle | saving | saved
  let timer = null
  let pending = false

  async function flush() {
    if (!pending) return
    pending = false
    saveStatus.value = 'saving'
    try {
      await save()
      saveStatus.value = 'saved'
    } catch {
      saveStatus.value = 'idle'
      throw new Error('Save failed')
    }
  }

  function schedule() {
    pending = true
    saveStatus.value = 'idle'
    clearTimeout(timer)
    timer = setTimeout(flush, delayMs)
  }

  function saveNow() {
    clearTimeout(timer)
    pending = true
    return flush()
  }

  onBeforeUnmount(() => {
    clearTimeout(timer)
  })

  return {
    saveStatus,
    schedule,
    saveNow,
  }
}
