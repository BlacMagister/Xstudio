// Keep offsets in UTF-16 code units, the coordinate system of textarea selections.
// Mask strings and comments before scanning declarations, including Luau long brackets.
function mask(source) {
  const pattern = /--\[(=*)\[|--[^\n]*|\[(=*)\[|["'`]/g
  let result = '',
    start = 0,
    match
  while ((match = pattern.exec(source))) {
    const i = match.index
    result += source.slice(start, i)
    if (match[1] !== undefined || match[2] !== undefined) {
      const closing = ']' + (match[1] ?? match[2]) + ']'
      const end = source.indexOf(closing, pattern.lastIndex)
      pattern.lastIndex = end < 0 ? source.length : end + closing.length
    } else if (match[0].length === 1) {
      while (pattern.lastIndex < source.length) {
        const ch = source[pattern.lastIndex++]
        if (ch === '\\' && pattern.lastIndex < source.length) pattern.lastIndex++
        else if (ch === match[0] || ch === '\n') break
      }
    }
    result += source.slice(i, pattern.lastIndex).replace(/[^\n]/g, ' ')
    start = pattern.lastIndex
  }
  return result + source.slice(start)
}
export function outline(source) {
  const symbols = []
  let start = 0
  for (const [i, line] of mask(source).split('\n').entries()) {
    const fn = line.match(
      /^\s*(?:local\s+)?(?:function\s+([A-Za-z_][\w.:]*)|([A-Za-z_][\w.:]*)\s*=\s*function)\s*[(<]/,
    )
    const event = line.match(/^\s*([a-zA-Z_]\w*[.\w]*)\s*:\s*(?:Once|Connect)\s*\(\s*function\s*\(/)
    const name = fn?.[1] || fn?.[2] || event?.[1]
    if (name)
      symbols.push({
        name,
        line: i + 1,
        offset: start + line.indexOf(name, fn?.[1] ? line.indexOf('function') + 8 : 0),
        kind: event ? 'event' : 'function',
      })
    start += line.length + 1
  }
  return symbols
}

export function findLines(sources, query, matchCase = false, limit = 150) {
  if (!query) return []
  const matches = []
  const re = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), matchCase ? '' : 'i')
  for (const [index, text] of sources.entries()) {
    if (!text) continue
    let start = 0
    for (const [i, row] of text.split('\n').entries()) {
      const match = re.exec(row)
      if (match) {
        const left = Math.max(0, match.index - 24)
        matches.push({
          index,
          line: i + 1,
          offset: start + match.index,
          length: match[0].length,
          preview: (left ? '…' : '') + row.slice(left, left + 125).trim(),
        })
        if (matches.length >= limit) return matches
      }
      start += row.length + 1
    }
  }
  return matches
}
