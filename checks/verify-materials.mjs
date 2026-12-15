import { readFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { runInNewContext } from 'node:vm'
import { strict as assert } from 'node:assert'
// Use exactly the vendored browser transcoder to inspect the encoded texels.
const base = 'dist/assets/'
const context = {
  console,
  TextDecoder,
  Uint8Array,
  ArrayBuffer,
  WebAssembly,
  performance,
  setTimeout,
  clearTimeout,
}
const init = runInNewContext(
  readFileSync(base + 'basis/basis_transcoder.js', 'utf8') + '\nBASIS',
  context,
)
const basis = await init({ wasmBinary: readFileSync(base + 'basis/basis_transcoder.wasm') })
basis.initializeBasis()
const results = []
for (const { id, blue, orm: w } of JSON.parse(readFileSync('checks/materials.json'))) {
  const file = new basis.KTX2File(
    new Uint8Array(readFileSync(base + 'textures/' + id + '/' + id + '_orm.ktx2')),
  )
  try {
    assert(file.isValid() && file.isUASTC() && file.startTranscoding())
    const rgba = new Uint8Array(w * w * 4)
    assert(file.transcodeImage(rgba, 0, 0, 0, 13, 0, -1, -1))
    const source = (kind) =>
      execFileSync('magick', [
        '../astra-upgrade-pack/assets/textures/' + id + '/' + id + '_' + kind + '.webp',
        '-resize',
        w + 'x' + w + '!',
        '-flip',
        '-depth',
        '8',
        '-channel',
        'R',
        '-separate',
        'gray:-',
      ], { maxBuffer: 8 * 1024 * 1024 })
    const expected = [source('ao'), source('roughness'), Buffer.alloc(w * w, blue)]
    const errors = expected.map((data, c) => {
      let sum = 0
      for (let i = 0; i < w * w; i++) sum += Math.abs(data[i] - rgba[4 * i + c])
      return +(sum / (w * w)).toFixed(3)
    })
    console.log(id, errors)
    assert(errors.every((x) => x < 10))
    results.push({ id, meanAbsoluteErrorRGB: errors })
  } finally {
    file.close()
    file.delete()
  }
}
writeFileSync('captures/audit-orm.json', JSON.stringify(results, null, 2))
