import { $, all, icons, icon } from './ui.js'
import { makeGui } from './gui-data.js'

export function screenUI({ get, choose, commit, inspect, properties, selectTool }) {
  let index = -1,
    visible = true
  const stage = $('#screenUI')
  const pct = (n) => +(n * 100).toFixed(3)
  const limit = (n, max = 1, min = 0) => Math.max(min, Math.min(max, +n.toFixed(5)))
  const items = () => get().gui || []
  function save(next, active) {
    const project = { ...get(), gui: next }
    if (!next.length) delete project.gui
    if (commit(project)) select(active)
  }
  function select(i) {
    choose()
    index = i
    selectTool()
    inspect()
  }
  function update(patch) {
    save(
      items().map((g, i) => (i === index ? { ...g, ...patch } : g)),
      index,
    )
  }
  function duplicate() {
    const g = items()[index]
    save(
      [...items(), { ...g, x: limit(g.x + 0.03, 1 - g.w), y: limit(g.y + 0.03, 1 - g.h) }],
      items().length,
    )
  }
  function remove() {
    save(
      items().filter((_, i) => i !== index),
      -1,
    )
  }
  function draw() {
    stage.replaceChildren()
    stage.hidden = !visible && !document.body.classList.contains('run')
    $('#uiVisible').classList.toggle('active', visible)
    $('#uiEdit').disabled = index < 0
    const tree = $('#guiTree'),
      query = $('#search').value.trim().toLowerCase()
    tree.replaceChildren()
    if (items().length) tree.innerHTML = '<div>' + icon('panels-top-left') + 'ScreenGui</div>'
    items().forEach((g, i) => {
      const row = document.createElement('button')
      row.classList.add('service')
      row.innerHTML = icon(
        g.kind === 'Frame' ? 'square' : g.kind === 'TextButton' ? 'rectangle-horizontal' : 'type',
      )
      row.append(g.name)
      row.classList.toggle('selected', index === i)
      row.hidden = !(g.name + ' ' + g.kind + ' gui').toLowerCase().includes(query)
      row.onclick = () => {
        select(i)
        properties()
      }
      tree.append(row)
      if (!g.visible) return
      const el = document.createElement('div')
      Object.assign(el.style, {
        left: pct(g.x) + '%',
        top: pct(g.y) + '%',
        width: pct(g.w) + '%',
        height: pct(g.h) + '%',
        backgroundColor:
          g.bg +
          Math.round(255 * (1 - g.alpha))
            .toString(16)
            .padStart(2, '0'),
        color: g.color,
        fontSize: g.font + 'px',
      })
      el.textContent = g.text
      el.className = 'widget'
      if (index === i) {
        el.classList.add('picked')
        el.append(document.createElement('b'))
      }
      stage.append(el)
      el.onpointerdown = (e) => {
        if (!e.isPrimary || e.button !== 0) return
        el.setPointerCapture(e.pointerId)
        const sizing = e.target !== el,
          w = stage.clientWidth,
          h = stage.clientHeight
        let patch
        el.onpointermove = (move) => {
          if (!el.hasPointerCapture(move.pointerId)) return
          const dx = (move.clientX - e.clientX) / w,
            dy = (move.clientY - e.clientY) / h
          if (sizing) {
            patch = { w: limit(g.w + dx, 1 - g.x, 0.01), h: limit(g.h + dy, 1 - g.y, 0.01) }
            el.style.width = pct(patch.w) + '%'
            el.style.height = pct(patch.h) + '%'
          } else {
            patch = { x: limit(g.x + dx, 1 - g.w), y: limit(g.y + dy, 1 - g.h) }
            el.style.left = pct(patch.x) + '%'
            el.style.top = pct(patch.y) + '%'
          }
        }
        el.onpointercancel = draw
        el.onpointerup = () => {
          if (patch)
            save(
              items().map((item, j) => (j === i ? { ...item, ...patch } : item)),
              i,
            )
          else select(i)
        }
      }
    })
    icons()
  }
  function form() {
    const g = items()[index]
    if (!g) return
    $('#filterRow').hidden = true
    $('#className').textContent = g.kind + ' "' + g.name + '"'
    const props = $('#properties')
    props.innerHTML = '<details open><summary>Data</summary></details>'
    const fields = {
      name: 'Name',
      visible: 'Visible',
      text: 'Text',
      font: 'TextSize',
      color: 'TextColor3',
      bg: 'BackgroundColor3',
      alpha: 'BackgroundTransparency',
      x: 'Position X %',
      y: 'Position Y %',
      w: 'Size X %',
      h: 'Size Y %',
    }
    for (const [k, label] of Object.entries(fields)) {
      if (g.kind === 'Frame' && ['text', 'font', 'color'].includes(k)) continue
      const row = document.createElement('label')
      row.dataset.property = k
      row.innerHTML = '<span>' + label + '</span><input id="ui-' + k + '">'
      const input = row.lastChild
      input.type =
        k === 'visible'
          ? 'checkbox'
          : ['bg', 'color'].includes(k)
            ? 'color'
            : typeof g[k] === 'number'
              ? 'number'
              : 'text'
      const scale = 'xywh'.includes(k)
      if (input.type === 'checkbox') input.checked = g[k]
      else input.value = scale ? pct(g[k]) : g[k]
      input.step = 'any'
      input.onchange = () =>
        update({
          [k]:
            input.type === 'checkbox'
              ? input.checked
              : input.type === 'number'
                ? input.valueAsNumber / (scale ? 100 : 1)
                : input.value,
        })
      props.firstChild.append(row)
    }
    const btn = document.createElement('button')
    btn.className = 'danger'
    btn.textContent = 'Delete ' + g.kind
    btn.onclick = remove
    props.append(btn)
  }
  for (const btn of all('[data-gui-add]'))
    btn.onclick = () => {
      visible = true
      save([...items(), makeGui(btn.dataset.guiAdd, items().length)], items().length)
    }
  $('#uiVisible').onclick = () => {
    visible = !visible
    draw()
  }
  $('#uiEdit').onclick = properties
  return {
    draw,
    form,
    reset() {
      index = -1
    },
    get active() {
      return items()[index]
    },
    duplicate,
    remove,
  }
}
