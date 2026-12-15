// Offline rebuild. The four source WebPs live in the original pack, outside public/.
import { encodeToKTX2 } from 'ktx2-encoder'
import { read } from 'ktx-parse'
import { execFileSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, unlinkSync, writeFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'

const source = '../astra-upgrade-pack/assets/textures'
const sets = [
  'wet_asphalt',
  'cracked_road',
  'wet_ground',
  'brick',
  'concrete_wall',
  'painted_metal',
  'plaster_wall',
  'rusty_corrugated',
  'rusty_shutter',
  'sidewalk',
  'tiles',
]
// No source supplies a metallic channel. Use the original finish strengths
// for metal sheets and a zero metallic factor for dielectric surfaces.
const metallic = { painted_metal: .52, rusty_corrugated: .38, rusty_shutter: .39 }
const folder = 'public/assets/textures'
const basis = 'public/assets/basis'
const report = []
mkdirSync(basis, { recursive: true })
for (const name of ['basis_transcoder.js', 'basis_transcoder.wasm']) {
  copyFileSync('node_modules/three/examples/jsm/libs/basis/' + name, basis + '/' + name)
}
for (const id of sets) {
  const dst = folder + '/' + id
  mkdirSync(dst, { recursive: true })
  const from = (kind) => source + '/' + id + '/' + id + '_' + kind + '.webp'
  // KTX2 cannot be flipped at upload, so preserve the former flipY at encoding.
  const pixels = (kind, w, mono = false) =>
    execFileSync('magick', [
      from(kind),
      '-resize',
      w + 'x' + w + '!',
      '-flip',
      '-depth',
      '8',
      ...(mono ? ['-channel', 'R', '-separate', 'gray:-'] : ['rgba:-']),
    ], { maxBuffer: 16 * 1024 * 1024 })
  const size = id === 'wet_asphalt' ? 1024 : 512
  const blue = Math.round(255 * (metallic[id] ?? 0))
  const ao = pixels('ao', size, true), rough = pixels('roughness', size, true)
  const orm = Buffer.alloc(size * size * 4)
  assert.equal(ao.length, size * size)
  assert.equal(rough.length, ao.length)
  for (let i = 0; i < ao.length; i++) {
    orm[4 * i] = ao[i]
    orm[i * 4 + 1] = rough[i]
    orm[i * 4 + 2] = blue
    orm[i * 4 + 3] = 255
  }
  const entry = { id, blue, bytes: 0 }
  for (const kind of ['albedo', 'normal', 'orm']) {
    const color = kind === 'albedo', width = color ? 1024 : size
    const data = kind === 'orm' ? orm : pixels(kind, width)
    assert.equal(data.length, width * width * 4)
    const result = await encodeToKTX2(data, {
      imageDecoder: async () => ({ width, height: width, data }),
      isUASTC: !color,
      needSupercompression: !color,
      qualityLevel: 178,
      compressionLevel: 1,
      uastcLDRQualityLevel: 1,
      generateMipmap: true,
      isNormalMap: kind === 'normal',
      isSetKTX2SRGBTransferFunc: color,
      isPerceptual: color,
    })
    const k = read(result)
    assert.equal(k.pixelWidth, width)
    assert.equal(k.levels.length, Math.log2(width) + 1)
    assert.equal(k.dataFormatDescriptor[0].transferFunction, color ? 2 : 1)
    assert.equal(k.vkFormat, 0)
    writeFileSync(dst + '/' + id + '_' + kind + '.ktx2', result)
    entry[kind] = width
    entry.bytes += result.length
  }
  console.log(entry.id, entry.bytes)
  report.push(entry)
}
writeFileSync('checks/materials.json', JSON.stringify(report, null, 2) + '\n')
// Retire only the old derivatives after the complete replacement passes inspection.
for (const id of sets) {
  for (const kind of ['albedo', 'ao', 'normal', 'roughness', 'surface']) {
    const file = folder + '/' + id + '/' + id + '_' + kind + '.webp'
    if (existsSync(file)) unlinkSync(file)
  }
}
