import { build } from 'esbuild'
import assert from 'node:assert/strict'
globalThis.window = globalThis
globalThis.location = { search: '' }
await build({
  entryPoints: ['src/motion.ts'],
  bundle: true,
  // The loading notice reads the active screen. Leave React and the
  // browser-only menu out of this Node movement test.
  plugins: [{
    name: 'motion-test',
    setup(builder) {
      builder.onResolve({ filter: /^\.\/profile$/ }, () => ({
        path: 'profile', namespace: 'test-session',
      }))
      builder.onLoad({ filter: /.*/, namespace: 'test-session' }, () => ({
        contents: "export const kits = [], tones = [], session = { screen: 'play' }",
      }))
    },
  }],
  loader: { '.md': 'text' },
  packages: 'external',
  format: 'esm',
  platform: 'node',
  outfile: 'checks/.test.mjs',
})
const { Motion } = await import('./.test.mjs')
for (const engine of [false, true]) {
  const m = new Motion()
  if (engine) await m.physics()
  m.keys.clear()
  m.keys.add('KeyW')
  for (let i = 0; i < 120; i++) m.tick(1 / 120)
  assert(Math.abs(m.pos.z - 0.88) < 0.1)
  m.keys.add('Space')
  for (let i = 0; i < 40; i++) m.tick(1 / 120)
  assert(m.pos.y > 0.94)
  for (let i = 0; i < 450; i++) m.tick(1 / 120)
  assert.equal(m.pos.z, -12.45)
  assert.equal(m.pos.y, 0)
  m.pos.set(-9, 0, 0)
  for (let i = 0; i < 110; i++) m.tick(1 / 120)
  if (engine) {
    const { vertices, colors } = m.debugRender()
    assert(vertices.length > 0 && vertices.length % 6 === 0)
    assert.equal(vertices.length / 3, colors.length / 4)
  } else assert.equal(m.debugRender, undefined)
  console.log(engine ? 'Rapier' : 'fallback', m.pos)
  assert(m.pos.z > -2.5 && m.pos.z < -2.3)
}
