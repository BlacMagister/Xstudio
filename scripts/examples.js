import { mkdir, writeFile } from 'node:fs/promises'
import { island, obby } from '../src/world.js'
import { signal } from '../src/signal.js'
import { rbxlx } from '../src/project.js'
await mkdir('dist/examples', { recursive: true })
for (const p of [island(), obby(), signal()])
  await writeFile('dist/examples/' + p.name.replaceAll(' ', '-') + '.rbxlx', rbxlx(p))
