import { $, icon, symbols, icons } from './ui.js'
import { catalog } from './world.js'
import { hierarchy } from './hierarchy.js'

export const folded = new Set()
export function explorer(items, selection, active, classOf, choose, openScript) {
  const list = $('#list'),
    container = $('#instances'),
    pos = container.scrollTop
  list.replaceChildren()
  const closed = $('#branch').getAttribute('aria-expanded') === 'false'
  list.hidden = closed
  const query = $('#search').value.trim().toLowerCase()
  for (const btn of document.querySelectorAll('#instances > button'))
    btn.hidden =
      (closed && ['cameraNode', 'terrainNode'].includes(btn.id)) ||
      !btn.textContent.toLowerCase().includes(query)
  const { roots, groups } = hierarchy(items)
  function entry(text, img, depth, selected, click) {
    const btn = document.createElement('button')
    btn.style.setProperty('--depth', depth)
    btn.innerHTML = icon(img) + '<span></span>'
    btn.querySelector('span').textContent = text
    btn.classList.toggle('selected', selected)
    btn.setAttribute('aria-pressed', String(selected))
    btn.onclick = click
    return btn
  }
  function nodes(entries, depth = 1, showAll = false) {
    const fragment = document.createDocumentFragment()
    for (const node of entries) {
      const { item, index: i } = node
      if (!item) {
        const match = showAll || (node.kind + ' ' + node.name).toLowerCase().includes(query)
        const children = nodes(node.children, depth + 1, match)
        if (!match && !children.childElementCount) continue
        const btn = entry(
          node.name,
          node.kind === 'Folder' ? 'folder' : 'blocks',
          depth,
          active === node.id,
          (e) => choose(node.indices, e, node.id),
        )
        btn.classList.add('container')
        const arrow = document.createElement('button')
        arrow.title = 'Expand / Collapse'
        arrow.innerHTML = icon('chevron-down')
        arrow.setAttribute('aria-expanded', String(!folded.has(node.id) || !!query))
        arrow.onclick = () => {
          if (folded.has(node.id)) folded.delete(node.id)
          else folded.add(node.id)
          explorer(items, selection, active, classOf, choose, openScript)
          icons()
        }
        const row = document.createElement('div')
        row.style.setProperty('--depth', depth)
        row.className = 'treeRow'
        row.append(arrow, btn)
        fragment.append(row)
        if (!folded.has(node.id) || query) fragment.append(children)
        continue
      }
      const search = [
        item.name,
        item.type,
        classOf(item),
        catalog[item.type][0],
        item.script ? 'script' : '',
        item.locked ? 'locked' : '',
      ]
      if (!showAll && !search.join(' ').toLowerCase().includes(query)) continue
      const btn = entry(item.name, symbols[item.type], depth, selection.includes(i), (e) =>
        choose([i], e, null),
      )
      if (item.locked) btn.insertAdjacentHTML('beforeend', icon('lock'))
      btn.title = classOf(item) + ' · ' + item.name
      fragment.append(btn)
      if (item.script) {
        const child = entry('Script', 'scroll-text', depth + 1, false, () => openScript(i))
        child.className = 'child'
        fragment.append(child)
      }
    }
    return fragment
  }
  list.append(nodes(roots))
  if (!list.childElementCount && query && items.length) list.innerHTML = '<p>Tidak ada hasil.</p>'
  container.scrollTop = pos
  const chosen = list.querySelector('.selected')
  if (chosen && selection.length === 1 && !query && container.clientHeight)
    chosen.scrollIntoView({ block: 'nearest' })
  return groups.get(active)
}
export function groupFields(group, rename) {
  $('#filterRow').hidden = true
  $('#className').textContent = group.kind + ' "' + group.name + '"'
  $('#properties').innerHTML =
    '<details open><summary>Data</summary><label data-property="name"><span>Name</span><input id="groupName" maxlength="64"></label><div data-property="class"><span>ClassName</span>' +
    group.kind +
    '</div><div data-property="count"><span>Objects</span>' +
    group.indices.length +
    '</div></details><button id="splitGroup">' +
    icon('ungroup') +
    'Ungroup</button>'
  $('#groupName').value = group.name
  $('#groupName').onchange = (e) => rename(e.target.value.trim())
  $('#splitGroup').onclick = () => $('#ungroup').click()
  icons()
}
