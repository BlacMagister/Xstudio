import { LuauState } from 'luau-web'

import { session } from './runtime.js'
let run
// Compilation is the default for analysis, imports and MCP. Interactive
// requests run in a separate short-lived worker with an explicit command.

self.onmessage = async ({ data }) => {
  if (data.action === 'evaluate') {
    try {
      if (typeof data.source !== 'string' || data.source.length > 20000)
        throw Error('Ukuran kode melebihi batas.')
      run ??= await session(await LuauState.createAsync())
      self.postMessage(await run(data.source, data.expression, data.parent))
    } catch (e) {
      self.postMessage({ ok: false, text: String(e.message).slice(0, 1500) })
    }
    return
  }
  let vm
  try {
    vm = await LuauState.createAsync()
    const errors = []
    for (const [index, source] of data.sources.entries()) {
      if (!source) continue
      try {
        vm.loadstring(source, data.single ? 'Script' : 'Objek ' + index, true)
      } catch (e) {
        errors.push({
          index,
          line: Number(e.message.match(/:(\d+):/)?.[1]) || 1,
          message: 'Luau · ' + e.message,
        })
        if (!data.collect) break
      }
    }
    self.postMessage({ errors })
  } catch (e) {
    self.postMessage({ failure: 'Kompiler Luau tidak tersedia.' })
  } finally {
    vm?.destroy()
  }
}
