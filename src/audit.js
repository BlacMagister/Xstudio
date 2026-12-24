import { validate } from './project.js'
import { pieces } from './world.js'

// Structural checks only. Script semantics and game feel require a Roblox playtest.
export function audit(project) {
  validate(project)
  const warnings = [],
    seen = new Map()
  const { items } = project
  let parts = 0,
    scripts = 0
  if (!items.some((o) => o.type === 'spawn')) warnings.push('Tidak ada SpawnLocation.')
  for (const [i, o] of items.entries()) {
    parts += pieces(o).length
    const key = JSON.stringify([o.type, o.pos, o.size, o.rot])
    if (seen.has(key)) warnings.push('Objek ' + i + ' dan ' + seen.get(key) + ' bertumpuk persis.')
    seen.set(key, i)
    if (o.script.trim()) {
      scripts++
      if (
        /\b(?:require|loadstring|getfenv|setfenv|HttpService|DataStoreService|InsertService|MarketplaceService)\b/.test(
          o.script,
        )
      )
        warnings.push('Tinjau akses layanan atau kode eksternal pada objek ' + i + '.')
    }
    if (o.type === 'spawn') {
      const [x, y, z] = o.pos
      const top = y + o.size[1] / 2
      const blocked = items.findIndex(
        (b) =>
          b.type === 'block' &&
          b.rot.every((v) => v === 0) &&
          Math.abs(b.pos[0] - x) < b.size[0] / 2 + 1 &&
          Math.abs(b.pos[2] - z) < b.size[2] / 2 + 1 &&
          b.pos[1] - b.size[1] / 2 < top + 5 &&
          b.pos[1] + b.size[1] / 2 > top + 0.1,
      )
      if (blocked >= 0) warnings.push('Balok ' + blocked + ' mungkin menghalangi spawn ' + i + '.')
    }
  }
  if (!scripts) warnings.push('Belum ada skrip gameplay.')
  if (parts > 1200) warnings.push('Uji performa pada HP dengan detail rendah.')
  return {
    parts,
    scripts,
    warnings,
    manualChecks: [
      'Tujuan terbaca dari spawn',
      'Kontrol sentuh, jalur dan lompatan',
      'Umpan balik, menang, gagal, ulang',
      'Keamanan skrip dan uji multipemain di Roblox',
    ],
  }
}
