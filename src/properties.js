import { $, all, dialog, modal, icon, icons } from './ui.js'
import { catalog } from './world.js'
import { behaviorOf, behaviors, labels, materials } from './mechanics.js'
import { openScript } from './scripts.js'

const collapsed = new Set()
function filterProps() {
  const query = $('#propFilter').value.trim().toLowerCase()
  for (const group of all('#properties details')) {
    const nodes = [...group.querySelectorAll('[data-property]')]
    for (const el of nodes)
      el.hidden = !(el.dataset.property + ' ' + el.textContent).toLowerCase().includes(query)
    group.hidden = nodes.every((el) => el.hidden)
    group.open = !!query || !collapsed.has(group.dataset.name)
  }
}
$('#propFilter').oninput = filterProps

$('#properties').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.matches('input')) e.target.blur()
})
export function properties(o, selection, classOf, edit) {
  const many = selection.length > 1
  const props = $('#properties')
  $('#className').textContent = many
    ? selection.length + ' objek'
    : o
      ? classOf(o) + ' · ' + o.name
      : ''
  $('#filterRow').hidden = many
  if (!o) {
    props.replaceChildren()
    icons()
    return
  }
  if (many) {
    props.innerHTML =
      '<p>Gunakan alat transformasi untuk mengedit pilihan bersama. Skala beberapa objek selalu seragam.</p><div class="tiles"></div>'
    for (const id of ['paint', 'surface', 'pin', 'lock', 'duplicate', 'remove']) {
      const btn = $('#' + id).cloneNode(true)
      btn.removeAttribute('id')
      btn.onclick = () => $('#' + id).click()
      props.querySelector('.tiles').append(btn)
    }
    icons()
    return
  }
  const uniform = !catalog[o.type][2]
  const group = (name, html) =>
    `<details data-name="${name}"><summary>${name}</summary>${html}</details>`
  const field = (label, html, alias = '') =>
    `<label data-property="${alias}"><span>${label}</span>${html}</label>`
  const selectOptions = (entries) =>
    Object.entries(entries)
      .map(([id, title]) => `<option value="${id}">${title}</option>`)
      .join('')
  const appearance =
    field('Color', '<input id="color" type="color">', 'warna') +
    field(
      'Material',
      '<select id="material">' +
        Object.keys(materials)
          .map((m) => '<option>' + m + '</option>')
          .join('') +
        '</select>',
    ) +
    field(
      'Transparency',
      '<input id="alpha" type="number" step=".1" min="0" max="1">',
      'transparansi',
    )
  const transform = Object.entries({
    pos: ['Position', 'Posisi'],
    rot: ['Orientation', 'Rotasi'],
    size: uniform ? ['Scale', 'Skala'] : ['Size', 'Ukuran'],
  })
    .map(([k, [name, label]]) => {
      const fields = uniform && k === 'size' ? [o.size[0]] : o[k]
      return `<div data-property="${label}" class="vector"><span>${name}</span><div class="row">${fields
        .map(
          (n, i) =>
            `<label><b>${fields.length === 3 ? 'XYZ'[i] : '×'}</b><input aria-label="${label} ${'XYZ'[i]}" type="number" step="any" data-field="${k}" data-i="${i}" value="${n}"></label>`,
        )
        .join('')}</div></div>`
    })
    .join('')
  const physics = ['Anchored', 'CanCollide', 'Locked']
    .map((label, i) =>
      field(label, '<input type="checkbox" id="' + ['anchored', 'collide', 'locked'][i] + '">'),
    )
    .join('')
  const behavior = uniform
    ? ''
    : field(
        'Mekanik',
        '<select id="behavior"><option value="">' +
          (o.script && !behaviorOf(o) ? 'Kustom' : 'Tidak ada') +
          '</option>' +
          selectOptions(labels) +
          '</select>',
      )
  props.innerHTML =
    group('Appearance', appearance) +
    group(
      'Data',
      field('ClassName', '<span>' + classOf(o) + '</span>') +
        field('Name', '<input id="objname" maxlength="64">', 'nama') +
        field('Parent', '<span id="parentName"></span>'),
    ) +
    group('Transform', transform) +
    group(
      'Behavior',
      physics +
        behavior +
        '<button class="choice" data-property="script" id="script">' +
        icon('code-xml') +
        'Skrip Luau' +
        (o.script ? ' •' : '') +
        '</button>',
    )
  for (const el of all('#properties details'))
    el.ontoggle = () => {
      if ($('#propFilter').value || !el.isConnected) return
      if (el.open) collapsed.delete(el.dataset.name)
      else collapsed.add(el.dataset.name)
    }
  $('#material').value = o.material || 'Plastic'
  $('#material').onchange = (e) => edit({ material: e.target.value })
  $('#alpha').value = o.transparency || 0
  $('#alpha').onchange = (e) => edit({ transparency: e.target.valueAsNumber })
  $('#anchored').checked = o.anchored ?? true
  $('#collide').checked = o.collide ?? o.type !== 'coin'
  $('#locked').checked = o.locked ?? false
  for (const key of ['anchored', 'collide', 'locked'])
    $('#' + key).onchange = (e) => edit({ [key]: e.target.checked })
  if (!uniform) {
    $('#behavior').value = behaviorOf(o)
    if (['gate', 'switch'].includes(behaviorOf(o))) {
      $('#script').insertAdjacentHTML(
        'beforebegin',
        field('Saluran', '<input id="channel" type="number" min="1" max="99">'),
      )
      $('#channel').value = o.channel || 1
      $('#channel').onchange = (e) => edit({ channel: e.target.valueAsNumber })
    }
    $('#behavior').onchange = (e) => {
      const script = behaviors[e.target.value] || ''
      if (o.script && !behaviorOf(o)) {
        modal(
          'Ganti skrip?',
          '<p>Mekanik ini mengganti skrip kustom pada objek.</p><button id="replace" class="primary">Ganti skrip</button>',
        )
        $('#replace').onclick = () => {
          if (edit({ script })) dialog.close()
        }
        e.target.value = ''
      } else edit({ script })
    }
  }
  $('#parentName').textContent = o.path?.at(-1)?.name || 'Workspace'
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
  $('#script').onclick = () => openScript(o, edit)
  filterProps()
  icons()
}
