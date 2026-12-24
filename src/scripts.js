import { codeTools } from './luau-tools.js'
import LuauCompiler from './luau.worker.js?worker&inline'
import { $, dialog, modal } from './ui.js'

const valid = 'Sintaks Luau valid.'
// Compile only, including for code received over MCP. The worker never runs user scripts.
export function checkSyntax(source) {
  return new Promise((resolve) => {
    let worker, timer
    function done(message) {
      clearTimeout(timer)
      worker?.terminate()
      resolve(message === valid ? '' : message)
    }
    try {
      worker = new LuauCompiler()
      timer = setTimeout(() => done('Batas waktu kompilasi tercapai.'), 15000)
      worker.onerror = () => done('Kompiler perangkat tidak tersedia.')
      worker.onmessage = (e) => done(e.data)
      worker.postMessage(source)
    } catch {
      done('Kompiler perangkat tidak tersedia.')
    }
  })
}

export async function compile(source) {
  const output = $('#output'),
    button = $('#compile'),
    code = $('#code')
  output.textContent = 'Memeriksa…'
  button.disabled = true
  const error = await checkSyntax(source)
  if (!output.isConnected) return
  button.disabled = false
  if (code && source !== code.value) return
  document.dispatchEvent(
    new CustomEvent('studio-log', { detail: { text: error || valid, error: !!error } }),
  )
  output.textContent = error || valid
  output.classList.toggle('invalid', !!error)
  if (code && error) {
    const line = Number(error.match(/:(\d+):/)?.[1])
    if (line) {
      $('#lineError').hidden = false
      $('#lineError').textContent = 'Ke baris ' + line
      $('#lineError').onclick = () => {
        const lines = source.split('\n')
        const start = lines.slice(0, line - 1).reduce((n, s) => n + s.length + 1, 0)
        code.focus()
        code.setSelectionRange(start, start + (lines[line - 1]?.length || 0))
        code.scrollTop = Math.max(0, (line - 3) * 20)
      }
    }
  }
}

export function openScript(item, edit) {
  modal(
    'Skrip Luau',
    `
    <div class="row" id="scriptHead"><i data-lucide="scroll-text"></i><span id="scriptTitle"></span><div class="spacer"></div><button id="toggleFind" title="Find / Replace (Ctrl+F)"><i data-lucide="search"></i></button></div>
    <div id="searchCode" class="row" hidden><input id="findText" placeholder="Find"><input id="replaceText" placeholder="Replace"><button id="findNext">Next</button><button id="replaceAll">All</button></div>
    <div id="source"><pre id="lines" aria-hidden="true"></pre><div id="writing"><pre id="highlight" aria-hidden="true"></pre><textarea id="code" aria-label="Kode Luau" rows="16" spellcheck="false" autocapitalize="off" autocomplete="off" wrap="off" maxlength="20000"></textarea></div></div><div id="hints"></div>
    <pre id="output" role="status"></pre>
    <div class="row"><button id="compile">Cek sintaks</button><button id="lineError" hidden></button><button id="keep" class="primary">Simpan</button></div>
  `,
  )
  const code = $('#code'),
    lines = $('#lines')
  $('#scriptTitle').textContent = item.name + ' / Script'
  const redraw = codeTools(code)
  code.value = item.script
  code.oninput = () => {
    $('#lineError').hidden = true
    $('#output').classList.remove('invalid')
    $('#output').textContent = 'Output · Skrip berjalan di Roblox.'
    const count = code.value.split('\n').length
    if (Number(lines.dataset.count) !== count) {
      lines.dataset.count = count
      lines.textContent = Array.from({ length: count }, (_, i) => i + 1).join('\n')
    }
    redraw()
  }
  code.oninput()
  $('#compile').onclick = () => compile(code.value)
  $('#keep').onclick = () => {
    if (edit({ script: code.value })) dialog.close()
  }
}
