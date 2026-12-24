export const guiTypes = ['Frame', 'TextLabel', 'TextButton']
export function makeGui(kind, index) {
  return {
    kind,
    name: kind,
    x: 0.08 + (index % 6) * 0.035,
    y: 0.1 + (index % 6) * 0.11,
    w: 0.36,
    h: 0.1,
    text: kind === 'TextButton' ? 'Button' : kind === 'Frame' ? '' : 'Label',
    bg: kind === 'TextButton' ? '#335fff' : '#ffffff',
    color: kind === 'TextButton' ? '#ffffff' : '#191a1f',
    alpha: 0,
    font: 18,
    visible: true,
  }
}
export function guiXml(gui, node, escapeXML) {
  if (!gui?.length) return ''
  function color(name, hex) {
    const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    return (
      '<Color3 name="' +
      name +
      '"><R>' +
      rgb[0] +
      '</R><G>' +
      rgb[1] +
      '</G><B>' +
      rgb[2] +
      '</B></Color3>'
    )
  }
  function dim(name, x, y) {
    return (
      '<UDim2 name="' + name + '"><XS>' + x + '</XS><XO>0</XO><YS>' + y + '</YS><YO>0</YO></UDim2>'
    )
  }
  const contents = gui
    .map((g, i) =>
      node(
        g.kind,
        g.name,
        dim('Position', g.x, g.y) +
          dim('Size', g.w, g.h) +
          color('BackgroundColor3', g.bg) +
          '<float name="BackgroundTransparency">' +
          g.alpha +
          '</float><int name="BorderSizePixel">0</int><bool name="Visible">' +
          g.visible +
          '</bool><int name="ZIndex">' +
          (i + 1) +
          '</int>' +
          (g.kind === 'Frame'
            ? ''
            : color('TextColor3', g.color) +
              '<string name="Text">' +
              escapeXML(g.text) +
              '</string><float name="TextSize">' +
              g.font +
              '</float>'),
      ),
    )
    .join('')
  return node(
    'StarterGui',
    'StarterGui',
    '',
    node('ScreenGui', 'ScreenGui', '<bool name="IgnoreGuiInset">true</bool>', contents),
  )
}
