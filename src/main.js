import './style.css'
import {
  createIcons,
  ArrowUp,
  ArrowUpRight,
  ChevronDown,
  HardDriveDownload,
  Play,
  CloudUpload,
  Undo2,
  Redo2,
  Grid3x3,
  Plus,
  MousePointer2,
  Move,
  Rotate3d,
  Scaling,
  Scan,
  Minus,
  SlidersHorizontal,
  Focus,
  Copy,
  Trash2,
  Square,
  Sparkles,
  Layers,
  X,
  Blocks,
  Bot,
  MoonStar,
  Box,
  Circle,
  Flag,
  Coins,
  Trees,
  House,
  Package,
  Fence,
  Mountain,
  LandPlot,
  Component,
  CodeXml,
  FileDown,
  FolderOpen,
  Download,
  FilePlus,
  Plug,
} from 'lucide'
import { base, island, object, catalog } from './world.js'
import { validate, localPlan, applyPlan, rbxlx } from './project.js'
import { audit } from './audit.js'
import { viewer } from './view.js'
const icons = () =>
  createIcons({
    icons: {
      ArrowUp,
      ArrowUpRight,
      ChevronDown,
      HardDriveDownload,
      Play,
      CloudUpload,
      Undo2,
      Redo2,
      Grid3x3,
      Plus,
      MousePointer2,
      Move,
      Rotate3d,
      Scaling,
      Scan,
      Minus,
      SlidersHorizontal,
      Focus,
      Copy,
      Trash2,
      Square,
      Sparkles,
      Layers,
      X,
      Blocks,
      Bot,
      MoonStar,
      Box,
      Circle,
      Flag,
      Coins,
      Trees,
      House,
      Package,
      Fence,
      Mountain,
      LandPlot,
      Component,
      CodeXml,
      FileDown,
      FolderOpen,
      Download,
      FilePlus,
      Plug,
    },
  })
const symbols = {
  character: 'bot',
  block: 'box',
  ball: 'circle',
  spawn: 'flag',
  coin: 'coins',
  tree: 'trees',
  house: 'house',
  crate: 'package',
  fence: 'fence',
  rock: 'mountain',
  island: 'land-plot',
  bridge: 'component',
}
const $ = (q) => document.querySelector(q)
const all = (q) => [...document.querySelectorAll(q)]
const icon = (name) => '<i data-lucide="' + name + '"></i>'
const dialog = $('dialog')
function modal(title, html) {
  $('h2').textContent = title
  $('#body').innerHTML = html + '<p class="error" role="alert"></p>'
  icons()
  dialog.showModal()
}
$('#dismiss').onclick = () => dialog.close()
dialog.onclose = () => {
  if (!dialog.open) $('#body').replaceChildren()
}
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
    if (saved) return validate(JSON.parse(saved))
  } catch {
    toast('Proyek lokal tidak terbaca.')
  }
  return island()
}
let p = load(),
  selected = -1,
  mode = 'select',
  playing = false
const undo = [],
  redo = []
let view
try {
  view = viewer($('#scene'), { select, change: (patch) => edit(patch, false) })
} catch {
  toast('WebGL 2 tidak tersedia. Gunakan browser dengan akselerasi grafis.')
}
function refresh(fit = false) {
  $('#name').textContent = p.name
  $('#undo').disabled = !undo.length
  $('#redo').disabled = !redo.length
  view?.load(p, selected, mode)
  if (fit) view?.home()
  inspector()
}
function save(fit) {
  try {
    localStorage.setItem(key, JSON.stringify(p))
  } catch {
    toast('Penyimpanan gagal. Unduh proyek agar aman.')
    $('#saved').hidden = true
  }
  refresh(fit)
}
function commit(next, i = -1, fit = false) {
  try {
    validate(next)
  } catch (e) {
    toast(e.message)
    refresh()
    return false
  }
  if (JSON.stringify(p) === JSON.stringify(next)) return true
  undo.push(p)
  if (undo.length > 40) undo.shift()
  redo.length = 0
  p = next
  selected = i
  save(fit)
  return true
}
function travel(src, dst) {
  if (!src.length) return
  dst.push(p)
  p = src.pop()
  selected = -1
  save(true)
}
$('#undo').onclick = () => travel(undo, redo)
$('#redo').onclick = () => travel(redo, undo)
function edit(patch, fit = false) {
  if (selected < 0) return
  const next = structuredClone(p)
  Object.assign(next.items[selected], patch)
  return commit(next, selected, fit)
}
function select(i) {
  selected = i
  view?.tool(i, mode)
  inspector()
}
function setMode(kind) {
  mode = kind
  all('[data-mode]').forEach((btn) => btn.classList.toggle('active', btn.dataset.mode === mode))
  view?.tool(selected, mode)
  if (mode !== 'select' && selected < 0) toast('Ketuk objek dulu.')
}
all('[data-mode]').forEach((btn) => (btn.onclick = () => setMode(btn.dataset.mode)))
$('#grid').onclick = () => view?.grid($('#grid').classList.toggle('active'))
$('#zoomout').onclick = () => view?.zoom(1.25)
$('#zoomin').onclick = () => view?.zoom(0.8)
$('#home').onclick = $('#compass').onclick = () => view?.home()
$('#focus').onclick = () => view?.focus()
function append(o) {
  if (commit({ ...p, items: [...p.items, o] }, p.items.length)) {
    dialog.close()
    closePanel()
    setMode('translate')
  }
}
$('#copy').onclick = () => {
  const o = structuredClone(p.items[selected])
  o.pos[0] += 3
  append(o)
}
$('#delete').onclick = () => commit({ ...p, items: p.items.filter((_, i) => i !== selected) })
$('#add').onclick = () => {
  modal(
    'Tambah objek',
    '<div class="tiles">' +
      Object.entries(catalog)
        .map(([k, v]) => '<button data-add="' + k + '">' + icon(symbols[k]) + v[0] + '</button>')
        .join('') +
      '</div>',
  )
  all('[data-add]').forEach(
    (btn) =>
      (btn.onclick = () => {
        const type = btn.dataset.add,
          s = catalog[type][2]
        const start = p.items.find((o) => o.type === 'spawn')?.pos || [0, 0, 0]
        append(object(type, [start[0] + 4, start[1] + (s ? s[1] / 2 : 0), start[2] - 2]))
      }),
  )
}
function panel(tab) {
  $('#toast').hidden = true
  document.body.classList.add('open')
  $('#ai').hidden = tab !== 'ai'
  $('#explorer').hidden = tab !== 'explorer'
  all('[data-tab]').forEach((btn) => btn.classList.toggle('active', btn.dataset.tab === tab))
  if (tab === 'explorer') inspector()
}
function closePanel() {
  document.body.classList.remove('open')
}
all('[data-tab]').forEach((btn) => (btn.onclick = () => panel(btn.dataset.tab)))
$('#mobilelist').onclick = $('#details').onclick = () => panel('explorer')
$('#mobileai').onclick = () => panel('ai')
$('#close').onclick = closePanel
$('#stage').addEventListener('pointerdown', closePanel)
function inspector() {
  const o = p.items[selected]
  $('#actions').hidden = !o
  $('#details span').textContent = o?.name || ''
  if ($('#explorer').hidden) return
  const list = $('#list'),
    pos = list.scrollTop
  list.replaceChildren()
  p.items.forEach((item, i) => {
    const btn = document.createElement('button')
    btn.innerHTML = icon(symbols[item.type])
    btn.append(item.name)
    if (i === selected) btn.className = 'selected'
    btn.onclick = () => select(i)
    list.append(btn)
  })
  list.scrollTop = pos
  list.querySelector('.selected')?.scrollIntoView({ block: 'nearest' })
  const props = $('#properties')
  if (!o) {
    props.innerHTML = '<p>Pilih objek untuk mengedit.</p>'
    icons()
    return
  }
  const uniform = !catalog[o.type][2]
  props.innerHTML =
    '<h3>Properti</h3><div class="row"><label style="flex:1">Nama<input id="objname" maxlength="64"></label><label style="width:54px">Warna<input id="color" type="color"></label></div>' +
    Object.entries({ pos: 'Posisi', rot: 'Rotasi', size: uniform ? 'Skala' : 'Ukuran' })
      .map(([k, label]) => {
        const fields = uniform && k === 'size' ? [o.size[0]] : o[k]
        return (
          '<label>' +
          label +
          (fields.length === 3 ? ' · X Y Z' : '') +
          '<div class="row">' +
          fields
            .map(
              (n, i) =>
                '<input aria-label="' +
                label +
                ' ' +
                'XYZ'[i] +
                '" type="number" step="any" data-field="' +
                k +
                '" data-i="' +
                i +
                '" value="' +
                n +
                '">',
            )
            .join('') +
          '</div></label>'
        )
      })
      .join('') +
    '<button class="choice" id="script">' +
    icon('code-xml') +
    'Skrip Luau' +
    (o.script ? ' •' : '') +
    '</button>'
  $('#objname').value = o.name
  $('#color').value = o.color
  $('#objname').onchange = (e) => edit({ name: e.target.value.trim() })
  $('#color').onchange = (e) => edit({ color: e.target.value })
  all('[data-field]').forEach(
    (field) =>
      (field.onchange = () => {
        const { field: k, i } = field.dataset
        const v = field.valueAsNumber
        const arr = [...o[k]]
        arr[i] = v
        edit({ [k]: k === 'size' && uniform ? [v, v, v] : arr })
      }),
  )
  $('#script').onclick = () => {
    modal(
      'Skrip Luau',
      '<textarea id="code" rows="16" spellcheck="false" maxlength="20000"></textarea><p>Script server berjalan di Roblox.</p><button id="keep" class="primary">Simpan</button>',
    )
    $('#code').value = o.script
    $('#keep').onclick = () => {
      if (edit({ script: $('#code').value })) dialog.close()
    }
  }
  icons()
}
function download(ext, data) {
  const url = URL.createObjectURL(
    new Blob([data], { type: ext === 'rbxlx' ? 'application/xml' : 'application/json' }),
  )
  const a = document.createElement('a')
  a.href = url
  a.download = p.name + '.' + ext
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
$('#project').onclick = () => {
  modal(
    'Proyek',
    '<div class="row"><input aria-label="Nama proyek" id="rename" maxlength="64"><button id="renameBtn">Simpan</button></div>' +
      [
        ['new', 'file-plus', 'Dunia baru'],
        ['open', 'folder-open', 'Buka proyek'],
        ['save', 'file-down', 'Unduh proyek'],
        ['export', 'download', 'Ekspor .rbxlx'],
        ['connect', 'plug', 'Hubungkan MCP'],
      ]
        .map(
          ([id, img, label]) =>
            '<button class="choice" id="' + id + '">' + icon(img) + label + '</button>',
        )
        .join('') +
      '<input hidden id="file" type="file" accept=".json,.xstudio">',
  )
  $('#rename').value = p.name
  $('#renameBtn').onclick = () => {
    if (commit({ ...p, name: $('#rename').value.trim() }, selected)) dialog.close()
  }
  $('#new').onclick = () => {
    commit(base(), -1, true)
    dialog.close()
  }
  $('#open').onclick = () => $('#file').click()
  $('#file').onchange = async (e) => {
    try {
      const file = e.target.files[0]
      if (file.size > 500000) throw Error()
      const next = validate(JSON.parse(await file.text()))
      commit(next, -1, true)
      dialog.close()
    } catch {
      toast('File proyek tidak valid atau terlalu besar.')
    }
  }
  $('#save').onclick = () => download('xstudio', JSON.stringify(p))
  $('#export').onclick = () => download('rbxlx', rbxlx(p))
  $('#connect').onclick = connectModal
}
function play(on) {
  if (!view) return
  closePanel()
  document.body.classList.toggle('run', on)
  playing = on
  view.play(on)
  if (on) toast('Uji gerak tanpa skrip · WASD / joystick')
}
$('#test').onclick = () => play(true)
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
  if (dialog.open || ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return
  if (playing) {
    if (e.key === 'Escape') play(false)
    return
  }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
    e.preventDefault()
    $(e.shiftKey ? '#redo' : '#undo').click()
  }
  if (e.key === 'Delete' && selected >= 0) $('#delete').click()
  if (e.key === 'Escape') {
    select(-1)
    closePanel()
  }
}
async function api(path, body, secret) {
  if (location.protocol === 'file:') throw Error('Buka Xstudio lewat server untuk fitur ini.')
  if (!window.isSecureContext) throw Error('Gunakan HTTPS atau localhost.')
  const headers = { 'Content-Type': 'application/json' }
  if (secret) headers['x-service-key'] = secret
  let response, data
  try {
    response = await fetch('/api/' + path, {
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
let conn,
  lastSent,
  pending = '',
  syncing = false,
  failures = 0
function label() {
  $('#provider span').textContent = conn ? 'MCP aktif' : 'Hubungkan MCP'
}
async function sync() {
  if (!conn || syncing || playing || dialog.open || document.hidden || $('input:focus')) return
  const session = conn,
    project = p,
    prompt = pending
  syncing = true
  try {
    const data = await api('sync', {
      id: session.id,
      owner: session.owner,
      revision: session.revision,
      project: project === lastSent ? undefined : project,
      prompt,
    })
    if (conn !== session) return
    failures = 0
    if (data.project) {
      if (playing || dialog.open || $('input:focus')) return
      const conflict = p !== lastSent
      if (!commit(validate(data.project), -1, true)) return
      lastSent = p
      message(data.message || 'Dunia diperbarui.', 'MCP')
      toast(
        conflict ? 'Edit MCP masuk. Urungkan untuk memulihkan edit lokal.' : 'Edit MCP diterapkan.',
      )
    } else {
      lastSent = project
      if (prompt && prompt === pending) pending = ''
    }
    session.revision = data.revision
  } catch (e) {
    if (conn !== session) return
    if (Date.now() >= session.expires || e.message.includes('berakhir')) {
      conn = null
      pending = ''
      label()
      toast('Sesi MCP berakhir.')
    } else if (++failures === 2) toast(e.message)
  } finally {
    syncing = false
  }
}
setInterval(sync, 2200)
document.addEventListener('visibilitychange', sync)
function connectModal() {
  if (conn) {
    modal(
      'Sesi MCP',
      '<p>Tempel URL ini di konektor MCP tepercaya. Siapa pun dengan URL bisa membaca dan mengedit proyek.</p><input aria-label="URL MCP" readonly id="url"><button class="primary" id="clip">Salin URL MCP</button><small id="expiry"></small><button class="danger" id="end">Putuskan</button>',
    )
    $('#url').value = location.origin + '/mcp/' + conn.id
    $('#expiry').textContent = 'Aktif sampai ' + new Date(conn.expires).toLocaleTimeString('id-ID')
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
    '<p>ChatGPT atau Claude dapat membaca dan mengedit proyek beserta skrip selama 2 jam. Gunakan konektor MCP dengan URL HTTPS.</p><button class="primary" id="link">Buat URL privat</button>',
  )
  $('#link').onclick = async (e) => {
    e.target.disabled = true
    try {
      lastSent = p
      conn = await api('connect', { project: p })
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
function publishing() {
  if (upload) {
    showStatus()
    return
  }
  const snapshot = p
  const scripts = snapshot.items.filter((o) => o.script.trim())
  modal(
    'Publikasi Roblox',
    '<p>Mengganti seluruh isi Place yang sudah ada. Gunakan Place uji dan simpan cadangan.</p><label>Place ID<input inputmode="numeric" id="place" autocomplete="off"></label><label>Open Cloud API key · universe:publish<input type="password" id="secret" autocomplete="off"></label><p>Kunci dikirim lewat server Xstudio ke Roblox. Gunakan server tepercaya.</p>' +
      (scripts.length
        ? '<details><summary>Tinjau ' +
          scripts.length +
          ' skrip</summary><pre></pre></details><div><input style="width:20px;min-height:20px;vertical-align:middle" type="checkbox" id="review"> Saya sudah memeriksa skrip.</div>'
        : '') +
      '<button class="primary" id="next">Lanjut</button><a href="https://create.roblox.com/dashboard/creations" rel="noopener noreferrer" target="_blank">Creator Dashboard</a>',
  )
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
    if (!/^[1-9]\d{0,15}$/.test(placeId) || !secret) return toast('Isi Place ID dan API key.')
    if (scripts.length && !$('#review').checked) return toast('Periksa skrip sebelum publikasi.')
    modal(
      'Ganti Place ' + placeId + '?',
      '<p id="summary"></p><button class="primary" id="confirm">Ya, publikasikan</button><button id="cancel">Batal</button>',
    )
    $('#summary').textContent =
      snapshot.name + ' · ' + snapshot.items.length + ' objek · ' + scripts.length + ' skrip'
    $('#cancel').onclick = () => dialog.close()
    $('#confirm').onclick = () => {
      upload = { placeId, secret, busy: true, status: 'Mengirim ke Roblox…' }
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
icons()
refresh(true)
