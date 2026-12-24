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
const { makeGui } = await import('../src/gui-data.js')
await writeFile(
  'dist/examples/Hierarchy.rbxlx',
  rbxlx({
    ...empty(),
    items: [
      object('block', [0, 0.5, 0], {
        path: [
          { id: 1, kind: 'Folder', name: 'Map' },
          { id: 2, kind: 'Model', name: 'Set & A' },
        ],
      }),
    ],
    gui: ['Frame', 'TextLabel', 'TextButton'].map(makeGui),
  }),
)
