import { $, all, modal, icon, icons, dialog, symbols } from './ui.js'
import { catalog } from './world.js'

const docked = matchMedia(
  '(min-width: 640px) and (orientation: landscape), (min-width: 821px) and (min-height:541px)',
)
const dock = $('aside')
export function reveal(tab) {
  if (!docked.matches) return
  dock.classList.remove('closed')
  if (tab === 'properties') dock.classList.remove('noProps')
  if (tab === 'explorer') dock.classList.remove('noTree')
  if (tab === 'ai') dock.classList.remove('noTree', 'noProps')
}
function resize(selector, fn) {
  const el = $(selector)
  el.onpointerdown = (e) => {
    el.setPointerCapture(e.pointerId)
    e.preventDefault()
  }
  el.onpointermove = (e) => {
    if (el.hasPointerCapture(e.pointerId)) fn(e)
  }
}
const clamp = (n, min, max) => Math.max(min, Math.min(max, n))
resize('#dockResize', (e) =>
  dock.style.setProperty(
    '--dockW',
    clamp(dock.getBoundingClientRect().right - e.clientX, 202, innerWidth * 0.54) + 'px',
  ),
)
resize('#splitResize', (e) => {
  const rect = $('#explorer').getBoundingClientRect()
  dock.style.setProperty(
    '--split',
    clamp((100 * (e.clientY - rect.top)) / rect.height, 24, 76) + '%',
  )
})
$('#hideTree').onclick = () => hide('noTree', 'noProps')
$('#hideProps').onclick = () => hide('noProps', 'noTree')
function hide(name, other) {
  if (dock.classList.contains(other)) {
    dock.classList.remove(other)
    dock.classList.add('closed')
  } else dock.classList.add(name)
}
$('#dockToggle').onclick = () => {
  if (docked.matches) dock.classList.toggle('closed')
  else $('#mobilelist').click()
}
let ratio = 0
function size() {
  const container = $('#screen'),
    stage = $('#stage')
  stage.style.flex = ratio ? 'none' : ''
  stage.style.width = ratio
    ? Math.min(container.clientWidth, container.clientHeight * ratio) + 'px'
    : ''
  stage.style.height = ratio
    ? Math.min(container.clientHeight, container.clientWidth / ratio) + 'px'
    : ''
  $('#restoreSize').hidden = !ratio
}
new ResizeObserver(size).observe($('#screen'))
$('#restoreSize').onclick = () => {
  ratio = 0
  size()
}
$('#device').onclick = $('#previewSize').onclick = () => {
  modal(
    'Device Emulator',
    '<p>Pratinjau rasio layar untuk kamera dan UI.</p>' +
      [
        ['Fit', 0],
        ['Phone · 19.5 × 9', 19.5 / 9],
        ['Portrait · 9 × 19.5', 9 / 19.5],
        ['Tablet · 4 × 3', 4 / 3],
        ['Desktop · 16 × 9', 16 / 9],
      ]
        .map(
          ([name, value]) =>
            '<button class="choice" data-ratio="' +
            value +
            '">' +
            icon('monitor-smartphone') +
            name +
            '</button>',
        )
        .join(''),
  )
  for (const btn of all('[data-ratio]'))
    btn.onclick = () => {
      ratio = Number(btn.dataset.ratio)
      size()
      dialog.close()
    }
}

export function output(text, error = false) {
  const line = document.createElement('div')
  line.textContent = new Date().toTimeString().slice(0, 8) + '  ' + text
  line.classList.toggle('invalid', error)
  const log = $('#log')
  log.append(line)
  if (log.children.length > 200) log.firstElementChild.remove()
  filterLog()
  log.scrollTop = log.scrollHeight
}
function filterLog() {
  const q = $('#logSearch').value.toLowerCase()
  for (const line of $('#log').children) line.hidden = !line.textContent.toLowerCase().includes(q)
}
$('#logSearch').oninput = filterLog
$('#clearLog').onclick = () => $('#log').replaceChildren()
for (const btn of all('#hideLog,#mobileOutput,#quickOutput,#bottomOutput,#showOutput'))
  btn.onclick = () => {
    const el = $('#console')
    el.hidden = !el.hidden
    $('#log').scrollTop = $('#log').scrollHeight
  }
document.addEventListener('studio-log', (e) => output(e.detail.text, e.detail.error))

export function library(add, close, preview) {
  const el = $('#library')
  let kind = 'all'
  const names = {
    block: 'Block',
    ball: 'Ball',
    cylinder: 'Cylinder',
    wedge: 'Wedge',
    corner: 'Corner Wedge',
    spawn: 'SpawnLocation',
    coin: 'Coin',
    tree: 'Pine Tree',
    house: 'House',
    crate: 'Crate',
    fence: 'Fence',
    rock: 'Rock',
    bridge: 'Bridge',
    island: 'Island',
    character: 'Character',
  }
  function filter() {
    const q = $('#findModels').value.toLowerCase()
    for (const btn of all('[data-kind]')) btn.classList.toggle('active', btn.dataset.kind === kind)
    for (const btn of all('[data-model]')) {
      const k = btn.dataset.model
      btn.hidden =
        !(k + ' ' + catalog[k][0] + ' ' + names[k]).toLowerCase().includes(q) ||
        (kind !== 'all' && kind !== (catalog[k][2] ? 'parts' : 'models'))
    }
  }
  for (const k of Object.keys(catalog)) {
    const btn = document.createElement('button')
    btn.innerHTML = icon(symbols[k]) + names[k]
    btn.dataset.model = k
    btn.style.setProperty('--tint', catalog[k][1])
    btn.onclick = () => {
      add(k)
      if (!docked.matches || innerWidth < 960) el.hidden = true
    }
    $('#models').append(btn)
  }
  $('#mobilebox').onclick =
    $('#toolbox').onclick =
    $('#hideLibrary').onclick =
      () => {
        close()
        el.hidden = !el.hidden
        if (!el.hidden)
          for (const btn of all('[data-model]')) {
            if (btn.firstChild.tagName === 'IMG') continue
            const src = preview(btn.dataset.model)
            if (src) {
              const img = new Image()
              img.alt = ''
              img.src = src
              btn.firstChild.replaceWith(img)
            }
          }
        filter()
      }
  $('#findModels').oninput = filter
  for (const btn of all('[data-kind]'))
    btn.onclick = () => {
      kind = btn.dataset.kind
      filter()
    }
  icons()
}

// Persist the pane dimensions independently of the project and its export.
resize('#consoleResize', (e) => {
  const rect = $('#editor').getBoundingClientRect()
  $('#console').style.setProperty(
    '--logSize',
    clamp((100 * (rect.bottom - e.clientY)) / rect.height, 15, 65) + '%',
  )
})
const dimensions = [
  [dock, '--dockW', 'px', 202, 1600],
  [dock, '--split', '%', 24, 76],
  [$('#console'), '--logSize', '%', 15, 65],
]
const layoutKey = 'xstudio-workbench-layout-v1'
try {
  const layout = JSON.parse(localStorage.getItem(layoutKey))
  for (const [el, key, unit, min, max] of dimensions)
    if (Number.isFinite(layout?.[key]))
      el.style.setProperty(key, clamp(layout[key], min, max) + unit)
} catch {}
let timer
const saveLayout = new MutationObserver(() => {
  clearTimeout(timer)
  timer = setTimeout(() => {
    try {
      const values = {}
      for (const [el, key] of dimensions) values[key] = parseFloat(el.style.getPropertyValue(key))
      localStorage.setItem(layoutKey, JSON.stringify(values))
    } catch {}
  }, 100)
})
for (const el of [dock, $('#console')])
  saveLayout.observe(el, { attributes: true, attributeFilter: ['style'] })
