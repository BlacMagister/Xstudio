import { LuauState } from 'luau-web'

// Compile only. Never execute project code or expose Android APIs to scripts.
self.onmessage = async ({ data }) => {
  let vm
  try {
    vm = await LuauState.createAsync()
    const queue = typeof data === 'string' ? [data] : data
    for (const [index, source] of queue.entries())
      if (source)
        vm.loadstring(source, typeof data === 'string' ? 'Script' : 'Objek ' + index, true)
    self.postMessage('Sintaks Luau valid.')
  } catch (e) {
    self.postMessage('Luau · ' + e.message)
  } finally {
    vm?.destroy()
  }
}
