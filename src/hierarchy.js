// Paths keep world transforms and object indices stable for the viewport and MCP.
// Build the same ordered tree for Explorer and XML. IDs distinguish equal names.
export function hierarchy(items) {
  const roots = [],
    groups = new Map()
  items.forEach((item, index) => {
    let children = roots
    for (const info of item.path || []) {
      if (!groups.has(info.id)) {
        const node = { ...info, children: [], indices: [] }
        groups.set(info.id, node)
        children.push(node)
      }
      const group = groups.get(info.id)
      group.indices.push(index)
      children = group.children
    }
    children.push({ item, index })
  })
  return { roots, groups }
}

export function wrap(items, selection, kind, active) {
  const { groups } = hierarchy(items)
  const id = Math.max(0, ...groups.keys()) + 1
  const parent = { id, kind, name: kind }
  const picked = new Set(selection)
  const reference = items[selection[0]].path || []
  // Group selected siblings inside their parent. When wrapping an entire
  // selected container, preserve that container as a child of the new one.
  let depth = 0
  for (const group of reference) {
    if (group.id === active || !selection.every((i) => items[i].path?.[depth]?.id === group.id))
      break
    if (selection.length > 1 && groups.get(group.id).indices.every((i) => picked.has(i))) break
    depth++
  }
  const next = items.map((o, i) => {
    if (!picked.has(i)) return o
    const path = o.path || []
    const children = path
      .slice(depth)
      .filter((group) => groups.get(group.id).indices.every((j) => picked.has(j)))
    return { ...o, path: [...path.slice(0, depth), parent, ...children] }
  })
  return { items: next, id }
}

export function duplicate(items, selection) {
  const { groups } = hierarchy(items)
  let id = Math.max(0, ...groups.keys())
  const picked = new Set(selection)
  const ids = new Map()
  for (const g of groups.values()) if (g.indices.every((i) => picked.has(i))) ids.set(g.id, ++id)
  return selection.map((i) => {
    const copy = structuredClone(items[i])
    for (const g of copy.path || []) g.id = ids.get(g.id) ?? g.id
    return copy
  })
}
