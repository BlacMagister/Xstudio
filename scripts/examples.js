import { mkdir, writeFile } from 'node:fs/promises'
import { island, obby, empty, object, shapes } from '../src/world.js'
import { lava } from '../src/mechanics.js'
import { signal } from '../src/signal.js'
import { rbxlx } from '../src/project.js'
await mkdir('dist/examples', { recursive: true })
for (const p of [island(), obby(), signal(), lava()])
  await writeFile('dist/examples/' + p.name.replaceAll(' ', '-') + '.rbxlx', rbxlx(p))
await writeFile('dist/examples/Empty.rbxlx', rbxlx(empty()))
await writeFile(
  'dist/examples/Shapes.rbxlx',
  rbxlx({
    ...empty(),
    items: shapes.map((type, index) => object(type, [index * 6, 0, 0], { locked: true })),
  }),
)
