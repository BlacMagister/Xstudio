import { $, all, modal, dialog, icon } from './ui.js'
import { object } from './world.js'
import { wrap } from './hierarchy.js'

function menu(title, options) {
  modal(
    title,
    options
      .map(
        ([name, img, action, hotkey], i) =>
          '<button class="choice" data-cmd="' +
          i +
          '" ' +
          (typeof action === 'string' && $('#' + action).disabled ? 'disabled' : '') +
          '>' +
          icon(img) +
          name +
          '<small>' +
          (hotkey || '') +
          '</small></button>',
      )
      .join(''),
  )
  all('[data-cmd]').forEach(
    (btn, i) =>
      (btn.onclick = () => {
        const action = options[i][2]
        dialog.close()
        if (typeof action === 'string') $('#' + action).click()
        else action()
      }),
  )
}
export function setupTools({
  ribbon,
  addType,
  connectModal,
  append,
  get,
  selection,
  edit,
  info,
  place,
}) {
  $('#project').setAttribute('aria-label', 'File')
  $('#titleProject').onclick = $('#placeTab').onclick = () => $('#project').click()
  $('#newTab').onclick = () => $('#templates').click()
  $('#pluginsMCP').onclick = connectModal
  $('#import3D').onclick = () => {
    $('#project').click()
    $('#open').click()
  }
  $('#quickScript').onclick = () => $('#openScript').click()
  $('#cameraNode').onclick = () => $('#viewpoint').click()
  $('#playersNode').onclick = () => ribbon('avatar')
  $('#guiNode').onclick = $('#gui').onclick = () => ribbon('ui')
  $('#avatarAdd').onclick = () => addType('character')
  $('#spawnAdd').onclick = () => addType('spawn')
  $('#avatars').onclick = () => {
    $('#mobilelist').click()
    $('#search').value = 'character'
    $('#search').oninput()
  }
  $('#character').onclick = () =>
    menu('Character', [
      ['Character', 'person-standing', 'avatarAdd'],
      ['SpawnLocation', 'flag', 'spawnAdd'],
      ['Avatar tools', 'users', () => ribbon('avatar')],
    ])
  $('#testMode').onclick = () =>
    menu(
      'Playtest',
      ['Test', 'Test Here'].map((name, i) => [
        name,
        i ? 'map-pin' : 'play',
        () => ($('#testMode span').textContent = name),
      ]),
    )
  $('#editMenu').onclick = () =>
    menu('Edit', [
      ['Undo', 'undo-2', 'undo', 'Ctrl Z'],
      ['Redo', 'redo-2', 'redo', 'Ctrl Y'],
      ['Duplicate', 'copy', 'duplicate', 'Ctrl D'],
      ['Delete', 'trash-2', 'remove', 'Del'],
      ['Group as Model', 'group', 'group', 'Ctrl G'],
      ['Group as Folder', 'folder', 'folder', 'Ctrl Alt G'],
      ['Ungroup', 'ungroup', 'ungroup', 'Ctrl U'],
      ['Multi-Select', 'list-checks', 'multi'],
    ])
  $('#viewMenu').onclick = () =>
    menu('View', [
      ['Camera', 'video', 'viewpoint'],
      ['Frame All', 'scan', 'home'],
      ['Focus', 'focus', 'focus', 'F'],
      ['Grid', 'grid-3x3', 'grid'],
      ['Day / Night', 'moon-star', 'light'],
      ['Device Emulator', 'monitor-smartphone', 'device'],
      ['Snap to Grid', 'magnet', 'snap'],
    ])
  $('#windows').onclick = () =>
    menu('Window', [
      ['Source', 'code-xml', 'sourceDesk'],
      ['Data Viewer', 'grid-3x3', 'dataViewBtn'],
      ['Pencarian cepat', 'search', 'commands', 'Ctrl K'],
      ['Fokus viewport', 'maximize-2', 'focusLayout', 'Shift F'],
      ['Explorer', 'list-tree', 'showExplorer'],
      ['Properties', 'panels-top-left', 'showProps'],
      ['Toolbox', 'hammer', 'toolbox'],
      ['Output', 'square-terminal', 'showOutput'],
      ['Assistant', 'sparkles', 'showAI'],
      [
        'Reset layout',
        'layout-grid',
        () => {
          const dock = $('aside')
          dock.removeAttribute('style')
          $('#console').style.removeProperty('--logSize')
          dock.classList.remove('closed', 'noProps', 'noTree')
          $('#library').hidden = $('#console').hidden = true
          $('#restoreSize').click()
          $('#showExplorer').click()
          $('#close').click()
          ribbon('home')
        },
      ],
    ])
  $('#helpMenu').onclick = () =>
    modal(
      'Xstudio · 1.0.0',
      '<p>Putar HP mendatar untuk menampilkan Explorer dan Properties berdampingan dengan viewport. Seret batas panel untuk mengatur ukuran.</p><h3>Viewport</h3><p>Seret ruang kosong untuk memutar kamera. Gunakan dua jari untuk geser dan zoom. Pilih Part lalu seret untuk memindahkannya.</p><p>Ctrl K · Perintah, objek dan skrip<br>Ctrl . · Fungsi dan event<br>Shift F · Fokus viewport<br>1–4 · Select, Move, Scale, Rotate<br>WASD + QE · Kamera<br>F · Fokus pilihan<br>Alt + klik · Pilih anggota Model<br>Shift · Matikan snap saat menyeret<br>Ctrl G / Ctrl U · Group / Ungroup<br>F5 / Shift F5 · Test / Stop</p><p>Test menjalankan mekanik bawaan Xstudio. Gunakan Roblox Studio untuk menguji skrip kustom dan layanan Roblox.</p>',
    )
  $('#transform').onclick = () => {
    const selected = selection()
    if (!selected.length) return info('Pilih objek terlebih dahulu.')
    const vector = (key) =>
      'XYZ'
        .split('')
        .map(
          (axis) =>
            '<label>' +
            axis +
            '<input data-delta="' +
            key +
            '" type="number" step="any" value="' +
            (key === 'size' ? 1 : 0) +
            '"></label>',
        )
        .join('')
    modal(
      'Transform · ' + selected.length + ' objek',
      ['Move (stud)', 'Rotate (°)', 'Scale (×)']
        .map(
          (label, i) =>
            '<h3>' +
            label +
            '</h3><div class="row">' +
            vector(['pos', 'rot', 'size'][i]) +
            '</div>',
        )
        .join('') + '<button id="applyTransform" class="primary">Apply</button>',
    )
    $('#applyTransform').onclick = () => {
      const changes = selected.map((i) => {
        const o = get().items[i]
        return Object.fromEntries(
          ['pos', 'rot', 'size'].map((k) => [
            k,
            all('[data-delta="' + k + '"]').map((el, j) =>
              k === 'size' ? o[k][j] * el.valueAsNumber : o[k][j] + el.valueAsNumber,
            ),
          ]),
        )
      })
      if (edit(changes)) dialog.close()
    }
  }
  $('#terrainNode').onclick = $('#terrain').onclick = () => {
    modal(
      'Terrain · Part',
      '<p>Buat lanskap dari balok berumput dalam satu Model. Ekspor sebagai Part, tanpa voxel Terrain.</p><label>Lebar grid (3–15)<input type="number" id="landN" min="3" max="15" value="7"></label><label>Tinggi puncak (stud)<input type="number" id="landH" min="1" max="80" value="8"></label><button class="primary" id="generateLand">Generate</button>',
    )
    $('#generateLand').onclick = () => {
      const n = $('#landN').valueAsNumber,
        h = $('#landH').valueAsNumber
      if (!Number.isInteger(n) || n < 3 || n > 15 || !(h >= 1 && h <= 80))
        return info('Periksa ukuran grid dan tinggi.')
      const [x, y, z] = place(0),
        blocks = []
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n; j++) {
          const a = i - (n - 1) / 2,
            b = j - (n - 1) / 2
          const height = Math.max(1, Math.round(h * Math.exp((-14 * (a * a + b * b)) / (n * n))))
          blocks.push(
            object('block', [x + 4 * a, y + height / 2, z + 4 * b], {
              size: [4, height, 4],
              name: 'Grass',
              material: 'Grass',
              color: height > h * 0.65 ? '#88b563' : '#6a9850',
            }),
          )
        }
      const items = get().items
      const grouped = wrap(
        [...items, ...blocks],
        blocks.map((_, i) => items.length + i),
        'Model',
      )
      const parts = grouped.items.slice(items.length)
      parts.forEach((o) => (o.path[0].name = 'Landscape'))
      append(parts)
      if (!dialog.open) $('#focus').click()
    }
  }
}
