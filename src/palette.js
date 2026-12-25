import { $, modal, dialog, icon, icons } from './ui.js'
import { outline } from './code-index.js'
import { catalog } from './world.js'

const actions = [
  ['sourceDesk', 'Source · Editor Luau', 'code-xml'],
  ['dataViewBtn', 'Data Viewer · Tabel objek', 'grid-3x3'],
  ['versionsBtn', 'Riwayat proyek · Simpan versi', 'history'],
  ['add', 'Insert Part · Tambah objek', 'box'],
  ['toolbox', 'Toolbox · Model lokal', 'hammer'],
  ['showExplorer', 'Explorer', 'list-tree'],
  ['showProps', 'Properties', 'sliders-horizontal', 'Ctrl Shift P'],
  ['showOutput', 'Output', 'square-terminal'],
  ['focusLayout', 'Fokus viewport', 'maximize-2', 'Shift F'],
  ['checkScripts', 'Analisis semua skrip', 'file-check'],
  ['openScript', 'Script pada objek terpilih', 'scroll-text'],
  ['project', 'File · Buka, unduh dan ekspor', 'folder-open', 'Ctrl S'],
  ['templates', 'Template', 'layout-grid'],
  ['grid', 'Grid', 'grid-3x3'],
  ['snap', 'Snap to Grid', 'magnet'],
  ['home', 'Kamera · Lihat semua', 'scan'],
  ['viewpoint', 'Kamera · Sudut pandang', 'video'],
  ['previewSize', 'Device Emulator · Rasio layar', 'monitor-smartphone'],
  ['uiVisible', 'Show UI', 'eye'],
  ['gui', 'GUI · Buka alat UI', 'panels-top-left'],
  ['group', 'Group as Model', 'group', 'Ctrl G'],
  ['folder', 'Group as Folder', 'folder', 'Ctrl Alt G'],
  ['ungroup', 'Ungroup', 'ungroup', 'Ctrl U'],
  ['transform', 'Transform', 'scaling'],
  ['light', 'Day / Night', 'moon-star'],
  ['testHere', 'Test Here', 'map-pin'],
  ['testSpawn', 'Test', 'play', 'F5'],
  ['showAI', 'Asisten AI', 'sparkles'],
  ['audit', 'Audit proyek', 'list-checks'],
  ['helpMenu', 'Bantuan dan pintasan', 'file-check'],
]
const recentKey = 'xstudio-recent-commands'
export function palette(project, focus, openScript, scope = 'all') {
  modal(
    'Pencarian cepat',
    `<div id="palette">
  <div class="find">${icon('search')}<input type="search" id="commandQuery" autocomplete="off" placeholder="Cari perintah, objek, fungsi…" aria-label="Cari perintah, objek, fungsi"></div>
  <nav id="categories"><button data-scope="all">Semua</button><button data-scope="command">Perintah</button><button data-scope="object">Objek</button><button data-scope="script">Skrip</button></nav>
  <div id="paletteList"></div>
  <div id="paletteHint"><span></span><small>↑ ↓ &nbsp; Pilih &nbsp; · &nbsp; Enter &nbsp; Buka</small></div></div>`,
  )
  let recent = []
  try {
    const saved = JSON.parse(localStorage.getItem(recentKey))
    if (Array.isArray(saved)) recent = saved.slice(0, 6)
  } catch {}
  const rows = actions
    .filter(([id]) => !$('#' + id).disabled)
    .map(([id, title, img, shortcut = '']) => ({
      title,
      img,
      tag: shortcut,
      category: 'command',
      rank: recent.indexOf(id),
      run() {
        try {
          localStorage.setItem(
            recentKey,
            JSON.stringify([id, ...recent.filter((key) => key !== id)].slice(0, 6)),
          )
        } catch {}
        $('#' + id).click()
      },
    }))
    .sort((a, b) => (a.rank < 0 ? 99 : a.rank) - (b.rank < 0 ? 99 : b.rank))
  project.items.forEach((item, i) => {
    const name = item.name,
      tag = '#' + (i + 1),
      path = (item.path || []).map((g) => g.name).join(' / ')
    rows.push({
      title: name,
      tag: catalog[item.type][0] + ' ' + tag,
      extra: path + ' ' + item.type,
      img: 'box',
      category: 'object',
      run: () => focus(i),
    })
    if (!item.script) return
    rows.push({
      title: name + ' / Script',
      tag,
      img: 'scroll-text',
      extra: path,
      category: 'script',
      run: () => openScript(i),
    })
    for (const symbol of outline(item.script))
      rows.push({
        title: symbol.name,
        img: symbol.kind === 'event' ? 'zap' : 'braces',
        tag: name + ' · ' + symbol.line,
        category: 'script',
        extra: path,
        run: () => openScript(i, { ...symbol, length: symbol.name.length }),
      })
  })
  const list = $('#paletteList'),
    input = $('#commandQuery')
  let index, filtered
  function highlight(next) {
    if (!list.children.length) return
    index = (next + list.children.length) % list.children.length
    list.querySelector('.active')?.classList.remove('active')
    const button = list.children[index]
    button.classList.add('active')
    button.scrollIntoView({ block: 'nearest' })
  }
  function execute(i) {
    const item = filtered[i]
    if (!item) return
    dialog.close()
    item.run()
  }
  function render() {
    const terms = input.value.toLowerCase().trim().split(/\s+/)
    filtered = rows.filter(
      (row) =>
        (scope === 'all' || scope === row.category) &&
        terms.every((t) =>
          (row.title + ' ' + row.tag + ' ' + (row.extra || '')).toLowerCase().includes(t),
        ),
    )
    list.replaceChildren()
    $('#paletteHint span').textContent = filtered.length + ' hasil'
    for (const btn of $('#categories').children)
      btn.classList.toggle('active', btn.dataset.scope === scope)
    const more = () => {
      const start = list.children.length
      filtered.slice(start, start + 60).forEach((item, n) => {
        const btn = document.createElement('button')
        btn.innerHTML = icon(item.img) + '<span></span><small></small>'
        btn.querySelector('span').textContent = item.title
        btn.lastChild.textContent = item.tag
        btn.title = item.title + ' · ' + (item.extra || item.tag)
        btn.onclick = () => execute(start + n)
        list.append(btn)
      })
      icons()
    }
    more()
    list.onscroll = () => {
      if (
        list.scrollTop + list.clientHeight >= list.scrollHeight - 32 &&
        list.children.length < filtered.length
      )
        more()
    }
    highlight(0)
  }
  for (const btn of $('#categories').children)
    btn.onclick = () => {
      scope = btn.dataset.scope
      render()
      input.focus()
    }
  input.oninput = render
  input.onkeydown = (e) => {
    if (e.isComposing) return
    if (e.key === 'Enter') {
      e.preventDefault()
      execute(index)
    }
    if (['ArrowDown', 'ArrowUp'].includes(e.key)) {
      e.preventDefault()
      highlight(index + (e.key === 'ArrowDown' ? 1 : -1))
    }
  }
  render()
  input.focus()
}
