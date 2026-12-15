# Monsoon Night performance audit

## Hands-Free Mode

The updated production build totals **52,377,379 bytes**. The optional gesture runtime, model, worker and two WebAssembly variants account for 27,815,471 bytes. The menu and standard game request none of these files. The gesture worker selects a single WebAssembly variant after camera opt-in.

Chrome ran on the Apple M1 MacBook Air in isolated windows at 1440 × 810 with device scale 1. Each run sampled 12 seconds of animation frames after loading and warm-up, with the mirrored preview visible. The real local GestureRecognizer processed 320 × 240 synthetic camera frames at a target of 15 inferences per second. The source used MediaPipe test photographs through a 20 FPS canvas stream. Hardware camera capture costs and physical phone performance remain unmeasured.

| Street rescue | Preset | Render size | FPS | p95 frame ms | Inferences/s |
|---|---|---|---:|---:|---:|
| Driving | High | 1440 × 810 | 59.96 | 17.4 | 14.91 |
| Driving | Low | 960 × 540 | 59.96 | 17.6 | 14.91 |
| Parked | High | 1440 × 810 | 59.95 | 17.6 | 14.91 |
| Parked | Low | 960 × 540 | 59.97 | 17.6 | 14.66 |

The driving samples used an open palm to accelerate along the delivery route. The parked run used a closed fist. These measurements describe this scene and machine. Frame times and gesture recognition quality vary with device and lighting.

The browser harness supplied synthetic speech events and simulated unavailable devices, denied access, disconnections, a hidden tab and a phone layout. It also checked a real page reload. These tests cover command handling and resource cleanup. They do not measure live speech accuracy, microphone hardware or a physical phone. The silent demonstration clips are screen captures of these test inputs.

The local checks use `node checks/hands-unit.mjs` and the installed Chrome Playwright harness. With the local server running, use `sh checks/local.sh packaged hf-bench-drive-High 'mode=street&skip&quality=High&study' 100 hands`. For Low, replace High in both places.

## Earlier texture audit and mission map baseline

The mission map build used **24,542,975 bytes** across 133 files. The build before the texture audit used 35,972,091 bytes. The reduction is 31.8%. Material textures and generated effects together went from 14,622,908 to 10,448,862 bytes.

### Chrome results

The test used installed Google Chrome in fresh, isolated Playwright windows on an Apple M1 MacBook Air. Each run used a 1440 × 810 viewport, device scale 1, a fixed internal resolution, two seconds of warm-up and a twelve-second sample. The player stayed at spawn while traffic or enemies moved. A separate frame trace continued 3.4 seconds beyond the sample to check the first supply drop. The live minimap and mission objective were visible. The diagnostics overlay was off. Results describe this device and these scenes. Slower GPUs, other camera angles, multiplayer sessions and later waves can behave differently.

| Scene | Preset | Resolution | FPS | p95 ms | Peak draws | Peak triangles | Textures at end | Peak textures | Compressed at end | Peak MiB |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Street | High | 1440 × 810 | 60.00 | 17.7 | 252 | 777,480 | 239 | 239 | 29 | 210.2 |
| Street | Medium | 1216 × 684 | 60.00 | 17.6 | 156 | 353,693 | 222 | 222 | 29 | 179.6 |
| Street | Low | 960 × 540 | 60.00 | 17.7 | 136 | 217,456 | 165 | 165 | 29 | 124.4 |
| Roof | High | 1440 × 810 | 59.83 | 17.4 | 218 | 251,299 | 52 | 52 | 4 | 94.0 |
| Roof | Medium | 1216 × 684 | 59.84 | 18.7 | 153 | 169,525 | 49 | 49 | 4 | 72.4 |
| Roof | Low | 960 × 540 | 59.90 | 18.7 | 149 | 105,472 | 42 | 42 | 4 | 50.1 |

Texture counts come from Three.js renderer.info.memory.textures. The minimap is a separate 2D canvas and is outside this WebGL count. The compressed column counts WebGL textures with a recognized compressed storage format. MiB estimates tracked texture storage including mip levels and render textures. It excludes geometry, driver overhead and other browser allocations. Physical GPU memory usage is unavailable through this counter. Render statistics include shadow, reflection and postprocessing passes.

On High, the earlier street run at the same resolution averaged 59.99 FPS with 252 peak calls and 931,085 peak triangles. The texture storage estimate went from 293.2 to 210.2 MiB.

On Low, the earlier street run at the same resolution averaged 60.00 FPS with 136 peak calls and 217,456 peak triangles. The texture storage estimate went from 196.9 to 124.4 MiB.

The original counter estimated uncompressed storage. The new one tracks WebGL bindings per texture unit and applies the correct block size to compressed formats. Changes to the sky, texture formats and model detail all contribute to the difference.

### Surface audit

All 11 original surface files combined normal X, normal Y and roughness. The old wet asphalt directory held 2,048 × 2,048 albedo, normal, ambient occlusion and roughness files plus a 1,024 × 1,024 surface file with overlapping channels. Their combined size was 6,874,156 bytes. File sizes describe the disk footprint. The original renderer used a subset of those files.

Each folder now contains three KTX2 files with mipmaps. Albedo is sRGB ETC1S. Normal and ORM use linear UASTC with Zstandard. Each ORM stores ambient occlusion in red, roughness in green and metalness in blue. The sources lacked metalness images, so the encoder used the original metal finish values for three sheet materials and zero for the remaining surfaces. The loader selects a GPU format using local Basis Universal files. Devices without a supported compressed format may use RGBA. The scene requests only the maps its shaders sample.

| Material | Original bytes | KTX2 bytes | Albedo px | Normal and ORM px | Metalness |
|---|---:|---:|---:|---:|---:|
| wet_asphalt | 6,874,156 | 2,838,477 | 1024 | 1024 | 0.00 |
| cracked_road | 1,259,552 | 777,823 | 1024 | 512 | 0.00 |
| wet_ground | 1,360,592 | 863,503 | 1024 | 512 | 0.00 |
| brick | 1,119,924 | 866,446 | 1024 | 512 | 0.00 |
| concrete_wall | 367,990 | 527,573 | 1024 | 512 | 0.00 |
| painted_metal | 390,972 | 529,308 | 1024 | 512 | 0.52 |
| plaster_wall | 707,524 | 721,326 | 1024 | 512 | 0.00 |
| rusty_corrugated | 217,384 | 520,052 | 1024 | 512 | 0.38 |
| rusty_shutter | 380,902 | 551,922 | 1024 | 512 | 0.39 |
| sidewalk | 830,370 | 769,362 | 1024 | 512 | 0.00 |
| tiles | 161,570 | 531,098 | 1024 | 512 | 0.00 |

The offline check decoded all 11 ORM files with the bundled transcoder and compared every channel with the resized source or assigned factor. The largest channel mean absolute error was 3.746 on a 0–255 scale. The previous standalone WebPs were removed from both public and dist.

### Runtime checks

- The landing page uses 170,179 bytes across the HTML, launcher and poster. Selecting a mission loads the scene and Rapier. Direct gameplay links skip the menu.
- High requests night_city_1k.hdr. Medium uses city_512.exr and Low uses night_512.exr. The old 2K HDR is outside the build.
- The seven requested prop types use instanced batches. Stationary batches reuse their transforms. Traffic uses separate near and distant batches. The camera test confirmed that people keep their skeleton while the geometry switches in both directions. Low requests only small models.
- F8 toggles the performance overlay. Rooftop play includes Rapier collider outlines. Other destinations use independent movement systems.
- Chrome checks covered unavailable model data, a corrupt HDR, a corrupt ORM map, a stalled prop, safe mode and loopback-only loading. The renderer prepares the parachute material before its first appearance to reduce shader compilation stalls.

### Reproduce

From the project directory, run `npm run build` and `node relay/server.mjs`. Open http://127.0.0.1:4173/ in Chrome. For a fixed-resolution test add `?mode=street&skip&quality=Low&bench&study` to the address. Use roof or street and Low, Medium or High. Keep the tab in front and read the browser console after the sample. Omit study to allow the normal adaptive resolution.

The source project includes `checks/materials.mjs` for rebuilding from the original local pack and `checks/verify-materials.mjs` for decoded channel checks. Both need ImageMagick. The browser tests use Playwright Core and installed Chrome. Raw measurements and frame traces are in the source project's captures directory.
