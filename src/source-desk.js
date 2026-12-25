import { catalog } from './world.js'
import { drafts } from './drafts.js'
import { consoleSession, consoleMarkup } from './console.js'
import { $, all, modal, dialog, icons, icon } from './ui.js'
import { analyze, report, valid } from './scripts.js'
import { codeTools } from './luau-tools.js'
import { findLines, outline } from './code-index.js'

const desktop = matchMedia('(min-width:660px) and (min-height:320px)')
const layout = `
<div id="desk">
  <nav id="sourceBar">
    <button id="browseScripts" title="Scripts / Outline">${icon('panel-right')}<span>Scripts</span></button>
    <button id="toggleFind" title="Find / Replace (Ctrl+F)">${icon('search')}<span>Find</span></button>
    <button id="findProject" title="Find in scripts (Ctrl+Shift+F)">${icon('files')}<span>Find in scripts</span></button>
    <button id="zenSource" title="Fokus editor">${icon('maximize-2')}</button>
    <div class="spacer"></div>
    <button id="runCode" title="Run pilihan atau seluruh skrip · Luau lokal">${icon('play')}<span>Run</span></button>
    <button id="compile" title="Periksa sintaks (Ctrl+Shift+B)">${icon('file-check')}Cek<span> sintaks</span></button>
    <button id="keep" class="primary" title="Simpan semua skrip dan kembali">${icon('save')}Simpan</button>
  </nav>
  <div id="deskBody">
    <section id="sourcePane">
      <nav id="sourceTabs" aria-label="Tab skrip"></nav>
      <div id="searchCode" class="row" hidden><input id="findText" placeholder="Find"><input id="replaceText" placeholder="Replace"><button id="findNext">Next</button><button id="replaceAll">All</button></div>
      <div id="source"><pre id="lines" aria-hidden="true"></pre><div id="writing"><pre id="highlight" aria-hidden="true"></pre><textarea id="code" aria-label="Kode Luau" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off" maxlength="20000"></textarea></div></div>
      <div id="hints"></div>
      <nav id="sourceStatus"><button id="goLine" title="Ke baris (Ctrl+G)"></button><span id="functionName"></span><div class="spacer"></div><span id="draftState"></span><span>Luau</span></nav>
      <form id="lineForm" hidden><input type="number" id="lineNumber" placeholder="Nomor baris" min="1" required><button>Go</button></form>
      <div id="lower">
        <div id="lowerResize"></div>
        <nav id="resultTabs">
          <button data-result="repl">Console</button><button data-result="diagnostic">Output</button><button data-result="matches">Find<span> in scripts</span></button>
          <div class="spacer"></div>
          <button id="checkAll">Cek semua</button>
          <button id="collapseOutput" title="Buka / lipat Output">${icon('chevron-down')}</button>
        </nav>
        ${consoleMarkup}
        <div id="diagnostic">
          <div id="outputLine"><pre id="output" role="status"></pre><button id="lineError" hidden></button></div>
          <div id="issues"></div>
        </div>
        <div id="matches" hidden>
          <div id="findFilesBar"><input id="queryFiles" type="search" placeholder="Cari di seluruh skrip"><button id="caseSensitive" aria-pressed="false">Aa</button><small id="matchCount"></small></div>
          <div id="hits"></div>
        </div>
      </div>
    </section>
    <section id="sourceSide">
      <nav><button data-side="scriptsList">Scripts</button><button data-side="outlineList">Outline</button><button data-side="envList" title="Environment">${icon('braces')}</button><button data-side="cmdList" title="History">${icon('history')}</button><div class="spacer"></div><button id="hideSourceSide" title="Tutup">${icon('x')}</button></nav>
      <div id="scriptsList">
        <div class="find">${icon('search')}<input type="search" id="filterScripts" placeholder="Cari objek…"></div>
        <div id="scriptNames"></div>
      </div>
      <div id="outlineList" hidden></div>
      <div id="envList" hidden></div><div id="cmdList" hidden></div>
    </section>
  </div>
  <div id="discard" hidden><div><strong>Perubahan belum disimpan</strong><p id="discardText"></p><button id="resumeEdit">Lanjut edit</button><button class="danger" id="discardEdit">Buang perubahan</button><button class="primary" id="saveClose">Simpan semua</button></div></div>
</div>`

function entry(title, img, action, meta = '') {
  const el = document.createElement('button')
  el.innerHTML = icon(img) + '<span></span><small></small>'
  el.querySelector('span').textContent = title
  el.lastChild.textContent = meta
  el.title = title
  el.onclick = action
  return el
}

// A desk session is bound to one project revision. MCP waits while the dialog
// is open. Save the changed scripts together so a single Undo restores them all.
export function openDesk(project, initial, save, target) {
  const scratch = project.items.length
  let initialScratch = ''
  try {
    initialScratch = (localStorage.getItem('xstudio-scratch') || '').slice(0, 20000)
  } catch {}
  const items = [...project.items, { name: 'Scratch', script: initialScratch }]
  if (!items[initial]) return
  modal('Source   /   ' + project.name, layout)
  const desk = $('#desk'),
    code = $('#code'),
    lines = $('#lines'),
    redraw = codeTools(code)
  const docs = new Map()
  let current,
    symbols = [],
    epoch = 0,
    busy = false,
    waitingClose,
    searchTimer
  const sources = () => items.map((item, i) => docs.get(i)?.text ?? item.script)
  const changed = (i) => docs.has(i) && docs.get(i).text !== items[i].script
  const dirty = () => [...docs.keys()].filter(changed)
  const isOpen = () => desk.isConnected && dialog.open
  const recovery = drafts(project, items, dirty, docs, () => {
    if (isOpen())
      $('.error').textContent =
        'Draf tidak dapat disimpan di perangkat ini. Simpan atau salin kode.'
  })
  function close() {
    recovery.finish()
    dialog.close()
  }
  const label = (i) => items[i].name
  const indices = items.map((_, i) => i)
  $('#sourceSide').hidden = !desktop.matches
  function capture() {
    if (current === undefined) return
    Object.assign(docs.get(current), {
      start: code.selectionStart,
      end: code.selectionEnd,
      y: code.scrollTop,
      x: code.scrollLeft,
    })
  }
  function position() {
    const prefix = code.value.slice(0, code.selectionStart)
    const line = prefix.split('\n').length
    $('#goLine').textContent = 'Ln ' + line + ' , Col ' + (prefix.length - prefix.lastIndexOf('\n'))
    const scope = symbols.filter((s) => s.line <= line).at(-1)
    $('#functionName').textContent = scope?.name || ''
    $('#lineNumber').max = lines.dataset.count
    for (const el of all('#outlineList button'))
      el.classList.toggle('active', el.dataset.line === String(scope?.line))
  }
  function locate({ line, offset, length }) {
    const rows = code.value.split('\n')
    const begin = offset ?? rows.slice(0, line - 1).reduce((sum, row) => sum + row.length + 1, 0)
    code.focus({ preventScroll: true })
    code.setSelectionRange(begin, begin + (length ?? rows[line - 1]?.length ?? 0))
    code.scrollTop = Math.max(0, (line - 3) * 20)
    code.scrollLeft = Math.max(0, (begin - code.value.lastIndexOf('\n', begin - 1) - 5) * 7.83)
    code.onscroll()
    position()
    if (!desktop.matches) $('#sourceSide').hidden = true
  }
  function status(text, error = false) {
    $('#output').textContent = text
    $('#output').classList.toggle('invalid', error)
  }
  function decorate() {
    const total = dirty().length
    $('#draftState').textContent = total ? total + ' diubah' : 'Tersimpan'
    for (const el of all('[data-doc]')) {
      const i = Number(el.dataset.doc)
      el.classList.toggle('active', i === current)
      el.classList.toggle('dirty', changed(i))
    }
  }
  function tabs() {
    const nav = $('#sourceTabs')
    nav.replaceChildren()
    for (const i of docs.keys()) {
      const tab = document.createElement('div')
      tab.dataset.doc = i
      const open = entry(label(i), 'scroll-text', () => activate(i))
      const close = document.createElement('button')
      close.innerHTML = icon('x')
      close.title = 'Tutup ' + label(i)
      close.onclick = () => requestClose(i)
      tab.append(open, close)
      nav.append(tab)
    }
    decorate()
    icons()
    nav.querySelector('.active')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
  function list() {
    const name = $('#filterScripts').value.toLowerCase()
    const host = $('#scriptNames')
    host.replaceChildren()
    for (const i of indices
      .filter((i) => label(i).toLowerCase().includes(name))
      .sort((a, b) => Number(!!items[b].script) - Number(!!items[a].script))) {
      const row = entry(
        label(i),
        items[i].script ? 'scroll-text' : 'box',
        () => activate(i),
        items[i].script ? '#' + (i + 1) : '+',
      )
      if (i === scratch) {
        row.lastChild.textContent = 'Lokal'
        row.classList.add('scratch')
      }
      row.dataset.doc = i
      row.title =
        [...(items[i].path || []).map((g) => g.name), label(i)].join(' / ') + ' · #' + (i + 1)
      host.append(row)
    }
    if (!host.children.length) host.textContent = 'Tidak ada objek yang cocok.'
    decorate()
    icons()
  }
  function outlineView() {
    symbols = outline(code.value)
    const host = $('#outlineList')
    host.replaceChildren()
    for (const s of symbols) {
      const row = entry(
        s.name,
        s.kind === 'event' ? 'zap' : 'braces',
        () => locate({ ...s, length: s.name.length }),
        s.line,
      )
      row.dataset.line = s.line
      host.append(row)
    }
    if (!symbols.length) host.innerHTML = '<p>Fungsi dan event akan muncul di sini.</p>'
    icons()
  }
  function draw() {
    const count = code.value.split('\n').length
    if (Number(lines.dataset.count) !== count) {
      lines.dataset.count = count
      lines.textContent = Array.from({ length: count }, (_, i) => i + 1).join('\n')
    }
    redraw()
    outlineView()
    position()
    decorate()
  }
  function parent() {
    const o = items[current]
    if (current === scratch || !catalog[o.type][2]) return []
    return [
      o.name,
      o.type === 'spawn' ? 'SpawnLocation' : 'Part',
      ...o.pos,
      ...o.size,
      o.anchored ?? true,
      o.collide ?? o.type !== 'coin',
      o.locked ?? false,
      o.transparency ?? 0,
    ]
  }
  function invalidate() {
    epoch++
    $('#issues').replaceChildren()
    $('#lineError').hidden = true
    status(
      current === scratch
        ? 'Scratch disimpan di perangkat ini, terpisah dari proyek.'
        : parent().length
          ? 'Run memakai salinan script.Parent. Perubahan Part hanya tampil di Console.'
          : 'Run untuk Luau lokal. API Roblox memerlukan Studio resmi.',
    )
  }
  function activate(i, at) {
    capture()
    current = i
    if (!docs.has(i)) docs.set(i, { text: items[i].script, start: 0, end: 0, x: 0, y: 0 })
    const doc = docs.get(i)
    code.value = doc.text
    code.setSelectionRange(doc.start, doc.end)
    $('#lineForm').hidden = true
    tabs()
    invalidate()
    draw()
    code.scrollTop = doc.y
    code.scrollLeft = doc.x
    code.onscroll()
    if (!desktop.matches) $('#sourceSide').hidden = true
    if (at) locate(at)
  }
  code.oninput = () => {
    docs.get(current).text = code.value
    recovery.schedule()
    invalidate()
    draw()
    clearTimeout(searchTimer)
    if (!$('#matches').hidden)
      searchTimer = setTimeout(() => {
        if (isOpen()) search()
      }, 140)
  }
  function side(which) {
    $('#sourceSide').hidden = false
    for (const btn of all('[data-side]')) {
      const show = which === btn.dataset.side
      btn.classList.toggle('active', show)
      $('#' + btn.dataset.side).hidden = !show
    }
  }
  function result(which) {
    desk.classList.remove('zen')
    $('#lower').classList.remove('folded')
    for (const btn of all('[data-result]')) {
      const show = which === btn.dataset.result
      btn.classList.toggle('active', show)
      $('#' + btn.dataset.result).hidden = !show
    }
    if (which === 'repl') $('#transcript').scrollTop = $('#transcript').scrollHeight
    if (which === 'matches') {
      search()
      $('#queryFiles').focus()
    }
  }
  function search() {
    const q = $('#queryFiles').value
    const results = findLines(
      sources(),
      q,
      $('#caseSensitive').getAttribute('aria-pressed') === 'true',
    )
    $('#matchCount').textContent = q
      ? results.length + (results.length === 150 ? '+' : '') + ' baris'
      : ''
    const host = $('#hits')
    host.replaceChildren()
    for (const hit of results) {
      const row = entry(
        hit.preview,
        'code-xml',
        () => activate(hit.index, hit),
        label(hit.index) + ' · ' + hit.line,
      )
      host.append(row)
    }
    icons()
  }
  async function check(allScripts) {
    if (busy) return
    result('diagnostic')
    invalidate()
    const ticket = epoch
    busy = true
    $('#compile').disabled = $('#checkAll').disabled = true
    status('Memeriksa…')
    const { errors = [], failure } = await analyze(allScripts ? sources() : [code.value], {
      single: !allScripts,
    })
    if (!isOpen()) return
    busy = false
    $('#compile').disabled = $('#checkAll').disabled = false
    if (ticket !== epoch) return
    const text =
      failure ||
      (errors.length
        ? allScripts
          ? errors.length + ' skrip perlu diperbaiki.'
          : errors[0].message
        : valid)
    status(text, !!errors.length || !!failure)
    report(
      (allScripts ? project.name : label(current)) + ' · ' + text,
      !!errors.length || !!failure,
    )
    if (!errors.length) return
    if (!allScripts) {
      const { line } = errors[0]
      $('#lineError').hidden = false
      $('#lineError').textContent = 'Ke baris ' + line
      $('#lineError').onclick = () => locate({ line })
    } else
      for (const { index, line, message } of errors) {
        const btn = document.createElement('button')
        btn.className = 'problem'
        btn.textContent = label(index) + ' · ' + line + '   ' + message
        btn.onclick = () => activate(index, { line })
        $('#issues').append(btn)
      }
  }
  function keep() {
    if (changed(scratch)) {
      try {
        localStorage.setItem('xstudio-scratch', docs.get(scratch).text)
        items[scratch].script = docs.get(scratch).text
      } catch {
        $('#discard').hidden = true
        $('.error').textContent = 'Scratch gagal disimpan. Salin kode sebelum keluar.'
        return
      }
    }
    const edits = dirty()
      .filter((i) => i !== scratch)
      .map((index) => ({ index, script: docs.get(index).text }))
    if (!edits.length || save(project, edits)) close()
    else $('#discard').hidden = true
  }
  function removeTab(i) {
    if (i === undefined || docs.size <= 1) return close()
    if (i === current) activate([...docs.keys()].filter((key) => key !== i).at(-1))
    docs.delete(i)
    recovery.schedule()
    tabs()
    if (!$('#matches').hidden) search()
  }
  function requestClose(i) {
    if (!$('#discard').hidden) {
      $('#discard').hidden = true
      return
    }
    if (i === undefined ? !dirty().length : !changed(i)) return removeTab(i)
    waitingClose = i
    $('#discardText').textContent =
      i === undefined
        ? 'Simpan perubahan di ' + dirty().length + ' skrip sebelum kembali?'
        : 'Buang perubahan di ' + label(i) + ' atau simpan semua skrip dan kembali?'
    $('#discard').hidden = false
    $('#resumeEdit').focus()
  }
  desk.addEventListener('request-close', () => requestClose())
  $('#resumeEdit').onclick = () => ($('#discard').hidden = true)
  $('#discardEdit').onclick = () => {
    $('#discard').hidden = true
    removeTab(waitingClose)
  }
  $('#saveClose').onclick = $('#keep').onclick = keep
  $('#compile').onclick = () => check(false)
  $('#checkAll').onclick = () => check(true)
  $('#findProject').onclick = () => result('matches')
  $('#filterScripts').oninput = list
  $('#queryFiles').oninput = search
  $('#caseSensitive').onclick = (e) => {
    const btn = e.currentTarget
    btn.setAttribute('aria-pressed', String(btn.getAttribute('aria-pressed') !== 'true'))
    search()
  }
  for (const btn of all('[data-result]')) btn.onclick = () => result(btn.dataset.result)
  for (const btn of all('[data-side]')) btn.onclick = () => side(btn.dataset.side)
  $('#collapseOutput').onclick = () => $('#lower').classList.toggle('folded')
  $('#browseScripts').onclick = () => {
    desk.classList.remove('zen')
    $('#sourceSide').hidden = !$('#sourceSide').hidden
  }
  $('#hideSourceSide').onclick = () => ($('#sourceSide').hidden = true)
  $('#zenSource').onclick = () => desk.classList.toggle('zen')
  const resize = $('#lowerResize')
  resize.onpointerdown = (e) => resize.setPointerCapture(e.pointerId)
  resize.onpointermove = (e) => {
    if (!resize.hasPointerCapture(e.pointerId)) return
    const rect = $('#sourcePane').getBoundingClientRect()
    $('#lower').style.setProperty(
      '--result-height',
      Math.max(70, Math.min(rect.height * 0.65, rect.bottom - e.clientY)) + 'px',
    )
  }
  $('#goLine').onclick = () => {
    $('#lineForm').hidden = !$('#lineForm').hidden
    if (!$('#lineForm').hidden) $('#lineNumber').focus()
  }
  $('#lineForm').onsubmit = (e) => {
    e.preventDefault()
    $('#lineForm').hidden = true
    locate({ line: $('#lineNumber').valueAsNumber })
  }
  for (const evt of ['keyup', 'click', 'select', 'input']) code.addEventListener(evt, position)
  const run = consoleSession({ code, result, side, parent })
  desk.addEventListener(
    'keydown',
    (e) => {
      if (!(e.ctrlKey || e.metaKey) || e.isComposing) return
      const key = e.key.toLowerCase()
      if (!$('#discard').hidden) return
      const action =
        key === 's'
          ? keep
          : key === 'enter' && e.target === code
            ? () => run(!e.shiftKey, e.shiftKey)
            : key === 'b' && e.shiftKey
              ? () => check(false)
              : key === 'g'
                ? () => $('#goLine').click()
                : key === 'f' && e.shiftKey
                  ? () => result('matches')
                  : null
      if (action) {
        e.preventDefault()
        e.stopPropagation()
        action()
      }
    },
    true,
  )
  side('scriptsList')
  list()
  result('diagnostic')
  activate(initial, target)
  if (initial === scratch) result('repl')
  if (recovery.recovered) {
    result('diagnostic')
    status('Draf dipulihkan dari perangkat. Tinjau tab bertanda ● sebelum menyimpan.')
  }
}
