import { $ } from './ui.js'

const keywords = new Set(
  'local function return if then else elseif for do in while repeat until end break continue nil true false and or not type export'.split(
    ' ',
  ),
)
const builtins = new Set(
  'game workspace script task print warn error string math table pairs ipairs typeof tostring tonumber require Instance Vector3 Vector2 CFrame UDim2 Color3 Enum'.split(
    ' ',
  ),
)
const suggestions = [
  ...keywords,
  ...builtins,
  ...'Parent GetService FindFirstChild WaitForChild Anchored CanCollide Transparency Position Size Orientation Name Touched Connect Destroy Clone GetChildren GetDescendants'.split(
    ' ',
  ),
]
const pattern = /--[^\n]*|"(?:[^"\\\n]|\\.)*"?|'(?:[^'\\\n]|\\.)*'?|[a-zA-Z_]\w*|\b\d+(?:\.\d+)?/g
// Escape all source before inserting syntax markup. The textarea remains authoritative.
function paint(text) {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replace(pattern, (token, offset, source) => {
      const type = token.startsWith('--')
        ? 'comment'
        : /^["']/.test(token)
          ? 'string'
          : /^\d/.test(token)
            ? 'number'
            : keywords.has(token)
              ? 'keyword'
              : builtins.has(token) || source[offset + token.length] === '('
                ? 'call'
                : ''
      return type ? '<span class="' + type + '">' + token + '</span>' : token
    })
}

export function codeTools(code) {
  const layer = $('#highlight'),
    find = $('#findText'),
    replace = $('#replaceText'),
    hints = $('#hints')
  function scroll() {
    layer.scrollTop = code.scrollTop
    layer.scrollLeft = code.scrollLeft
    $('#lines').scrollTop = code.scrollTop
  }
  function edit(text, start = code.selectionStart, end = code.selectionEnd) {
    if (code.value.length + text.length - (end - start) > code.maxLength) {
      $('#output').textContent = 'Maksimal 20.000 karakter.'
      return
    }
    code.setRangeText(text, start, end, 'end')
    code.focus()
    code.oninput()
  }
  function suggest() {
    hints.replaceChildren()
    const prefix = code.value.slice(0, code.selectionStart).match(/[a-zA-Z_]\w*$/)?.[0]
    if (!prefix || prefix.length < 2 || code.selectionStart !== code.selectionEnd) return
    for (const word of suggestions
      .filter((s) => s.startsWith(prefix) && s !== prefix)
      .slice(0, 4)) {
      const btn = document.createElement('button')
      btn.textContent = word
      btn.onclick = () => edit(word, code.selectionStart - prefix.length)
      hints.append(btn)
    }
  }
  function showFind() {
    $('#searchCode').hidden = false
    find.focus()
    find.select()
  }
  $('#toggleFind').onclick = () => {
    if ($('#searchCode').hidden) showFind()
    else $('#searchCode').hidden = true
  }
  $('#findNext').onclick = () => {
    if (!find.value) return
    let index = code.value.indexOf(find.value, code.selectionEnd)
    if (index === -1) index = code.value.indexOf(find.value)
    if (index === -1) {
      $('#output').textContent = 'Teks tidak ditemukan.'
      return
    }
    code.focus()
    code.setSelectionRange(index, index + find.value.length)
    code.scrollTop = Math.max(0, (code.value.slice(0, index).split('\n').length - 3) * 20)
    suggest()
  }
  find.onkeydown = (e) => {
    if (e.key === 'Enter') $('#findNext').click()
  }
  $('#replaceAll').onclick = () => {
    if (!find.value) return
    const count = code.value.split(find.value).length - 1
    if (code.value.length + count * (replace.value.length - find.value.length) > code.maxLength) {
      $('#output').textContent = 'Maksimal 20.000 karakter.'
      return
    }
    edit(
      code.value.replaceAll(find.value, () => replace.value),
      0,
      code.value.length,
    )
    $('#output').textContent = count + ' diganti.'
  }
  code.onkeydown = (e) => {
    if (e.isComposing) return
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
      e.preventDefault()
      showFind()
    }
    if (e.key === 'Tab' && !e.shiftKey) {
      e.preventDefault()
      if (hints.firstChild) hints.firstChild.click()
      else edit('    ')
    }
  }
  code.onclick = code.onselect = suggest
  code.onscroll = scroll
  return () => {
    layer.innerHTML = paint(code.value) + '\n'
    suggest()
    scroll()
  }
}
