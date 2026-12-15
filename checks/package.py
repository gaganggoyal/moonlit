from pathlib import Path
import zipfile, re, json, struct, math, hashlib
base=Path(__file__).resolve().parents[1]
dist=base/'dist'
captures=base/'captures'
for link in re.findall('(?:href|src)="([^"]+)"',(captures/'review.html').read_text()):
    assert (captures/link).is_file(), link
for link in re.findall('(?:href|src)="([^"]+)"',(dist/'index.html').read_text()):
    if not link.startswith('data:'):
        assert (dist/link).is_file(),link
results=base.parent/'astra-upgrade-pack/reference/after'
for name,calls,tris,mem in [('High',300,1500000,512),('Medium',300,1000000,512),('Low',250,400000,256)]:
    for b in json.loads((results/(name+'.json')).read_text()):
        assert b['calls']<calls and b['tris']<tris and b['mem']<mem
    for zone in ('street', 'roof'):
        result=captures/f'audit-fixed-{zone}-{name}.json'
        if result.exists():
            b=json.loads(result.read_text())
            assert b['calls']<calls and b['triangles']<tris and b['textureMiB']<mem, b
            assert b['textures']>0 and b['peakTextures']>=b['textures']
    print(name,'camera budgets verified')
notices=[]
for name in ['react','react-dom','scheduler','three','@react-three/fiber','@dimforge/rapier3d-compat','three-mesh-bvh','postprocessing','react-reconciler','suspend-react','its-fine','zustand','react-use-measure','use-sync-external-store','@babel/runtime','react-is','loose-envify','base64-js']:
    folder=base/'node_modules'/name
    if not folder.is_dir():continue
    licenses=[f for f in folder.iterdir() if f.name.lower().startswith('license') and f.is_file()]
    if licenses:notices.append(name+'\n\n'+licenses[0].read_text(errors='replace'))
notices.append('Google Draco glTF decoder and Binomial Basis Universal transcoder · Apache 2.0\n\n'+(base/'node_modules/typescript/LICENSE.txt').read_text())
vision=base/'node_modules/@mediapipe/tasks-vision'
local=dist/'assets/gesture'
for source in (vision/'wasm').glob('vision_wasm*'):
    assert (local/source.name).read_bytes()==source.read_bytes()
assert (vision/'vision_bundle.mjs').read_bytes()==(local/'vision.js').read_bytes()
assert hashlib.sha256((local/'gesture_recognizer.task').read_bytes()).hexdigest()=='97952348cf6a6a4915c2ea1496b4b37ebabc50cbbf80571435643c455f2b0482'
assert all('https://' not in (local/file).read_text() for file in ['worker.js'])
notices.append('Google MediaPipe Tasks Vision 0.10.17 (Apache 2.0, text above)\nhttps://github.com/google-ai-edge/mediapipe\nGesture Recognizer float16 v1 (Google)\nhttps://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task')
notices.append((base/'src/CREDITS.md').read_text())
(base/'THIRD-PARTY.txt').write_text('\n\n'.join(notices))
bundle=base/'Monsoon-Night.zip'
files=[p for p in dist.rglob('*') if p.is_file()]
assert all(not {'_raw','reference','node_modules'}.intersection(p.relative_to(dist).parts) for p in files)
core=[p for p in files if len(p.relative_to(dist).parts)<=2]
maps=dist/'assets/textures/generated'
# The eleven sets use Basis Universal with full mip chains. No source WebP
# should be copied into either the local site or a portable release.
sets=json.loads((base/'checks/materials.json').read_text())
assert len({entry['id'] for entry in sets})==11
for entry in sets:
    name=entry['id']
    directory=maps.parent/name
    assert {f.name for f in directory.iterdir()}=={name+'_'+kind+'.ktx2' for kind in ('albedo','normal','orm')}
    assert sum(f.stat().st_size for f in directory.iterdir())==entry['bytes']
    for kind in ('albedo','normal','orm'):
        f=directory/(name+'_'+kind+'.ktx2')
        data=f.read_bytes()
        assert data==(base/'public'/f.relative_to(dist)).read_bytes()
        assert data[:12]==bytes.fromhex('ab4b5458203230bb0d0a1a0a')
        vk,_,w,h,_,_,faces,levels,scheme=struct.unpack_from('<9I',data,12)
        assert vk==0 and faces==1 and w==h==entry[kind] and w<=1024
        assert scheme==(1 if kind=='albedo' else 2)
        assert levels==1+int(math.log2(w))
assert not list(maps.parent.rglob('*.webp'))
assert not list((base/'public/assets/textures').rglob('*.webp'))
assert not (dist/'assets/env/night_city_2k.hdr').exists()
print('33 KTX2 maps verified. Total dist bytes',sum(p.stat().st_size for p in files))
startup=sum(p.stat().st_size for p in core)+sum(p.stat().st_size for p in maps.glob('*.png'))
for decoder in ['draco','basis']:
    startup+=sum(p.stat().st_size for p in (dist/'assets'/decoder).iterdir() if p.is_file())
for name in ['rusty_corrugated_albedo','rusty_corrugated_normal','painted_metal_albedo','concrete_wall_albedo']:
    startup+=(maps.parent/name.rsplit('_',1)[0]/(name+'.ktx2')).stat().st_size
for sky,limit in [('night_city_1k.hdr',25000000),('fallback/city_512.exr',25000000),('fallback/night_512.exr',15000000)]:
    characters=dist/'assets/models/characters'
    if sky=='fallback/night_512.exr': characters=characters/'low'
    total=startup+(dist/'assets/env'/sky).stat().st_size+sum(p.stat().st_size for p in characters.rglob('*.glb'))
    print('Rooftop startup ceiling including generated maps, zombie models and decoders',sky,total)
    assert total<limit
props={p.name for p in (dist/'assets/models/props').glob('*.glb')}
assert len(props)==44 and props=={p.name for p in (base.parent/'astra-upgrade-pack/assets/models/props').glob('*.glb')}
for folder,count in [('vehicles',6),('characters',5),('district',4)]:
    models=Path('assets/models')/folder
    paths=sorted((dist/models).glob('*.glb'))
    assert len(paths)==count, folder
    for path in paths:
        assert str(path.relative_to(dist)) in notices[-1]
        for item in [path] if folder=='district' else [path,path.parent/'low'/path.name]:
            data=item.read_bytes()
            assert data==(base/'public'/item.relative_to(dist)).read_bytes()
            assert data.startswith(b'glTF') and b'KHR_draco_mesh_compression' in data, item
print('All 15 street models and 11 Low variants verified.')
files.extend(p for p in (base/'relay').rglob('*') if p.is_file() and not p.name.startswith('.'))
assert (base/'relay/vendor/ws/LICENSE') in files
assert (base/'relay/server.mjs') in files
for link in re.findall('(?:href|src|poster)="([^"]+)"',(captures/'expansion.html').read_text()):
    assert (captures/link).is_file(),link
with zipfile.ZipFile(bundle,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=9) as z:
    for path in files+[base/'README.md',base/'PERFORMANCE.md',base/'THIRD-PARTY.txt']:
        z.write(path,'Monsoon Night/'+str(path.relative_to(base)))
with zipfile.ZipFile(bundle) as z:
    assert z.testzip()==None
    for path in files:
        assert z.read('Monsoon Night/'+str(path.relative_to(base)))==path.read_bytes()
print('Game files',sum(p.stat().st_size for p in files),'bytes. ZIP',bundle.stat().st_size,'bytes. Gallery links and archive verified.')
