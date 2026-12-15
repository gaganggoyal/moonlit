"""Add current hands-free measurements above the previous texture audit."""
from pathlib import Path
import json
base = Path(__file__).resolve().parents[1]
def size(directory):
    return sum(f.stat().st_size for f in directory.rglob('*') if f.is_file())
dist = base/'dist'
path = base/'PERFORMANCE.md'
heading = '## Earlier texture audit and mission map baseline'
old = path.read_text().split(heading)[-1].removeprefix('# Monsoon Night performance audit').strip()
old = old.replace('The production build totals **24,542,975 bytes**', 'The mission map build used **24,542,975 bytes**')
old = old.replace('## Chrome results','### Chrome results')
old = old.replace('## Surface audit','### Surface audit').replace('## Runtime checks','### Runtime checks').replace('## Reproduce','### Reproduce')
report = f"""# Monsoon Night performance audit

## Hands-Free Mode

The updated production build totals **{size(dist):,} bytes**. The optional gesture runtime, model, worker and two WebAssembly variants account for {size(dist/'assets/gesture'):,} bytes. The menu and standard game request none of these files. The gesture worker selects a single WebAssembly variant after camera opt-in.

Chrome ran on the Apple M1 MacBook Air in isolated windows at 1440 × 810 with device scale 1. Each run sampled 12 seconds of animation frames after loading and warm-up, with the mirrored preview visible. The real local GestureRecognizer processed 320 × 240 synthetic camera frames at a target of 15 inferences per second. The source used MediaPipe test photographs through a 20 FPS canvas stream. Hardware camera capture costs and physical phone performance remain unmeasured.

| Street rescue | Preset | Render size | FPS | p95 frame ms | Inferences/s |
|---|---|---|---:|---:|---:|
"""
for state,prefix in [('Driving','drive-'), ('Parked','')]:
    for preset in ['High','Low']:
        name=f'hf-bench-{prefix}{preset}'
        d=json.loads((base/'captures'/f'{name}.json').read_text())
        assert d['quality']==preset and d['seconds'] >= 12 and d['inferences']>0
        report+=f"| {state} | {preset} | {d['width']} × {d['height']} | {d['fps']:.2f} | {d['p95ms']:.1f} | {d['inferenceFps']:.2f} |\n"
report+="""
The driving samples used an open palm to accelerate along the delivery route. The parked run used a closed fist. These measurements describe this scene and machine. Frame times and gesture recognition quality vary with device and lighting.

The browser harness supplied synthetic speech events and simulated unavailable devices, denied access, disconnections, a hidden tab and a phone layout. It also checked a real page reload. These tests cover command handling and resource cleanup. They do not measure live speech accuracy, microphone hardware or a physical phone. The silent demonstration clips are screen captures of these test inputs.

The local checks use `node checks/hands-unit.mjs` and the installed Chrome Playwright harness. With the local server running, use `sh checks/local.sh packaged hf-bench-drive-High 'mode=street&skip&quality=High&study' 100 hands`. For Low, replace High in both places.

"""
path.write_text(report+heading+'\n\n'+old+'\n')
print(report)
