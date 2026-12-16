// Put a .br and a .gz copy next to each file that gets clearly smaller.
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { brotliCompress, constants, gzip } from 'node:zlib'
const br = promisify(brotliCompress), gz = promisify(gzip)
const root = process.argv[2]
let before = 0, after = 0
for (const file of await readdir(root, { recursive: true, withFileTypes: true })) {
  if (!file.isFile() || !/\.(html|txt|js|css|wasm|hdr|glb|task)$/.test(file.name)) continue
  const path = join(file.parentPath, file.name), data = await readFile(path)
  const small = await br(data, { params: {
    [constants.BROTLI_PARAM_QUALITY]: 11,
    [constants.BROTLI_PARAM_SIZE_HINT]: data.length,
  } })
  before += data.length
  after += Math.min(small.length, data.length)
  if (small.length > data.length * 0.95) continue
  await writeFile(path + '.br', small)
  await writeFile(path + '.gz', await gz(data, { level: 9 }))
}
console.log(`Compressed ${(before / 1e6).toFixed(1)} MB to ${(after / 1e6).toFixed(1)} MB`)
