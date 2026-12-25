import LuauCompiler from './luau.worker.js?worker&inline'
import { $, dialog, modal } from './ui.js'

export const valid = 'Sintaks Luau valid.'
export function analyze(sources, { single = false, collect = true } = {}) {
  return new Promise((resolve) => {
    let worker, timer
    function done(result) {
      clearTimeout(timer)
      worker?.terminate()
      resolve(result)
    }
    try {
      worker = new LuauCompiler()
      timer = setTimeout(() => done({ failure: 'Batas waktu kompilasi tercapai.' }), 15000)
      worker.onerror = () => done({ failure: 'Kompiler perangkat tidak tersedia.' })
      worker.onmessage = (e) => done(e.data)
      worker.postMessage({ sources, single, collect })
    } catch {
      done({ failure: 'Kompiler perangkat tidak tersedia.' })
    }
  })
}
export async function checkSyntax(source) {
  const single = typeof source === 'string'
  const result = await analyze(single ? [source] : source, { single, collect: false })
  return result.failure || result.errors[0]?.message || ''
}

export function report(text, error) {
  document.dispatchEvent(new CustomEvent('studio-log', { detail: { text, error } }))
}
export function checkProject(items, open) {
  const scripts = items.map((o) => o.script)
  const count = scripts.filter(Boolean).length
  modal(
    'Analisis Luau',
    '<p>' +
      count +
      ' skrip · Pemeriksaan sintaks lokal</p><pre id="output"></pre><div id="projectIssues"></div><button id="compile">Periksa lagi</button>',
  )
  const button = $('#compile'),
    output = $('#output'),
    list = $('#projectIssues')
  if (!count) {
    output.textContent = 'Belum ada skrip. Pilih objek dan buka Luau untuk menambahkan skrip.'
    button.hidden = true
    return
  }
  button.onclick = async () => {
    button.disabled = true
    list.replaceChildren()
    output.textContent = 'Memeriksa…'
    const { failure, errors = [] } = await analyze(scripts)
    if (!dialog.open || !button.isConnected) return
    button.disabled = false
    output.textContent =
      failure || (errors.length ? errors.length + ' skrip perlu diperbaiki.' : valid)
    output.classList.toggle('invalid', !!failure || !!errors.length)
    report(output.textContent, !!failure || !!errors.length)
    for (const { index, line, message } of errors) {
      const row = document.createElement('button')
      row.className = 'problem'
      row.textContent = items[index].name + ' · ' + line + '  ' + message
      row.onclick = () => open(index, { line })
      list.append(row)
    }
  }
  button.click()
}
