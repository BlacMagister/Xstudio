import {
  createIcons,
  Files,
  Braces,
  Zap,
  Maximize2,
  Save,
  History,
  Command,
  ChevronRight,
  Bookmark,
  Clock3,
  Archive,
  Earth,
  Video,
  Users,
  Lightbulb,
  MonitorSmartphone,
  SquareTerminal,
  PersonStanding,
  PanelsTopLeft,
  ScrollText,
  PackageOpen,
  Orbit,
  Group,
  Ungroup,
  Hammer,
  Folder,
  Type,
  RectangleHorizontal,
  Eye,
  PanelRight,
  RotateCw,
  Cylinder,
  TriangleRight,
  Pyramid,
  Anchor,
  Lock,
  ListChecks,
  ListTree,
  Magnet,
  Axis3d,
  LayoutGrid,
  Sun,
  Search,
  FileCheck,
  MapPin,
  Pause,
  ArrowUp,
  ArrowUpRight,
  ChevronDown,
  HardDriveDownload,
  Play,
  CloudUpload,
  Undo2,
  Redo2,
  Grid3x3,
  Plus,
  MousePointer2,
  Move,
  Rotate3d,
  Scaling,
  Scan,
  Minus,
  SlidersHorizontal,
  Focus,
  Copy,
  Trash2,
  Square,
  Sparkles,
  Layers,
  X,
  Blocks,
  Bot,
  MoonStar,
  Box,
  Circle,
  Flag,
  Coins,
  Trees,
  House,
  Package,
  Fence,
  Mountain,
  LandPlot,
  Component,
  CodeXml,
  FileDown,
  FolderOpen,
  Download,
  FilePlus,
  Plug,
} from 'lucide'
const icons = () => {
  createIcons({
    icons: {
      Files,
      Braces,
      Zap,
      Maximize2,
      Save,
      History,
      Command,
      ChevronRight,
      Bookmark,
      Clock3,
      Archive,
      Earth,
      Video,
      Users,
      Lightbulb,
      MonitorSmartphone,
      SquareTerminal,
      PersonStanding,
      PanelsTopLeft,
      ScrollText,
      PackageOpen,
      Orbit,
      Group,
      Ungroup,
      Hammer,
      Folder,
      Type,
      RectangleHorizontal,
      Eye,
      PanelRight,
      RotateCw,
      Cylinder,
      TriangleRight,
      Pyramid,
      Anchor,
      Lock,
      ListChecks,
      ListTree,
      Magnet,
      Axis3d,
      LayoutGrid,
      Sun,
      Search,
      FileCheck,
      MapPin,
      Pause,
      ArrowUp,
      ArrowUpRight,
      ChevronDown,
      HardDriveDownload,
      Play,
      CloudUpload,
      Undo2,
      Redo2,
      Grid3x3,
      Plus,
      MousePointer2,
      Move,
      Rotate3d,
      Scaling,
      Scan,
      Minus,
      SlidersHorizontal,
      Focus,
      Copy,
      Trash2,
      Square,
      Sparkles,
      Layers,
      X,
      Blocks,
      Bot,
      MoonStar,
      Box,
      Circle,
      Flag,
      Coins,
      Trees,
      House,
      Package,
      Fence,
      Mountain,
      LandPlot,
      Component,
      CodeXml,
      FileDown,
      FolderOpen,
      Download,
      FilePlus,
      Plug,
    },
  })
  for (const svg of document.querySelectorAll('svg[data-lucide]'))
    svg.removeAttribute('data-lucide')
}
const symbols = {
  character: 'bot',
  block: 'box',
  ball: 'circle',
  cylinder: 'cylinder',
  wedge: 'triangle-right',
  corner: 'pyramid',
  spawn: 'flag',
  coin: 'coins',
  tree: 'trees',
  house: 'house',
  crate: 'package',
  fence: 'fence',
  rock: 'mountain',
  island: 'land-plot',
  bridge: 'component',
}
const $ = (q) => document.querySelector(q)
const all = (q) => [...document.querySelectorAll(q)]
const icon = (name) => '<i data-lucide="' + name + '"></i>'
const dialog = $('dialog')
const menuAnchors = {
  Edit: '#editMenu',
  View: '#viewMenu',
  Window: '#windows',
  Character: '#character',
  Playtest: '#testMode',
  Proyek: '#project',
  'Insert Part': '#add',
  Color: '#paint',
  Material: '#surface',
  Group: '#group',
}
function alignMenu() {
  const button = $(dialog.dataset.anchor)
  if (!button?.offsetWidth) return
  const rect = button.getBoundingClientRect()
  dialog.style.left = Math.max(4, Math.min(innerWidth - dialog.offsetWidth - 4, rect.left)) + 'px'
  dialog.style.top =
    Math.max(2, Math.min(innerHeight - dialog.offsetHeight - 3, rect.bottom + 2)) + 'px'
}
window.addEventListener('resize', () => {
  if (dialog.open && dialog.dataset.anchor) alignMenu()
})
dialog.addEventListener('click', (e) => {
  if (!dialog.dataset.anchor || e.target !== dialog) return
  const r = dialog.getBoundingClientRect()
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
    dialog.close()
})
function modal(title, html) {
  $('h2').textContent = title
  $('#body').innerHTML = html + '<p class="error" role="alert"></p>'
  icons()
  const anchor = menuAnchors[title]
  delete dialog.dataset.anchor
  dialog.style.removeProperty('left')
  dialog.style.removeProperty('top')
  if (anchor && $(anchor).offsetWidth) dialog.dataset.anchor = anchor
  dialog.showModal()
  if (dialog.dataset.anchor) alignMenu()
  dialog.scrollTop = 0
}
function requestClose() {
  if ($('#desk')) $('#desk').dispatchEvent(new Event('request-close'))
  else dialog.close()
}
$('#dismiss').onclick = requestClose
dialog.oncancel = (e) => {
  if ($('#desk')) {
    e.preventDefault()
    requestClose()
  }
}
dialog.onclose = () => {
  if (!dialog.open) $('#body').replaceChildren()
}

export { $, all, dialog, modal, icons, icon, symbols }
