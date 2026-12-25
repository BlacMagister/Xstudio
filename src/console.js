import LuauWorker from './luau.worker.js?worker&inline'
import { $, icon, dialog } from './ui.js'

export const consoleMarkup = `
  <div id="repl" hidden>
    <div id="transcript" role="log"><div class="notice">Luau lokal · math, string, table. API Roblox memerlukan Studio resmi.</div></div>
    <form id="consoleInput">
      <label for="promptLuau">›</label>
      <input id="promptLuau" aria-label="Perintah Luau" placeholder="Ketik ekspresi atau perintah" maxlength="2000" spellcheck="false" autocapitalize="off" autocomplete="off">
      <button type="submit" id="sendLuau" title="Jalankan perintah">${icon('arrow-up')}</button>
      <button type="button" id="vars" title="Environment">${icon('braces')}</button>
      <button type="button" id="recentCode" title="Riwayat perintah">${icon('history')}</button>
      <button type="button" id="resetSession" title="Reset sesi Luau">${icon('rotate-cw')}</button>
    </form>
  </div>`

export function consoleSession({ code, result, side, parent }) {
  const transcript = $('#transcript'),
    environment = $('#envList'),
    history = $('#cmdList'),
    prompt = $('#promptLuau')
  const cmds = []
  let index = 0,
    worker,
    timer,
    busy = false
  function write(text, cls = '') {
    const row = document.createElement('div')
    row.className = cls
    row.textContent = text
    transcript.append(row)
    while (transcript.childElementCount > 160) transcript.firstChild.remove()
    transcript.scrollTop = transcript.scrollHeight
  }
  function showVars(variables = '') {
    environment.replaceChildren()
    if (!variables)
      environment.innerHTML =
        '<p>Variabel global muncul setelah Run. Variabel local hanya hidup dalam satu eksekusi.</p>'
    else
      for (const variable of variables.split('\n')) {
        const [name, type, value] = variable.split('\t')
        const row = document.createElement('div')
        row.innerHTML = '<strong></strong><small></small><code></code>'
        row.firstChild.textContent = name
        row.children[1].textContent = type
        row.lastChild.textContent = value
        environment.append(row)
      }
  }
  function remember(source) {
    if (cmds.at(-1) !== source) cmds.push(source)
    if (cmds.length > 45) cmds.shift()
    index = cmds.length
    history.replaceChildren()
    for (const command of [...cmds].reverse()) {
      const btn = document.createElement('button')
      btn.textContent = command
      btn.onclick = () => {
        result('repl')
        if (innerWidth < 660) $('#sourceSide').hidden = true
        if (command.includes('\n') || command.length > prompt.maxLength) {
          const preview = document.createElement('textarea')
          preview.readOnly = true
          preview.value = command
          preview.rows = 4
          preview.onclick = () => preview.select()
          transcript.append(preview)
          transcript.scrollTop = transcript.scrollHeight
        } else {
          prompt.value = command
          prompt.focus()
        }
      }
      history.append(btn)
    }
  }
  function state(on) {
    busy = on
    $('#sendLuau').disabled = on
    $('#runCode').classList.toggle('running', on)
    $('#runCode span').textContent = on ? 'Stop' : 'Run'
    $('#runCode').title = on
      ? 'Hentikan dan reset sesi'
      : 'Run pilihan atau seluruh skrip · Luau lokal'
  }
  function dispose() {
    clearTimeout(timer)
    worker?.terminate()
    worker = null
  }
  function reset(msg) {
    dispose()
    state(false)
    showVars()
    write(msg, 'notice')
  }
  function run(source, expression = false) {
    result('repl')
    if (busy) {
      reset('Sesi dihentikan.')
      return
    }
    if (!source.trim()) {
      prompt.focus()
      return
    }
    remember(source)
    write('› ' + (source.length > 320 ? source.slice(0, 320) + '…' : source), 'echo')
    state(true)
    try {
      worker ??= new LuauWorker()
      const active = worker
      timer = setTimeout(() => {
        if (active === worker) reset('Batas waktu 3 detik. Sesi direset.')
      }, 3000)
      worker.onmessage = ({ data }) => {
        if (active !== worker || !transcript.isConnected) return
        clearTimeout(timer)
        state(false)
        if (data.variables !== undefined) showVars(data.variables)
        write(data.text || (data.ok ? 'Selesai.' : 'Eksekusi gagal.'), data.ok ? 'ok' : 'invalid')
      }
      worker.onerror = (e) => {
        e.preventDefault()
        if (active === worker) reset('Luau berhenti. Sesi direset.')
      }
      worker.postMessage({ action: 'evaluate', source, expression, parent: parent() })
    } catch {
      reset('Worker Luau tidak tersedia.')
    }
  }
  function fromSource(currentLine = false, entire = false) {
    if (entire) return run(code.value)
    const start = code.selectionStart,
      end = code.selectionEnd
    const selected = code.value.slice(start, end)
    const line = code.value.slice(0, start).split('\n').length - 1
    run(
      selected || (currentLine ? code.value.split('\n')[line] : code.value),
      !!selected || currentLine,
    )
  }
  showVars()
  history.innerHTML = '<p>Riwayat perintah selama sesi ini.</p>'
  $('#runCode').onclick = () => fromSource()
  $('#vars').onclick = () => side('envList')
  $('#recentCode').onclick = () => side('cmdList')
  $('#resetSession').onclick = () => reset('Sesi direset.')
  $('#consoleInput').onsubmit = (e) => {
    e.preventDefault()
    if (busy) return
    run(prompt.value, true)
    prompt.value = ''
  }
  prompt.onkeydown = (e) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault()
      index = Math.max(0, Math.min(cmds.length, index + (e.key === 'ArrowUp' ? -1 : 1)))
      prompt.value = cmds[index] || ''
    }
  }
  dialog.addEventListener('close', dispose, { once: true })
  return fromSource
}
