"""Write the local audit after running performance-spikes for each zone and preset."""
from pathlib import Path
import json
base = Path(__file__).resolve().parents[1]
def read(name):
    return json.loads((base / name).read_text())

def size(path):
    return sum(f.stat().st_size for f in path.rglob('*') if f.is_file())

before = read('checks/materials-before.json')
sets = read('checks/materials.json')
dist = base / 'dist'
shipped = size(dist)
textures = size(dist / 'assets/textures')
landing = sum(f.stat().st_size for f in [dist/'index.html',dist/'storm.jpg',*dist.glob('assets/index-*.js')])
rows = []
for zone in ('street','roof'):
    for q in ('High','Medium','Low'):
        name = f'captures/audit-fixed-{zone}-{q}'
        data = read(name+'.json')
        frames = read(name+'-frames.json')
        assert data['preset']==q
        assert data['compressedTextures']>0
        assert data['width']==dict(High=1440, Medium=1216, Low=960)[q]
        assert frames['assets'][-1][1]=='ready'
        rows.append(f"| {zone.title()} | {q} | {data['width']} × {data['height']} | {data['fps']:.2f} | {data['p95ms']:.1f} | {data['calls']} | {data['triangles']:,} | {data['textures']} | {data['peakTextures']} | {data['compressedTextures']} | {data['textureMiB']:.1f} |")
audit = f"""# Monsoon Night performance audit

The production build totals **{shipped:,} bytes** across {sum(f.is_file() for f in dist.rglob('*'))} files. The build before the texture audit used {before['dist']:,} bytes. The reduction is {100*(1-shipped/before['dist']):.1f}%. Material textures and generated effects together went from {before['textures']:,} to {textures:,} bytes.

## Chrome results

The test used installed Google Chrome in fresh, isolated Playwright windows on an Apple M1 MacBook Air. Each run used a 1440 × 810 viewport, device scale 1, a fixed internal resolution, two seconds of warm-up and a twelve-second sample. The player stayed at spawn while traffic or enemies moved. A separate frame trace continued 3.4 seconds beyond the sample to check the first supply drop. The live minimap and mission objective were visible. The diagnostics overlay was off. Results describe this device and these scenes. Slower GPUs, other camera angles, multiplayer sessions and later waves can behave differently.

| Scene | Preset | Resolution | FPS | p95 ms | Peak draws | Peak triangles | Textures at end | Peak textures | Compressed at end | Peak MiB |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
""" + '\n'.join(rows) + """

Texture counts come from Three.js renderer.info.memory.textures. The minimap is a separate 2D canvas and is outside this WebGL count. The compressed column counts WebGL textures with a recognized compressed storage format. MiB estimates tracked texture storage including mip levels and render textures. It excludes geometry, driver overhead and other browser allocations. Physical GPU memory usage is unavailable through this counter. Render statistics include shadow, reflection and postprocessing passes.

"""
for q in ('High','Low'):
    old=read(f'captures/perf-before-street-{q}.json')
    new=read(f'captures/audit-fixed-street-{q}.json')
    audit += f"On {q}, the earlier street run at the same resolution averaged {old['fps']:.2f} FPS with {old['calls']} peak calls and {old['triangles']:,} peak triangles. The texture storage estimate went from {old['textureMiB']:.1f} to {new['textureMiB']:.1f} MiB.\n\n"
audit += f"""The original counter estimated uncompressed storage. The new one tracks WebGL bindings per texture unit and applies the correct block size to compressed formats. Changes to the sky, texture formats and model detail all contribute to the difference.

## Surface audit

All 11 original surface files combined normal X, normal Y and roughness. The old wet asphalt directory held 2,048 × 2,048 albedo, normal, ambient occlusion and roughness files plus a 1,024 × 1,024 surface file with overlapping channels. Their combined size was {sum(before['sets']['wet_asphalt'].values()):,} bytes. File sizes describe the disk footprint. The original renderer used a subset of those files.

Each folder now contains three KTX2 files with mipmaps. Albedo is sRGB ETC1S. Normal and ORM use linear UASTC with Zstandard. Each ORM stores ambient occlusion in red, roughness in green and metalness in blue. The sources lacked metalness images, so the encoder used the original metal finish values for three sheet materials and zero for the remaining surfaces. The loader selects a GPU format using local Basis Universal files. Devices without a supported compressed format may use RGBA. The scene requests only the maps its shaders sample.

| Material | Original bytes | KTX2 bytes | Albedo px | Normal and ORM px | Metalness |
|---|---:|---:|---:|---:|---:|
"""
for tex in sets:
    name=tex['id']
    prior=sum(before['sets'][name].values())
    audit+=f"| {name} | {prior:,} | {tex['bytes']:,} | {tex['albedo']} | {tex['orm']} | {tex['blue']/255:.2f} |\n"
error=max(max(row['meanAbsoluteErrorRGB']) for row in read('captures/audit-orm.json'))
audit+=f"""
The offline check decoded all 11 ORM files with the bundled transcoder and compared every channel with the resized source or assigned factor. The largest channel mean absolute error was {error:.3f} on a 0–255 scale. The previous standalone WebPs were removed from both public and dist.

## Runtime checks

- The landing page uses {landing:,} bytes across the HTML, launcher and poster. Selecting a mission loads the scene and Rapier. Direct gameplay links skip the menu.
- High requests night_city_1k.hdr. Medium uses city_512.exr and Low uses night_512.exr. The old 2K HDR is outside the build.
- The seven requested prop types use instanced batches. Stationary batches reuse their transforms. Traffic uses separate near and distant batches. The camera test confirmed that people keep their skeleton while the geometry switches in both directions. Low requests only small models.
- F8 toggles the performance overlay. Rooftop play includes Rapier collider outlines. Other destinations use independent movement systems.
- Chrome checks covered unavailable model data, a corrupt HDR, a corrupt ORM map, a stalled prop, safe mode and loopback-only loading. The renderer prepares the parachute material before its first appearance to reduce shader compilation stalls.

## Reproduce

From the project directory, run `npm run build` and `node relay/server.mjs`. Open http://127.0.0.1:4173/ in Chrome. For a fixed-resolution test add `?mode=street&skip&quality=Low&bench&study` to the address. Use roof or street and Low, Medium or High. Keep the tab in front and read the browser console after the sample. Omit study to allow the normal adaptive resolution.

The source project includes `checks/materials.mjs` for rebuilding from the original local pack and `checks/verify-materials.mjs` for decoded channel checks. Both need ImageMagick. The browser tests use Playwright Core and installed Chrome. Raw measurements and frame traces are in the source project's captures directory.
"""
(base/'PERFORMANCE.md').write_text(audit)
print('\n'.join(rows))
