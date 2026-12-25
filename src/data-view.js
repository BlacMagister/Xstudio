import { $, modal, dialog, icon } from './ui.js'
import { catalog } from './world.js'

// Sort a projection only. Row actions always address the original object index.
export function dataView(project, classOf, focus, script) {
  const columns = [
    '#',
    'Nama',
    'Script',
    'Class',
    'X',
    'Y',
    'Z',
    'Material',
    'Warna',
    'Grup',
    'Anchored',
    'Locked',
  ]
  const rows = project.items.map((o, i) => {
    const values = [
      i + 1,
      o.name,
      o.script ? o.script.split('\n').length : 0,
      classOf(o),
      ...o.pos,
      o.material ?? 'Plastic',
      o.color,
      (o.path || []).map((g) => g.name).join(' / '),
      (o.anchored ?? true) ? 'Ya' : 'Tidak',
      o.locked ? 'Ya' : 'Tidak',
    ]
    return { i, values, text: [o.type, catalog[o.type][0], ...values].join(' ').toLowerCase() }
  })
  modal(
    'Data Viewer  /  ' + project.name,
    `
    <div id="dataView">
      <div class="row">
        <div class="find">${icon('search')}<input id="filterData" type="search" placeholder="Cari nama, grup, material…" aria-label="Cari objek"></div>
        <select id="dataKind" aria-label="Filter objek"><option value="all">Semua</option><option value="script">Ada skrip</option><option value="locked">Locked</option><option value="loose">Unanchored</option></select>
      </div>
      <div id="dataScroll"><table><thead><tr></tr></thead><tbody></tbody></table><p id="noData"></p></div>
      <div class="row"><span id="dataCount"></span><div class="spacer"></div><button class="primary" id="selectRows">Pilih hasil</button></div>
    </div>`,
  )
  const head = $('#dataView thead tr'),
    body = $('#dataView tbody')
  const query = $('#filterData'),
    kind = $('#dataKind'),
    select = $('#selectRows')
  const comparator = new Intl.Collator('id', { numeric: true, sensitivity: 'base' })
  let col = 0,
    direction = 1
  columns.forEach((title, k) => {
    const cell = document.createElement('th')
    const btn = document.createElement('button')
    btn.textContent = title
    btn.onclick = () => {
      direction = k === col ? -direction : 1
      col = k
      render()
    }
    cell.append(btn)
    head.append(cell)
  })
  function render() {
    const terms = query.value.trim().toLowerCase().split(/\s+/)
    const filtered = rows.filter(({ i, text }) => {
      const o = project.items[i]
      return (
        terms.every((term) => text.includes(term)) &&
        (kind.value === 'all' ||
          (kind.value === 'script' && o.script) ||
          (kind.value === 'locked' && o.locked) ||
          (kind.value === 'loose' && o.anchored === false))
      )
    })
    filtered.sort((a, b) => {
      const x = a.values[col],
        y = b.values[col]
      return direction * (typeof x === 'number' ? x - y : comparator.compare(x, y))
    })
    for (const [k, cell] of [...head.children].entries())
      cell.setAttribute(
        'aria-sort',
        k !== col ? 'none' : direction === 1 ? 'ascending' : 'descending',
      )
    const grid = document.createDocumentFragment()
    for (const { i, values } of filtered) {
      const tr = document.createElement('tr')
      values.forEach((v, k) => {
        const cell = tr.insertCell()
        if (k === 1 || k === 2) {
          const btn = document.createElement('button')
          btn.textContent = k === 1 ? v : v ? v + ' ln' : '+'
          btn.title = k === 1 ? 'Fokus ke ' + v : 'Buka skrip ' + values[1]
          btn.onclick = () => {
            dialog.close()
            if (k === 1) focus([i])
            else script(i)
          }
          cell.append(btn)
        } else {
          cell.textContent = typeof v === 'number' ? String(Number(v.toFixed(4))) : v
          if (k === 8) cell.style.setProperty('--swatch', v)
        }
      })
      grid.append(tr)
    }
    body.replaceChildren(grid)
    $('#dataScroll').scrollTop = 0
    $('#noData').hidden = !!filtered.length
    $('#noData').textContent = rows.length
      ? 'Tidak ada objek yang cocok.'
      : 'Workspace kosong. Tambahkan objek lewat Home → Part.'
    $('#dataCount').textContent = filtered.length + ' dari ' + rows.length + ' objek'
    select.disabled = !filtered.length
    select.onclick = () => {
      dialog.close()
      focus(filtered.map((row) => row.i))
    }
  }
  query.oninput = kind.onchange = render
  render()
}
