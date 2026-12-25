import { parsePlace } from './import.js'
import { behaviorOf, materials } from './mechanics.js'
import { $, all, dialog, modal, icons, icon, symbols } from './ui.js'
import { checkSyntax, checkProject } from './scripts.js'
import { backup, versions } from './versions.js'
import { dataView } from './data-view.js'
import { palette } from './palette.js'
import { openDesk } from './source-desk.js'
import { properties } from './properties.js'
import { android, native } from './android.js'
import './style.css'
import './studio.css'
import './workbench.css'
import { duplicate, hierarchy, wrap } from './hierarchy.js'
import { explorer, folded, groupFields } from './explorer.js'
import { library, output, reveal } from './docks.js'
import { screenUI } from './screen-ui.js'
import { setupTools } from './toolbar.js'
import { empty, object, catalog } from './world.js'
import { validate, localPlan, applyPlan, rbxlx } from './project.js'
import { audit } from './audit.js'
import { viewer } from './view.js'
let timeout
function toast(text) {
  if (dialog.open) {
    $('.error').textContent = text
    return
  }
  clearTimeout(timeout)
  $('#toast').hidden = false
  $('#toast').textContent = text
  timeout = setTimeout(() => ($('#toast').hidden = true), 3400)
}
const key = 'xstudio-project-v1'
function load() {
  try {
    const saved = localStorage.getItem(key)
    if (saved) {
      const project = validate(JSON.parse(saved))
      $('#saved').hidden = false
      return project
    }
  } catch {
    toast('Proyek lokal tidak terbaca.')
  }
  return empty()
}
const optionsKey = 'xstudio-tools-v1'
const options = { grid: true, local: false, studs: 1, degrees: 15 }
try {
  const saved = JSON.parse(localStorage.getItem(optionsKey))
  for (const k of ['grid', 'local']) if (typeof saved?.[k] === 'boolean') options[k] = saved[k]
  for (const k of ['studs', 'degrees'])
    if (Number.isFinite(saved?.[k]) && saved[k] >= 0 && saved[k] <= (k === 'studs' ? 512 : 360))
      options[k] = saved[k]
} catch {}
let selection = [],
  multi = false
let p = load(),
  selected = -1,
  mode = 'select',
  playing = false
const undo = [],
  redo = []
let view,
  active = null
const ui = screenUI({
  get: () => p,
  choose: () => choose([]),
  commit,
  inspect: inspector,
  properties: () => panel('properties'),
  selectTool: () => view?.tool([], mode),
})
try {
  view = viewer($('#scene'), { select, change: edit })
} catch {
  toast('WebGL 2 tidak tersedia. Gunakan browser dengan akselerasi grafis.')
}
function refresh(fit = false) {
  $('#name').textContent = $('#windowName').textContent = p.name
  $('#undo').disabled = !undo.length
  $('#redo').disabled = !redo.length
  view?.load(p, selection, mode)
  if (fit) view?.home()
  inspector()
}
function persist(project) {
  try {
    localStorage.setItem(key, JSON.stringify(project))
    $('#saved').hidden = false
    return true
  } catch {
    $('#saved').hidden = true
    return false
  }
}
function commit(next, i = -1, fit = false, group = null, requireStorage = false) {
  try {
    validate(next)
  } catch (e) {
    toast(e.message)
    refresh()
    return false
  }
  if (JSON.stringify(p) === JSON.stringify(next)) return true
  if (!persist(next)) {
    if (requireStorage) {
      toast('Skrip gagal disimpan. Salin kode atau kosongkan penyimpanan, lalu coba lagi.')
      return false
    }
    toast('Penyimpanan gagal. Unduh proyek agar aman.')
  }
  if (fit)
    backup(p).catch(() =>
      output('Gagal menyimpan cadangan otomatis. Unduh proyek untuk menyimpan salinan.', true),
    )
  undo.push(p)
  if (undo.length > 40) undo.shift()
  redo.length = 0
  p = next
  choose(Array.isArray(i) ? i : i < 0 ? [] : [i])
  active = group
  refresh(fit)
  return true
}
function travel(src, dst) {
  if (!src.length) return
  dst.push(p)
  p = src.pop()
  choose([])
  if (!persist(p)) toast('Penyimpanan gagal. Unduh proyek agar aman.')
  refresh(true)
}
$('#undo').onclick = () => travel(undo, redo)
$('#redo').onclick = () => travel(redo, undo)
function edit(patch) {
  if (!selection.length) return false
  const next = structuredClone(p)
  selection.forEach((index, i) =>
    Object.assign(next.items[index], Array.isArray(patch) ? patch[i] : patch),
  )
  return commit(next, selection, false, active)
}
function choose(indices, group = null) {
  ui.reset()
  active = group
  selection = indices
  selected = indices.at(-1) ?? -1
}
function pick(indices, e = {}, group = null) {
  if (indices.length && (multi || e.ctrlKey || e.metaKey || e.shiftKey)) {
    const has = indices.every((i) => selection.includes(i))
    choose(
      has
        ? selection.filter((i) => !indices.includes(i))
        : [...new Set([...selection, ...indices])],
    )
  } else choose(indices, group)
  view?.tool(selection, mode)
  inspector()
}
function select(i, add = false, individual = false) {
  const model = !individual && p.items[i]?.path?.find((g) => g.kind === 'Model')
  if (model) pick(hierarchy(p.items).groups.get(model.id).indices, { ctrlKey: add }, model.id)
  else pick(i < 0 ? [] : [i], { ctrlKey: add })
}
function groupSelection(kind) {
  if (!selection.length) return
  const next = wrap(p.items, selection, kind, active)
  folded.delete(next.id)
  if (commit({ ...p, items: next.items }, selection, false, next.id)) {
    multi = false
    pressed($('#multi'), false)
    output(kind + ' · ' + selection.length + ' objek')
  }
}
$('#group').onclick = (e) => {
  if ((e.detail && e.clientX >= e.currentTarget.getBoundingClientRect().right - 12) || e.shiftKey) {
    modal(
      'Group',
      '<button id="asModel" class="choice">' +
        icon('blocks') +
        'Group as Model</button><button id="asFolder" class="choice">' +
        icon('folder') +
        'Group as Folder</button>',
    )
    $('#asModel').onclick = () => {
      dialog.close()
      groupSelection('Model')
    }
    $('#asFolder').onclick = () => {
      dialog.close()
      groupSelection('Folder')
    }
  } else groupSelection('Model')
}
$('#folder').onclick = () => groupSelection('Folder')
$('#ungroup').onclick = () => {
  const id = active ?? p.items[selected]?.path?.at(-1)?.id
  if (!id) return
  const indices = hierarchy(p.items).groups.get(id).indices
  const items = p.items.map((o) => (o.path ? { ...o, path: o.path.filter((g) => g.id !== id) } : o))
  commit({ ...p, items }, indices)
}
function pressed(btn, active) {
  btn.classList.toggle('active', active)
  btn.setAttribute('aria-pressed', String(active))
}
function setMode(kind) {
  mode = kind
  all('[data-mode]').forEach((btn) => pressed(btn, btn.dataset.mode === mode))
  view?.tool(selection, mode)
  if (mode !== 'select' && selected < 0) toast('Pilih objek di viewport atau Explorer.')
}
all('[data-mode]').forEach((btn) => (btn.onclick = () => setMode(btn.dataset.mode)))
const toolsBar = $('#tools'),
  scrollTools = $('#scrollTools')
function checkTools() {
  const end = toolsBar.scrollLeft + toolsBar.clientWidth >= toolsBar.scrollWidth - 2
  scrollTools.hidden = toolsBar.hidden || toolsBar.scrollWidth <= $('#strip').clientWidth
  scrollTools.classList.toggle('reverse', end)
  scrollTools.title = end ? 'Kembali ke awal' : 'Alat berikutnya'
}
toolsBar.onscroll = checkTools
toolsBar.onwheel = (e) => {
  if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && toolsBar.scrollWidth > toolsBar.clientWidth) {
    e.preventDefault()
    toolsBar.scrollLeft += e.deltaY
  }
}
scrollTools.onclick = () =>
  toolsBar.scrollTo({
    left: scrollTools.classList.contains('reverse')
      ? 0
      : toolsBar.scrollLeft + toolsBar.clientWidth * 0.8,
    behavior: 'smooth',
  })
new ResizeObserver(checkTools).observe($('#strip'))
function ribbon(tab) {
  document.body.classList.toggle('uiMode', tab === 'ui')

  all('[data-ribbon]').forEach((btn) => pressed(btn, btn.dataset.ribbon === tab))
  all('[data-group]').forEach(
    (group) => (group.hidden = !group.dataset.group.split(' ').includes(tab)),
  )
  $('#tools').hidden = false
  $('#collapse').setAttribute('aria-expanded', 'true')
  $('#tools').scrollLeft = 0
  checkTools()
  $('#ribbon .active')?.scrollIntoView({ inline: 'nearest', block: 'nearest' })
}
all('[data-ribbon]').forEach((btn) => (btn.onclick = () => ribbon(btn.dataset.ribbon)))
$('#collapse').onclick = () => {
  $('#tools').hidden = !$('#tools').hidden
  checkTools()
  $('#collapse').setAttribute('aria-expanded', String(!$('#tools').hidden))
}
function saveSettings() {
  for (const [k, input, check, fallback] of [
    ['studs', '#moveStep', '#moveSnap', 1],
    ['degrees', '#angleStep', '#angleSnap', 15],
  ]) {
    $(check).checked = !!options[k]
    $(input).value = options[k] || Number($(input).value) || fallback
    $(input).onchange = $(check).onchange = (e) => {
      if (e.target === $(input)) $(check).checked = true
      if ($(input).valueAsNumber > 0 && $(input).validity.valid)
        options[k] = $(check).checked ? $(input).valueAsNumber : 0
      else $(input).value = options[k] || fallback
      saveSettings()
    }
  }
  view?.settings(options)
  view?.grid(options.grid)
  for (const id of ['#grid', '#gridStatus']) pressed($(id), options.grid)
  pressed($('#snap'), !!(options.studs || options.degrees))
  pressed($('#space'), options.local)
  $('#space span').textContent = options.local ? 'Local' : 'World'
  $('#snapStatus').textContent =
    'Snap  ·  ' +
    (options.studs ? options.studs + ' stud' : 'Bebas') +
    '  /  ' +
    (options.degrees ? options.degrees + '°' : 'Bebas')
  try {
    localStorage.setItem(optionsKey, JSON.stringify(options))
  } catch {}
}
$('#grid').onclick = $('#gridStatus').onclick = () => {
  options.grid = !options.grid
  saveSettings()
}
$('#space').onclick = () => {
  options.local = !options.local
  saveSettings()
}
$('#snap').onclick = $('#snapStatus').onclick = () => {
  modal(
    'Snap to Grid',
    `
    <label>Move & Scale (stud)<input type="number" min="0" max="512" step="any" id="studs" value="${options.studs}"></label>
    <label>Rotate (°)<input type="number" min="0" max="360" step="any" id="degrees" value="${options.degrees}"></label>
    <p>Isi 0 untuk gerakan bebas. Tahan Shift untuk menonaktifkan snap sementara.</p>
    <button id="setSnap" class="primary">Terapkan</button>`,
  )
  $('#setSnap').onclick = () => {
    const studs = $('#studs').valueAsNumber,
      degrees = $('#degrees').valueAsNumber
    if (!(studs >= 0 && studs <= 512 && degrees >= 0 && degrees <= 360))
      return toast('Gunakan 0–512 stud dan 0–360 derajat.')
    Object.assign(options, { studs, degrees })
    saveSettings()
    dialog.close()
  }
}
$('#zoomout').onclick = () => view?.zoom(1.25)
$('#zoomin').onclick = () => view?.zoom(0.8)
$('#home').onclick = $('#reset').onclick = () => view?.home()
$('#focus').onclick = () => view?.focus()
$('#viewpoint').onclick = () => {
  const views = {
    Depan: [0, 0, -1],
    Belakang: [0, 0, 1],
    Atas: [0, 1, 0],
    Bawah: [0, -1, 0],
    Kiri: [-1, 0, 0],
    Kanan: [1, 0, 0],
  }
  modal(
    'Kamera',
    '<div class="tiles">' +
      Object.keys(views)
        .map((label) => `<button data-view="${label}">${icon('box')}${label}</button>`)
        .join('') +
      '</div><button id="frame" class="choice">' +
      icon('scan') +
      'Lihat semua</button><p>Seret untuk memutar. Gunakan dua jari untuk menggeser dan mencubit untuk zoom. Ketuk sumbu X, Y, atau Z untuk mengubah sudut.</p>',
  )
  all('[data-view]').forEach(
    (btn) =>
      (btn.onclick = () => {
        view?.pointCamera(views[btn.dataset.view])
        dialog.close()
      }),
  )
  $('#frame').onclick = () => {
    view?.home()
    dialog.close()
  }
}
function append(items) {
  const indices = items.map((_, i) => p.items.length + i)
  if (commit({ ...p, items: [...p.items, ...items] }, indices)) {
    dialog.close()
    closePanel()
    setMode('translate')
    ribbon('home')
  }
}
$('#copy').onclick = $('#duplicate').onclick = () => {
  if (ui.active) return ui.duplicate()
  if (!selection.length) return
  const copies = duplicate(p.items, selection)
  const step = Math.max(...copies.map((o) => o.size[0]), 3)
  for (const o of copies) o.pos[0] += step
  append(copies)
}
$('#delete').onclick = $('#remove').onclick = () =>
  ui.active
    ? ui.remove()
    : commit({ ...p, items: p.items.filter((_, i) => !selection.includes(i)) })
$('#multi').onclick = () => {
  multi = !multi
  pressed($('#multi'), multi)
  if (multi) toast('Ketuk beberapa objek untuk memilih atau melepasnya.')
}
const every = (key, fallback = false) =>
  selection.length > 0 && selection.every((i) => p.items[i][key] ?? fallback)
$('#pin').onclick = () => edit({ anchored: !every('anchored', true) })
$('#lock').onclick = () => edit({ locked: !every('locked') })
$('#light').onclick = $('#lighting').onclick = () => commit({ ...p, night: !p.night }, selection)
$('#paint').onclick = () => {
  const colors = [
    '#ffffff',
    '#d4d7dc',
    '#a3a2a5',
    '#636773',
    '#363841',
    '#17191e',
    '#ffb8aa',
    '#ff8d84',
    '#ff4e47',
    '#d6303d',
    '#913949',
    '#663f43',
    '#ffdb98',
    '#ffad38',
    '#ff7523',
    '#c77945',
    '#88664e',
    '#694536',
    '#fff47b',
    '#b6ee64',
    '#73ce5a',
    '#2aab65',
    '#238462',
    '#145f5b',
    '#a0f2fb',
    '#48d8ec',
    '#68adff',
    '#3683fa',
    '#2952b3',
    '#183262',
    '#d5c6ff',
    '#af84f7',
    '#8652f0',
    '#603bd2',
    '#f770bb',
    '#b73380',
  ]
  modal(
    'Color',
    '<div class="palette">' +
      colors
        .map((c) => `<button data-color="${c}" style="background:${c}" title="${c}"></button>`)
        .join('') +
      '</div><label>Warna kustom<input id="custom" type="color"></label><button class="primary" id="tint">Terapkan</button>',
  )
  $('#custom').value = p.items[selected].color
  const apply = (color) => {
    if (edit({ color })) dialog.close()
  }
  all('[data-color]').forEach((btn) => (btn.onclick = () => apply(btn.dataset.color)))
  $('#tint').onclick = () => apply($('#custom').value)
}
$('#surface').onclick = () => {
  modal(
    'Material',
    '<div class="tiles">' +
      Object.keys(materials)
        .map((m) => `<button data-material="${m}">${icon('layers')}${m}</button>`)
        .join('') +
      '</div>',
  )
  all('[data-material]').forEach(
    (btn) =>
      (btn.onclick = () => {
        if (edit({ material: btn.dataset.material })) dialog.close()
      }),
  )
}
function insert(toolbox) {
  const types = Object.keys(catalog).filter((k) => toolbox || catalog[k][2])
  modal(
    toolbox ? 'Toolbox' : 'Insert Part',
    '<div class="tiles">' +
      types
        .map((k) => `<button data-add="${k}">${icon(symbols[k])}${catalog[k][0]}</button>`)
        .join('') +
      '</div>' +
      (toolbox
        ? ''
        : '<button class="choice" id="allModels">' + icon('blocks') + 'Semua model</button>'),
  )
  for (const btn of all('[data-add]')) {
    const src = view?.preview(btn.dataset.add)
    if (src) {
      const img = new Image()
      img.alt = ''
      img.src = src
      btn.firstChild.replaceWith(img)
    }
  }
  if (!toolbox) $('#allModels').onclick = () => insert(true)
  all('[data-add]').forEach(
    (btn) =>
      (btn.onclick = () => {
        const type = btn.dataset.add,
          height = catalog[type][2]?.[1] || 0
        append([object(type, view?.placement(height) || [0, height / 2, 0])])
      }),
  )
}
$('#add').onclick = () => insert(false)
$('#insert').onclick = () => insert(true)
function addType(type) {
  const height = catalog[type][2]?.[1] || 0
  append([object(type, view?.placement(height) || [0, height / 2, 0])])
}
library(addType, closePanel, (type) => view?.preview(type))
function templates() {
  const templates = {
    empty: 'Kosong',
    base: 'Baseplate',
    island: 'Pulau Pinus',
    obby: 'Obby Pelangi',
    lava: 'Lava Rush',
    signal: 'Sinyal Terakhir',
  }
  modal(
    'Template',
    '<p>Template mengganti isi proyek aktif. Simpan salinan dulu bila perlu.</p><div class="tiles">' +
      Object.entries(templates)
        .map(
          ([k, title], i) =>
            `<button data-template="${k}">${icon(['file-plus', 'grid-3x3', 'trees', 'blocks', 'mountain', 'moon-star'][i])}${title}</button>`,
        )
        .join('') +
      '</div>',
  )
  all('[data-template]').forEach(
    (btn) =>
      (btn.onclick = () =>
        openScene(applyPlan(p, { template: btn.dataset.template, message: '' }))),
  )
}
$('#templates').onclick = templates
function openScene(project) {
  if (!commit(project, -1, true)) return
  choose([])
  folded.clear()
  multi = false
  pressed($('#multi'), false)
  $('#search').value = $('#propFilter').value = ''
  $('#branch').setAttribute('aria-expanded', 'true')
  setMode('select')
  ribbon('home')
  panel('explorer')
  closePanel()
  dialog.close()
  view?.home()
}
function panel(tab) {
  reveal(tab)
  $('#toast').hidden = true
  document.body.classList.add('open')
  $('aside').dataset.panel = tab
  $('#ai').hidden = tab !== 'ai'
  $('#explorer').hidden = tab === 'ai'
  all('[data-tab]').forEach((btn) => pressed(btn, btn.dataset.tab === tab))
  if (tab !== 'ai') inspector()
}
function closePanel() {
  document.body.classList.remove('open')
}
all('[data-tab]').forEach((btn) => (btn.onclick = () => panel(btn.dataset.tab)))
$('#mobilelist').onclick = $('#showExplorer').onclick = () => panel('explorer')
$('#mobileprops').onclick =
  $('#showProps').onclick =
  $('#details').onclick =
    () => panel('properties')
$('#tabAI').onclick =
  $('#quickAI').onclick =
  $('#pluginsAI').onclick =
  $('#mobileai').onclick =
  $('#showAI').onclick =
    () => panel('ai')
$('#close').onclick = closePanel
$('#stage').addEventListener('pointerdown', closePanel)
$('#search').oninput = () => {
  $('#branch').setAttribute('aria-expanded', 'true')
  inspector()
}
$('#branch').onclick = () => {
  $('#branch').setAttribute(
    'aria-expanded',
    String($('#branch').getAttribute('aria-expanded') === 'false'),
  )
  inspector()
}
const classOf = (o) =>
  o.type === 'spawn' ? 'SpawnLocation' : catalog[o.type][2] ? 'Part' : 'Model'
function inspector() {
  const o = p.items[selected],
    many = selection.length > 1
  ui.draw()
  $('#ungroup').disabled = !o?.path?.length
  $('#actions').hidden = !o && !ui.active
  $('#actions').classList.toggle('ui', !!ui.active)
  $('#focus').hidden = !!ui.active
  $('#details span').textContent = many
    ? selection.length + ' objek'
    : o?.name || ui.active?.name || ''
  $('#counts').textContent =
    p.items.length + ' objek' + (o ? '   ·   ' + selection.length + ' dipilih' : '')
  $('#count').textContent = p.items.length
  $('#lighting small').textContent = p.night ? '21:00' : '14:00'
  all('[data-selection]').forEach((btn) => (btn.disabled = !o))
  all('[data-single]').forEach((btn) => (btn.disabled = !o || many))
  if (ui.active) $('#duplicate').disabled = $('#remove').disabled = false
  all('[data-scene],#test').forEach((btn) => (btn.disabled = !p.items.length))
  $('#publish').disabled = !p.items.length && !upload
  $('#pause').disabled = $('#stop').disabled = !playing
  pressed($('#pin'), every('anchored', true))
  pressed($('#lock'), every('locked'))
  pressed($('#light'), p.night)
  $('#paint .wheel').style.background = o && !many ? o.color : ''
  if ($('#explorer').hidden) return
  const group = explorer(p.items, selection, active, classOf, pick, (i) => {
    choose([i])
    view?.tool(selection, mode)
    inspector()
    openScript(i)
  })
  if (ui.active) ui.form()
  else if (group)
    groupFields(group, (name) =>
      edit(
        selection.map((i) => ({
          path: p.items[i].path.map((g) => (g.id === active ? { ...g, name } : g)),
        })),
      ),
    )
  else properties(o, selection, classOf, edit)
  icons()
}
function openScript(i, at) {
  openDesk(
    p,
    i,
    (base, changes) => {
      if (p !== base) {
        toast('Proyek sudah berubah. Salin kode sebelum membuka ulang.')
        return false
      }
      const next = structuredClone(p)
      for (const { index, script } of changes) next.items[index].script = script
      return commit(next, selection, false, active, true)
    },
    at,
  )
}
$('#openScript').onclick = () => openScript(selected)
$('#sourceDesk').onclick = () => {
  const i =
    selected >= 0
      ? selected
      : Math.max(
          0,
          p.items.findIndex((o) => o.script),
        )

  openScript(i)
}
$('#checkScripts').onclick = () => checkProject(p.items, openScript)
$('#audit').onclick = () => {
  const report = audit(p)
  modal(
    'Audit proyek',
    '<h3>' + report.parts + ' part · ' + report.scripts + ' skrip</h3><div id="report"></div>',
  )
  for (const line of report.warnings.length
    ? report.warnings
    : ['Tidak ada peringatan struktural. Tetap uji game di Roblox Studio.']) {
    const note = document.createElement('p')
    note.textContent = line
    $('#report').append(note)
  }
}
async function download(ext, data) {
  if (android) {
    try {
      const saved = await native('save', { name: p.name + '.' + ext, data })
      if (saved) {
        dialog.close()
        toast('File disimpan.')
      }
    } catch (e) {
      toast(e.message)
    }
    return
  }
  const url = URL.createObjectURL(
    new Blob([data], { type: ext === 'rbxlx' ? 'application/xml' : 'application/json' }),
  )
  const a = document.createElement('a')
  a.href = url
  a.download = p.name + '.' + ext
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
function openProject(text) {
  if (!text.trimStart().startsWith('<')) {
    openScene(validate(JSON.parse(text)))
    return
  }
  const { project, omitted } = parsePlace(text)
  modal(
    'Impor .rbxlx',
    '<p>' +
      project.items.length +
      ' objek · ' +
      omitted +
      ' komponen dilewati. Model dan Folder berisi Part didukung. Periksa skrip sebelum publikasi dan simpan file asli.</p><button class="primary" id="importPlace">Buka salinan</button>',
  )
  $('#importPlace').onclick = () => {
    openScene(project)
  }
}
$('#versionsBtn').onclick = () => versions(p, openScene)
function focusObjects(indices) {
  multi = false
  pressed($('#multi'), false)
  pick(indices)
  view?.focus()
  closePanel()
}
$('#dataViewBtn').onclick = () => dataView(p, classOf, focusObjects, openScript)
function quickSearch(scope) {
  palette(p, (i) => focusObjects([i]), openScript, scope)
}
$('#commands').onclick = () => quickSearch()
function toggleFocus() {
  closePanel()
  const focused = document.body.classList.toggle('focused')
  pressed($('#focusLayout'), focused)
  $('#focusLayout').title = focused ? 'Kembali ke editor' : 'Fokus viewport (Shift+F)'
}
$('#focusLayout').onclick = toggleFocus
$('#project').onclick = () => {
  modal(
    'Proyek',
    '<div class="row"><input aria-label="Nama proyek" id="rename" maxlength="64"><button id="renameBtn">Simpan</button></div>' +
      [
        ['new', 'file-plus', 'Dunia baru kosong'],
        ['chooseTemplate', 'layout-grid', 'Buka template'],
        ['open', 'folder-open', 'Buka proyek'],
        ['projectHistory', 'history', 'Riwayat proyek'],
        ['save', 'file-down', 'Unduh proyek'],
        ['export', 'download', 'Ekspor .rbxlx'],
        ['connect', 'plug', 'Hubungkan MCP'],
      ]
        .map(
          ([id, img, label]) =>
            '<button class="choice" id="' + id + '">' + icon(img) + label + '</button>',
        )
        .join('') +
      '<input hidden id="file" type="file" accept=".json,.xstudio,.rbxlx">',
  )
  $('#rename').value = p.name
  $('#renameBtn').onclick = () => {
    if (commit({ ...p, name: $('#rename').value.trim() }, selection)) dialog.close()
  }
  $('#new').onclick = () => openScene(empty())
  $('#chooseTemplate').onclick = templates
  $('#projectHistory').onclick = () => $('#versionsBtn').click()
  $('#open').onclick = async () => {
    if (!android) return $('#file').click()
    try {
      const bytes = await native('open', {})
      if (bytes === null) return
      openProject(bytes)
    } catch {
      toast('Pilih .xstudio atau .rbxlx yang didukung.')
    }
  }
  $('#file').onchange = async (e) => {
    try {
      const file = e.target.files[0]
      if (file.size > 4000000) throw Error()
      openProject(await file.text())
    } catch {
      toast('File proyek tidak valid atau terlalu besar.')
    }
  }
  $('#save').onclick = () => download('xstudio', JSON.stringify(p))
  $('#export').onclick = () => download('rbxlx', rbxlx(p))
  $('#connect').onclick = connectModal
}
let paused = false
function pause(on) {
  paused = on
  document.body.classList.toggle('paused', on)
  $('#pause').innerHTML = icon(on ? 'play' : 'pause')
  $('#pause').title = on ? 'Lanjut' : 'Jeda'
  view?.pause(on)
  icons()
}
$('#pause').onclick = () => pause(!paused)
function play(on, here = false) {
  if (!view || (on && !p.items.length)) return
  closePanel()
  document.body.classList.toggle('run', on)
  playing = on
  $('#test').disabled = $('#testMode').disabled = on
  $('#stop').disabled = $('#pause').disabled = !on
  ui.draw()
  output(
    on
      ? (here ? 'Test Here' : 'Test') + ' · ' + p.name + ' · mekanik bawaan saja'
      : 'Stop · ' + p.name,
  )
  view.play(on, here)
  pause(false)
  if (on && p.items.some((o) => behaviorOf(o) === 'switch'))
    toast('Injak tombol untuk membuka gerbang.')
  else if (on && !p.items.some(behaviorOf)) toast('Uji gerak · Skrip kustom berjalan di Roblox')
}
$('#testSpawn').onclick = () => play(true)
$('#test').onclick = () => play(true, $('#testMode span').textContent === 'Test Here')
$('#testHere').onclick = () => play(true, true)
$('#stop').onclick = () => play(false)
$('#jump').onpointerdown = () => view.jump()
const joy = $('#joy')
function joystick(e) {
  if (!joy.hasPointerCapture(e.pointerId)) return
  const rect = joy.getBoundingClientRect()
  const x = e.clientX - rect.left - rect.width / 2,
    z = e.clientY - rect.top - rect.height / 2
  const length = Math.max(35, Math.hypot(x, z))
  view.stick.set(x / length, 0, z / length)
  joy.firstElementChild.style.transform =
    'translate(' + (x / length) * 35 + 'px,' + (z / length) * 35 + 'px)'
}
joy.onpointerdown = (e) => {
  joy.setPointerCapture(e.pointerId)
  joystick(e)
}
joy.onpointermove = joystick
joy.onlostpointercapture = () => {
  view.stick.setScalar(0)
  joy.firstElementChild.style.transform = ''
}
document.onkeydown = (e) => {
  if (dialog.open || e.target.matches('input,textarea,select') || e.isComposing) return
  if (playing) {
    if (e.key === 'Escape' || (e.shiftKey && e.key === 'F5')) {
      e.preventDefault()
      play(false)
    }
    return
  }
  const key = e.key.toLowerCase(),
    ctrl = e.ctrlKey || e.metaKey
  if (ctrl && (key === 'k' || key === '.')) {
    e.preventDefault()
    if (document.body.classList.contains('focused')) toggleFocus()
    quickSearch(key === '.' ? 'script' : 'all')
    return
  }
  if (
    (e.shiftKey && key === 'f' && !ctrl) ||
    (key === 'escape' && document.body.classList.contains('focused'))
  ) {
    e.preventDefault()
    toggleFocus()
    return
  }
  if ((e.shiftKey && e.code === 'Digit2') || (e.altKey && key === 'r')) {
    e.preventDefault()
    ribbon('model')
    const input = $(e.altKey ? '#angleStep' : '#moveStep')
    if (input.offsetWidth) {
      input.focus()
      input.select()
    } else $('#snap').click()
    return
  }
  if (ctrl && e.shiftKey && key === 'p') {
    e.preventDefault()
    panel('properties')
    $('#propFilter').focus()
    return
  }
  if (ctrl && selection.length && ['r', 't'].includes(key)) {
    e.preventDefault()
    const axis = key === 't' ? 0 : 1
    edit(
      selection.map((i) => ({
        rot: p.items[i].rot.map((a, j) => (j === axis ? (a + 90) % 360 : a)),
      })),
    )
    return
  }
  if (ctrl && key === 'a') {
    e.preventDefault()
    choose(p.items.map((_, i) => i))
    view?.tool(selection, mode)
    inspector()
    return
  }
  const shortcut = ctrl
    ? {
        z: e.shiftKey ? 'redo' : 'undo',
        y: 'redo',
        d: 'copy',
        l: 'space',
        g: e.altKey ? 'folder' : 'group',
        u: 'ungroup',
        s: 'project',
      }
    : e.altKey
      ? { l: 'lock' }
      : { delete: 'delete', f: 'focus', f5: 'test' }
  if (shortcut[key]) {
    e.preventDefault()
    if (key === 'f' && selected < 0) view?.home()
    else $('#' + shortcut[key]).click()
    return
  }
  if (!ctrl && !e.altKey && /^[1234]$/.test(key))
    setMode(['select', 'translate', 'scale', 'rotate'][Number(key) - 1])
  if (e.key === 'Escape') {
    multi = false
    pressed($('#multi'), false)
    select(-1)
    closePanel()
  }
}
window.xstudioBack = () => {
  if (dialog.open) $('#dismiss').click()
  else if (playing) play(false)
  else if (document.body.classList.contains('focused')) toggleFocus()
  else if (document.body.classList.contains('open')) closePanel()
  else if (!$('#library').hidden) $('#library').hidden = true
  else if (!$('#console').hidden) $('#console').hidden = true
  else if (selected >= 0 || ui.active) select(-1)
  else return false
  return true
}
async function api(path, body, secret) {
  if (android) {
    if (path === 'publish') {
      if (!body.project.items.length) throw Error('Proyek kosong.')
      return native(path, {
        placeId: body.placeId,
        confirm: body.confirm,
        xml: rbxlx(body.project),
        key: secret,
        useSaved: !secret,
      })
    }
    if (path === 'status')
      return native(path, { ...body, key: secret, useSaved: !secret, remember: !!secret })
    return native(path, { origin: serverOrigin, payload: body })
  }

  if (location.protocol === 'file:') throw Error('Buka Xstudio lewat server untuk fitur ini.')
  if (!window.isSecureContext) throw Error('Gunakan HTTPS atau localhost.')
  const headers = { 'Content-Type': 'application/json' }
  if (secret) headers['x-service-key'] = secret
  let response, data
  try {
    if (staticPages && secret) throw Error('Gunakan APK untuk publikasi.')
    response = await fetch((staticPages ? hostedOrigin : '') + '/api/' + path, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      redirect: 'error',
      signal: AbortSignal.timeout(path === 'publish' ? 95000 : 18000),
    })
    data = await response.json()
  } catch {
    throw Error('Koneksi server gagal. Periksa jaringan.')
  }
  if (!response.ok) throw Error(data.error || 'Server tidak tersedia.')
  return data
}
function message(text, from = 'Lokal') {
  $('#ideas').hidden = $('#welcome').hidden = true
  const el = document.createElement('div')
  el.className = 'message' + (from === 'user' ? ' user' : '')
  if (from !== 'user') {
    const label = document.createElement('b')
    label.textContent = from
    el.append(label)
  }
  el.append(text)
  $('#messages').append(el)
  $('#conversation').scrollTop = $('#conversation').scrollHeight
}
const connectionKey = 'xstudio-private-mcp-v1'
const hostedOrigin = 'https://xstudio-link-blacmagister.eloquentbrink256.chatgpt.site'
const staticPages = location.hostname === 'blacmagister.github.io'
let serverOrigin = android || staticPages ? hostedOrigin : location.origin
let needView = true
let conn,
  lastSent,
  pending = '',
  syncing = false,
  failures = 0
function storeConnection() {
  try {
    if (conn)
      localStorage.setItem(connectionKey, JSON.stringify({ conn, serverOrigin, project: lastSent }))
    else localStorage.removeItem(connectionKey)
  } catch {
    toast('Penyimpanan sesi MCP gagal.')
  }
}
try {
  const saved = JSON.parse(localStorage.getItem(connectionKey))
  if (saved?.conn) {
    conn = saved.conn
    if (android) serverOrigin = saved.serverOrigin
    if (JSON.stringify(saved.project) === JSON.stringify(p)) lastSent = p
  }
} catch {}
let lastEvent = 0
function showEvents(events) {
  if (!Array.isArray(events)) return
  for (const e of events) {
    if (!Number.isSafeInteger(e.seq) || e.seq <= lastEvent) continue
    lastEvent = e.seq
    const row = document.createElement('button')
    row.className = 'event'
    row.dataset.kind = e.kind
    const time = document.createElement('time')
    time.textContent = new Date(e.at).toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
    const title = document.createElement('strong')
    title.textContent = e.title
    row.append(time, title)
    if (e.detail) {
      const details = document.createElement('small')
      details.textContent = e.detail
      row.append(details)
    }
    if (e.focus) {
      const note = document.createElement('span')
      note.textContent = 'Fokus · ' + e.focus.name + ' ↗'
      row.append(note)
      row.onclick = () => {
        const index = p.items.findIndex(
          (o, i) =>
            o.name === e.focus.name &&
            (i === e.focus.index || o.pos.every((v, j) => v === e.focus.pos[j])),
        )
        if (index < 0) return toast('Objek ini sudah berubah.')
        closePanel()
        choose([index])
        view?.tool(selection, mode)
        inspector()
        view?.focus()
      }
    } else row.disabled = true
    $('#events').prepend(row)
    if ($('#events').children.length > 60) $('#events').lastChild.remove()
    $('#watch span').textContent = e.title
  }
}
$('#watch').onclick = () => panel('ai')
function label() {
  $('#watch').hidden = $('#feed').hidden = !conn
  if (!conn) {
    lastEvent = 0
    $('#events').replaceChildren()
    $('#watch span').textContent = 'Aktivitas AI'
  } else {
    $('#ideas').hidden = $('#welcome').hidden = true
    $('#connection').textContent = 'Menunggu klien'
  }

  $('#provider span').textContent = conn ? 'MCP aktif' : 'Hubungkan MCP'
}
async function checkRemote(next, previous) {
  const existing = new Set(previous.items.map((o) => o.script))
  const scripts = next.items.map((o) => (existing.has(o.script) ? '' : o.script))
  if (!scripts.some(Boolean)) return ''
  return checkSyntax(scripts)
}
async function sync() {
  if (
    !conn ||
    syncing ||
    playing ||
    view?.editing() ||
    dialog.open ||
    document.hidden ||
    $('input:focus')
  )
    return
  const session = conn,
    project = p,
    prompt = pending
  syncing = true
  try {
    const data = await api('sync', {
      id: session.id,
      after: lastEvent,
      image: needView ? view?.thumbnail() : undefined,
      owner: session.owner,
      revision: session.revision,
      project: project === lastSent ? undefined : project,
      prompt,
    })
    if (conn !== session) return
    failures = 0
    needView = !!(data.needView || data.project)
    showEvents(data.events)
    $('#connection').textContent = 'Terhubung'
    if (data.project) {
      if (playing || view?.editing() || dialog.open || $('input:focus')) return
      const conflict = p !== lastSent
      const next = validate(data.project)
      const error = await checkRemote(next, p)
      if (conn !== session || playing || view?.editing() || dialog.open || $('input:focus')) return
      if (error) {
        message('Edit ditolak. ' + error, 'Xstudio')
        toast('Edit AI ditolak. Periksa Aktivitas AI.')
        session.revision = data.revision
        lastSent = undefined
        pending = ('Perbaiki perubahan terakhir. ' + error).slice(0, 2000)
        storeConnection()
        return
      }
      if (!commit(next, -1, true)) return
      lastSent = p
      message(data.message || 'Dunia diperbarui.', 'MCP')
      toast(
        conflict ? 'Edit MCP masuk. Urungkan untuk memulihkan edit lokal.' : 'Edit MCP diterapkan.',
      )
    } else {
      lastSent = project
      if (prompt && prompt === pending) pending = ''
    }
    if (session.revision !== data.revision) {
      session.revision = data.revision
      storeConnection()
    }
  } catch (e) {
    if (conn !== session) return
    $('#connection').textContent = 'Koneksi terputus'
    if (e.message.includes('berakhir')) {
      conn = null
      storeConnection()
      pending = ''
      label()
      toast('Sesi MCP berakhir.')
    } else if (++failures === 2) toast(e.message)
  } finally {
    syncing = false
  }
}
setInterval(sync, 1000)
document.addEventListener('visibilitychange', sync)
function connectModal() {
  if (conn) {
    modal(
      'Sesi MCP',
      '<p>Tempel URL ini di konektor MCP tepercaya. Siapa pun dengan URL bisa membaca dan mengedit proyek.</p><input aria-label="URL MCP" readonly id="url"><button class="primary" id="clip">Salin URL MCP</button><small>Aktif hingga kamu mengganti URL atau memutus koneksi.</small><button id="rotate">Ganti URL</button><button class="danger" id="end">Putuskan</button>',
    )
    $('#url').value = serverOrigin + '/mcp/' + conn.id
    $('#rotate').onclick = async (e) => {
      e.target.disabled = true
      try {
        const response = await api('rotate', { id: conn.id, owner: conn.owner })
        conn = { ...conn, id: response.id }
        storeConnection()
        if (dialog.open) connectModal()
      } catch (err) {
        toast(err.message)
        e.target.disabled = false
      }
    }
    $('#clip').onclick = async () => {
      try {
        await navigator.clipboard.writeText($('#url').value)
        $('#clip').textContent = 'Tersalin'
      } catch {
        $('#url').select()
      }
    }
    $('#end').onclick = async () => {
      try {
        await api('disconnect', conn)
        conn = null
        storeConnection()
        pending = ''
        label()
        dialog.close()
      } catch (e) {
        toast(e.message)
      }
    }
    return
  }
  modal(
    'Hubungkan MCP',
    (android
      ? '<label>Alamat server Xstudio<input type="url" id="origin" placeholder="https://studio.contoh.id"></label>'
      : '') +
      '<p>Konektor bisa melihat kanvas 3D, membaca dan mengedit proyek hingga akses dicabut.</p><button class="primary" id="link">Buat URL privat</button>',
  )
  if (android) $('#origin').value = serverOrigin
  $('#link').onclick = async (e) => {
    e.target.disabled = true
    try {
      if (android) {
        let server
        try {
          server = new URL($('#origin').value.trim())
        } catch {
          throw Error('Masukkan alamat server HTTPS.')
        }
        if (
          server.protocol !== 'https:' ||
          server.pathname !== '/' ||
          server.username ||
          server.password
        )
          throw Error('Gunakan alamat dasar HTTPS.')
        serverOrigin = server.origin
      }
      lastSent = p
      const response = await api('connect', { project: p })
      if (!/^[0-9a-f]{64}$/.test(response.id) || !/^[0-9a-f]{64}$/.test(response.owner))
        throw Error('Server Xstudio tidak valid.')
      conn = { id: response.id, owner: response.owner, revision: response.revision }
      storeConnection()
      label()
      if (dialog.open && $('#link')) connectModal()
    } catch (error) {
      toast(error.message)
      e.target.disabled = false
    }
  }
}
$('#provider').onclick = connectModal
function send(text) {
  if (!text) return
  message(text, 'user')
  if (conn) {
    pending = text
    message('Buka chat yang terhubung dan minta AI membaca prompt di get_scene.', 'MCP')
    sync()
    return
  }
  try {
    const plan = localPlan(text, p)
    const next = applyPlan(p, plan)
    if (commit(next, plan.add?.length === 1 ? next.items.length - 1 : -1, !!plan.template)) {
      message(plan.message)
      if (Object.keys(plan).length > 1) {
        closePanel()
        toast(plan.message)
      }
    }
  } catch (e) {
    message(e.message)
  }
}
all('[data-prompt]').forEach((btn) => (btn.onclick = () => send(btn.dataset.prompt)))
$('#composer').onsubmit = (e) => {
  e.preventDefault()
  const input = $('#composer textarea')
  send(input.value.trim())
  input.value = ''
}
$('#composer textarea').onkeydown = (e) => {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
    e.preventDefault()
    $('#composer').requestSubmit()
  }
}

let upload
const lastPlaceKey = 'xstudio-last-published'
function lastPlace() {
  try {
    const recent = JSON.parse(localStorage.getItem(lastPlaceKey))
    if (recent && /^[1-9]\d{0,15}$/.test(recent.placeId)) return recent
  } catch {}
}
function updateLabel() {
  if (lastPlace()) $('#publish span').textContent = 'Perbarui'
}
updateLabel()
async function publishing() {
  if (staticPages) return toast('Gunakan APK untuk publikasi ke Roblox.')
  if (upload) {
    showStatus()
    return
  }
  const recent = lastPlace()
  let hasSaved = false
  if (android) {
    try {
      hasSaved = !!(await native('vault', {}))?.saved
    } catch {}
  }
  const snapshot = p
  const scripts = snapshot.items.filter((o) => o.script.trim())
  modal(
    recent ? 'Perbarui game' : 'Publikasi Roblox',
    '<p>Mengganti seluruh isi Place yang sudah ada. Gunakan Place uji dan simpan cadangan.</p><label>Place ID<input inputmode="numeric" id="place" autocomplete="off"></label><small id="recent"></small><label id="keyEntry">Open Cloud API key · universe:publish<input type="password" id="secret" autocomplete="off"></label><div hidden class="row" id="manageKey"><small>Kunci tersimpan</small><button id="replaceSecret">Ganti</button><button id="forget" class="danger">Hapus</button></div><p>' +
      (android
        ? 'Kunci dikirim langsung ke Roblox dan disimpan terenkripsi di HP setelah terbit.'
        : 'Kunci dikirim lewat server Xstudio ke Roblox. Gunakan server tepercaya.') +
      '</p>' +
      (scripts.length
        ? '<details><summary>Tinjau ' +
          scripts.length +
          ' skrip</summary><pre></pre></details><div><input style="width:20px;min-height:20px;vertical-align:middle" type="checkbox" id="review"> Saya sudah memeriksa skrip.</div>'
        : '') +
      '<button class="primary" id="next">Lanjut</button><a href="https://create.roblox.com/dashboard/creations" rel="noopener noreferrer" target="_blank">Creator Dashboard</a>',
  )
  if (recent) {
    $('#place').value = recent.placeId
    $('#recent').textContent = 'Terakhir · ' + recent.name + ' · versi ' + recent.revision
  }
  $('#keyEntry').hidden = hasSaved
  $('#manageKey').hidden = !hasSaved
  $('#replaceSecret').onclick = () => {
    hasSaved = false
    $('#keyEntry').hidden = false
    $('#manageKey').hidden = true
    $('#secret').focus()
  }
  $('#forget').onclick = async () => {
    try {
      await native('forget', {})
      $('#replaceSecret').click()
      toast('Kunci telah dihapus.')
    } catch (err) {
      toast(err.message)
    }
  }
  const warnings = audit(snapshot).warnings
  if (warnings.length) {
    const warning = document.createElement('p')
    warning.textContent = warnings.slice(0, 3).join(' ')
    $('#next').before(warning)
  }
  if (scripts.length)
    $('pre').textContent = scripts.map((o) => o.name + '\n' + o.script).join('\n\n')
  $('#next').onclick = () => {
    const placeId = $('#place').value.trim(),
      secret = $('#secret').value.trim()
    if (!/^[1-9]\d{0,15}$/.test(placeId) || (!secret && !hasSaved))
      return toast('Isi Place ID dan API key.')
    if (scripts.length && !$('#review').checked) return toast('Periksa skrip sebelum publikasi.')
    modal(
      'Ganti Place ' + placeId + '?',
      '<p id="summary"></p><button class="primary" id="confirm">Ya, publikasikan</button><button id="cancel">Batal</button>',
    )
    $('#summary').textContent =
      snapshot.name + ' · ' + snapshot.items.length + ' objek · ' + scripts.length + ' skrip'
    $('#cancel').onclick = () => dialog.close()
    $('#confirm').onclick = () => {
      upload = { placeId, name: snapshot.name, secret, busy: true, status: 'Mengirim ke Roblox…' }
      showStatus()
      processUpload(snapshot)
    }
  }
}
function showStatus() {
  const u = upload
  modal(
    'Roblox',
    '<p id="status"></p>' +
      (u.done
        ? '<a class="primary" rel="noopener noreferrer" target="_blank" href="https://www.roblox.com/games/' +
          u.placeId +
          '">Main di Roblox</a>'
        : '') +
      (!u.busy && !u.done && u.operation
        ? '<button id="retry" class="primary">Cek lagi</button>'
        : '') +
      (!u.busy ? '<button id="clear">Selesai</button>' : ''),
  )
  $('#status').textContent = u.status
  if ($('#clear'))
    $('#clear').onclick = () => {
      upload = null
      $('#publish').disabled = !p.items.length
      dialog.close()
    }
  if ($('#retry'))
    $('#retry').onclick = () => {
      u.busy = true
      u.status = 'Memeriksa…'
      showStatus()
      processUpload()
    }
}
async function processUpload(snapshot) {
  const u = upload
  const update = () => {
    if ($('#status') && dialog.open) showStatus()
  }
  try {
    if (snapshot) {
      const result = await api(
        'publish',
        { project: snapshot, placeId: u.placeId, confirm: u.placeId },
        u.secret,
      )
      u.operation = result.operation
      u.status = 'Diproses Roblox…'
      update()
    }
    for (let i = 0; i < 20; i++) {
      const result = await api('status', { operation: u.operation, placeId: u.placeId }, u.secret)
      if (result.done) {
        u.done = true
        u.secret = ''
        u.status = 'Terbit · Place ' + u.placeId + ' · versi ' + result.revision
        if (result.saved === false) u.status += ' · Kunci gagal disimpan.'
        try {
          localStorage.setItem(
            lastPlaceKey,
            JSON.stringify({ placeId: u.placeId, name: u.name, revision: result.revision }),
          )
          updateLabel()
        } catch {}
        break
      }
      await new Promise((r) => setTimeout(r, 2500))
    }
    if (!u.done) u.status = 'Masih diproses. Cek lagi sebelum mengunggah ulang.'
  } catch (e) {
    u.status = e.message + ' Periksa Creator Dashboard sebelum mengulang.'
    if (!u.operation) u.secret = ''
  } finally {
    u.busy = false
    if ($('#status') && dialog.open) update()
    else toast(u.status)
  }
}
$('#publish').onclick = publishing
setupTools({
  ribbon,
  addType,
  connectModal,
  append,
  get: () => p,
  selection: () => selection,
  edit,
  info: toast,
  place: (h) => view?.placement(h) || [0, h / 2, 0],
})
label()
icons()
ribbon('home')
setMode('select')
refresh(true)
saveSettings()
sync()
