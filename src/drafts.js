// Keep one local recovery slot. Match the complete autosaved project so that
// object indices from another project can never receive recovered text.
export function drafts(project, items, dirty, docs, warn) {
  const slot = 'xstudio-source-draft-v1'
  const base = JSON.stringify(project)
  let timer,
    hasDraft = false
  try {
    const saved = JSON.parse(localStorage.getItem(slot))
    if (saved?.base === base && Array.isArray(saved.changes)) {
      for (const { i, text } of saved.changes) {
        if (
          !Number.isInteger(i) ||
          !items[i] ||
          typeof text !== 'string' ||
          text.length > 20000 ||
          items[i].script === text
        )
          continue
        docs.set(i, { text, x: 0, y: 0, start: 0, end: 0 })
        hasDraft = true
      }
    }
  } catch {}
  function clear() {
    clearTimeout(timer)
    if (!hasDraft) return
    try {
      localStorage.removeItem(slot)
      hasDraft = false
    } catch {
      warn()
    }
  }
  function flush() {
    clearTimeout(timer)
    const changes = dirty().map((i) => ({ i, text: docs.get(i).text }))
    if (!changes.length) {
      clear()
      return
    }
    try {
      localStorage.setItem(slot, JSON.stringify({ base, changes }))
      hasDraft = true
    } catch {
      warn()
    }
  }
  function schedule() {
    clearTimeout(timer)
    timer = setTimeout(flush, 180)
  }
  function hidden() {
    if (document.hidden) flush()
  }
  document.addEventListener('visibilitychange', hidden)
  window.addEventListener('pagehide', flush)
  function finish() {
    document.removeEventListener('visibilitychange', hidden)
    window.removeEventListener('pagehide', flush)
    clear()
  }
  return { schedule, finish, recovered: hasDraft }
}
