import { $, dialog, modal, icon, icons } from './ui.js'
import { validate } from './project.js'

// IndexedDB is separate from the autosave slot. Metadata stays small even for
// a large project. Transaction completion, not the add request, signals success.
let connection
function db() {
  if (!connection)
    connection = new Promise((resolve, reject) => {
      const req = indexedDB.open('xstudio-versions', 1)
      req.onupgradeneeded = () => {
        const meta = req.result.createObjectStore('meta', { keyPath: 'id', autoIncrement: true })
        meta.createIndex('kind', 'kind')
        req.result.createObjectStore('project')
      }
      req.onsuccess = () => {
        const database = req.result
        database.onversionchange = () => {
          database.close()
          connection = null
        }
        resolve(database)
      }
      req.onerror = () => reject(req.error)
    }).catch((e) => {
      connection = null
      throw e
    })
  return connection
}
async function transaction(mode, run) {
  const database = await db()
  return new Promise((resolve, reject) => {
    const tx = database.transaction(['meta', 'project'], mode)
    tx.onabort = () => reject(tx.error)
    const request = run(tx.objectStore('meta'), tx.objectStore('project'))
    tx.oncomplete = () => resolve(request?.result)
  })
}
function remove(meta, data, id) {
  meta.delete(id)
  data.delete(id)
}
function save(project, title, kind) {
  const row = {
    title,
    kind,
    at: Date.now(),
    name: project.name,
    count: project.items.length,
    scripts: project.items.filter((o) => o.script).length,
    widgets: project.gui?.length || 0,
  }
  return transaction('readwrite', (meta, data) => {
    const add = meta.add(row)
    add.onsuccess = () => {
      data.add(project, add.result)
      if (kind === 'auto') {
        const keys = meta.index('kind').getAllKeys('auto')
        keys.onsuccess = () => keys.result.slice(0, -12).forEach((id) => remove(meta, data, id))
      }
    }
    return add
  })
}
export function backup(project) {
  if (
    !project.items.length &&
    !project.gui?.length &&
    project.name === 'Dunia Baru' &&
    !project.night
  )
    return Promise.resolve()
  return save(project, project.name, 'auto')
}
export function versions(project, restore) {
  modal(
    'Riwayat proyek',
    `
    <div id="versions">
      <form id="versionForm"><input id="versionLabel" maxlength="64" placeholder="Nama versi" aria-label="Nama versi"><button class="primary">${icon('bookmark')}Simpan versi</button></form>
      <div id="versionTools"><div class="find">${icon('search')}<input id="versionFilter" placeholder="Cari versi…" type="search"></div><span id="versionCount"></span></div>
      <div id="versionRows"></div>
      <p>Sampai 12 cadangan otomatis di perangkat ini. Versi yang disimpan manual tetap ada sampai dihapus. Unduh file .xstudio untuk cadangan di luar aplikasi.</p>
    </div>`,
  )
  const root = $('#versions'),
    list = $('#versionRows'),
    filter = $('#versionFilter'),
    title = $('#versionLabel')
  title.placeholder = project.name
  let rows = []
  const error = () => {
    if (root.isConnected)
      $('.error').textContent =
        'Penyimpanan lokal tidak tersedia atau penuh. Unduh salinan .xstudio.'
  }
  function show() {
    if (!root.isConnected) return
    const matches = rows.filter((row) =>
      (row.name + ' ' + row.title).toLowerCase().includes(filter.value.toLowerCase()),
    )
    $('#versionCount').textContent = matches.length + ' versi'
    list.replaceChildren()
    if (!matches.length)
      list.innerHTML = '<div class="emptyVersions">Belum ada versi yang cocok.</div>'
    for (const row of matches) {
      const el = document.createElement('div')
      el.className = 'versionRow'
      el.innerHTML =
        icon(row.kind === 'auto' ? 'history' : 'bookmark') +
        '<div><strong></strong><small></small><small></small></div><button class="restoreVersion">Buka</button><button class="trashVersion" title="Hapus versi">' +
        icon('trash-2') +
        '</button>'
      const [name, info, date] = el.querySelectorAll('strong,small')
      name.textContent = row.title
      info.textContent =
        (row.title !== row.name ? row.name + ' · ' : '') +
        row.count +
        ' objek · ' +
        row.scripts +
        ' skrip · ' +
        row.widgets +
        ' UI'
      date.textContent =
        (row.kind === 'auto' ? 'Otomatis' : 'Manual') +
        ' · ' +
        new Date(row.at).toLocaleString('id-ID')
      el.querySelector('.restoreVersion').onclick = async () => {
        try {
          const selected = await transaction('readonly', (_, data) => data.get(row.id))
          if (dialog.open && root.isConnected) restore(validate(selected))
        } catch {
          if (root.isConnected) $('.error').textContent = 'Versi tidak ditemukan atau tidak valid.'
        }
      }
      el.querySelector('.trashVersion').onclick = () => {
        const controls = document.createElement('div')
        controls.className = 'versionConfirm'
        controls.innerHTML = '<button>Batal</button><button class="danger">Hapus versi ini</button>'
        controls.firstChild.onclick = show
        controls.lastChild.onclick = async () => {
          try {
            await transaction('readwrite', (meta, data) => remove(meta, data, row.id))
            await refresh()
          } catch {
            error()
          }
        }
        el.querySelector('.restoreVersion').remove()
        el.lastChild.replaceWith(controls)
      }
      list.append(el)
    }
    icons()
  }
  async function refresh() {
    rows = (await transaction('readonly', (meta) => meta.getAll())).reverse()
    show()
  }
  filter.oninput = show
  $('#versionForm').onsubmit = async (e) => {
    e.preventDefault()
    const btn = e.currentTarget.querySelector('button')
    btn.disabled = true
    try {
      await save(project, title.value.trim() || project.name, 'manual')
      title.value = filter.value = ''
      await refresh()
    } catch {
      error()
    } finally {
      btn.disabled = false
    }
  }
  refresh().catch(error)
}
