# Monsoon Night

An original WebGL 2 game set in fictional Meghpur.

## Play locally

From the project folder or extracted Monsoon Night folder, run the packaged game with Node.js 20 or later.

```sh
node relay/server.mjs
```

Open [Monsoon Night](http://127.0.0.1:4173/) in Chrome. The server listens only on this computer. Stop it with Control-C. If a copy is already running, open the link directly. Keep the same browser, host and port to keep the player profile, settings, unlocks and high score. These are stored locally. An isolated test window has separate scores and preferences.

Choose **Street rescue** to make a delivery or **Rooftop defense** to survive ten waves. The game loads the 3D scene when you choose a mission. Only Rooftop 7 loads Rapier. On your first visit, choose a kit in **Your player** and press the start button. To change your player or settings later, use Escape or tap Pause. Cancel or Escape discards changes to your look. Pause, Map and hidden tabs silence the game.

### Your first mission

1. [Start Street rescue](http://127.0.0.1:4173/?mode=street&skip). The mission and minimap appear at the upper left. The turquoise arrow is you. The gold diamond marks the next stop.
2. Press **F** once to enter the rescue car. On a phone, tap **Enter / Exit**.
3. Hold **W** or push the left stick up. Drive straight through the gold ring at the pharmacy to load the medicine. You have five minutes from boarding. Follow the gold markers to North Clinic, West Depot, South Basin and the pump house. Brake early and turn at the intersections.
4. At Market quay, press F to exit the car. Walk up to the boat and press F again. Head east along the cross street. Only the boat can cross the deep flood to East Docks. Continue to the hospital, flood gate and Basin shelter. The delivery count stays in this browser. Choosing a destination starts its route over.

Press **Tab** or tap **Map** during play to pause and see the full route and checklist. Resume with Tab, Escape or **Resume**. You can also select **Map & missions** while paused. On the rooftop, red dots show zombies and the gold marker points to a landed supply crate. Flight modes mark the current rescue target or next ring.

On touch screens, hold Fire and slide to aim. Pause includes Restart and saves your volume and music settings. Resume tries to recapture the mouse. If needed, click once to capture before firing.

Finishing a mission shows your time, your best successful time on this device, Retry, the next mission and Map. The rooftop also offers endless play at dawn. Perks arrive every third wave, with healing per kill, damage reduction and longer combos available in endless mode. In flight, a missed ring costs five seconds. Score at least one ring to record a best time. After the helicopter rescue choose Continue to cargo for a second pickup. In Ash Run, stay below 900 °C. Eight seconds of exposure cuts the engine. Cooler flight removes two seconds of exposure per second.

Press **/** or choose **Controls** to pause and see what each key does here. Try holding a key to highlight it. Press **Esc** to return, or select **Pause menu** to change destinations. The Touch tab shows the phone controls.

For more driving practice, [open the street guide](http://127.0.0.1:4173/?mode=street&skip&controls). Tap A or D while moving to steer. Release W and hold Space to brake. Press F to get out.

| Action | Desktop |
|---|---|
| Move and aim | WASD and mouse |
| Start sound and capture pointer | Click the roof |
| Fire | Left click or hold |
| Jump and dash | Space and either Shift key |
| Torch on the roof, stairs and streets | L |
| Reload and cycle equipment | R and Q or wheel. 1, 2 and 3 select directly. |
| Mark an air strike | F |
| Mission map | Tab |
| Pause, mute, save PNG | Escape, M, P |

On touchscreens, drag the left stick and aim with a swipe on the view. The right side has fire and action buttons. Green-lit supply crates restore health and reload your equipment. The orange warning points toward a threat outside the view. Survive waves 3, 6 and 9 to pick perks. The first two also unlock Orchid dusk and Sunrise XI. Defeat the rooftop boss and clear wave 10 to see dawn. You can continue in endless mode at dawn. If you clear the roof early, the next climber arrives within two seconds while enemies are still due. From wave four, watch for pairs coming from opposite sides.

### Music and sound

Every place has its own music, and it follows what happens. The roof starts quietly, and the drums come in as zombies climb up. A crowd, low health or the Drowned King brings in everything. On the street the tabla joins when you drive, and the last 75 seconds of the rescue push harder. Planes, the helicopter and dawn share a brighter theme. Ash Run has its own.

On the street you hear your own engine, the cars, autos, buses and trucks that pass you, their horns, the people around you and your footsteps in the water. Honk with **H** and somebody usually honks back. The roof hears the streets below from far away.

Use the **Music** slider in Pause to change the music alone. **Volume** and **M** change everything. The first part starts a few seconds after you arrive and the rest joins in over the next ten seconds or so, longer on a busy computer. The game composes the music itself in `src/score.ts` and builds the engines in `src/engines.ts`. `src/bustle.ts` mixes the traffic and the people. Three CC0 recordings in `public/assets/sound`, about 1 MB together, add distant traffic and voices. Pause → Credits names their authors.

### Rooftop zombies

Wave 1 starts with pale-eyed walkers that limp and reach for you. From wave 2, look for red-eyed runners that leap onto the roof and weave through the rain. The Drowned King arrives on wave 10. Look for the giant mutant with an amber growth on one shoulder. Click the game to hear their calls. M toggles all sound.

The rooftop reuses the five local human models with its own animation and materials. If a model fails to load, the game names the file and uses another loaded character or a simplified animated zombie. The street pedestrians keep their usual appearance.

The picture contains lightning and flashing effects. Lowering camera shake does not turn flashes off.

## Hands-Free Mode

[Open Hands-Free Mode in Street rescue](http://127.0.0.1:4173/?mode=street&skip&hands) or choose **Hands-Free Mode** from Pause or Controls. Both options start off. Choose Gesture Mode, Voice Mode or both, grant the corresponding permission and press **Resume**. Commands work during gameplay. Keyboard, mouse and touch remain available.

| Hold a pose for at least 150 ms | Say a command | Result |
|---|---|---|
| Open palm | walk, chalo | An open palm toggles forward motion. The voice commands start it. |
| Closed fist | stop, ruko | Stop moving, brake or hover. |
| Victory sign | run | Sprint or speed up. |
| Thumb up | jump, kudo | Jump on the roof, enter or exit a vehicle, climb in a helicopter or operate the winch in range. In a plane this toggles the gear. |
| Move your hand | left, right | Steer. Return your hand to the middle to straighten out. |
| | light | Switch the rooftop or street light, or the helicopter lamp. |
| | restart | Say it twice as separate utterances within three seconds to restart the current mission. |

**Try the first drive.** Hold up your thumb once to get in. Show an open palm in the middle of the camera to move. Keep it centred, make a Victory sign to accelerate, then close your fist to brake. With voice, try “jump”, “chalo”, “run” and “ruko”. Release a pose before repeating it. The walking toggle stays on when you lower your hand.

**Privacy.** Gesture recognition runs locally in a worker. A mirrored preview and the recognized pose appear at bottom right. Hide only hides the preview. Choose **Off** to release the camera and microphone, or change individual toggles in the panel. Switching tabs or leaving the page stops both. They stay off until you choose them again. The game does not save or send camera frames, speech audio or transcripts. [Web Speech recognition](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition) can send audio to a browser speech service. Leave Voice Mode off to avoid that. The red dot indicates active listening. Voice Mode is hidden when the speech API is missing.

The gesture runtime, model and WebAssembly files are bundled under `assets/gesture`. No MediaPipe files load until you opt in and camera access succeeds. Gesture Mode requests 320 × 240 at up to 20 frames per second and samples at most one frame every 67 ms. Camera access requires a browser that permits media capture on the current origin. Use the local link on the host computer. If permission or a device fails, the affected mode turns off and displays the step. You can keep playing manually.

## Beyond the rooftop

Press Escape or tap Pause. Pick a destination. Returning to Rooftop 7 resumes the night. Choosing a new destination starts a fresh run there.

| Destination | How to play |
|---|---|
| City survey | Move with the stick or WASD to leave orbit. C switches between orbit and manual flight. Drag to look. WASD moves, Space climbs, Q descends and Shift speeds up. |
| Roof stairs | Hold W to descend. At street level, walk toward the car, auto or boat. |
| Flooded streets | Follow the timed car and boat route to Basin shelter. F enters the nearest vehicle or exits the current one. Only the rescue car starts the clock. WASD drives and Space brakes. Hold Shift to boost for up to four seconds. The bar refills in seven. Once it is empty, let go of Shift before you use it again. H is the horn. On foot, Shift runs. Vehicles, people, stairs, street furniture and shops are solid. Drivers stop for you and sound their horns after a wait. Impact shake follows Camera shake. |
| Helicopter | Space and Shift change altitude. W and S fly forward and back, A and D turn, Q and E move sideways. Follow the bearing to a raft. Hover within 4.5 m horizontally, lower than 28 m above it, then press F to winch. L toggles the lamp, H aligns the camera and C cycles views. |
| Varuna jet or Nimbus plane | Takeoff starts assisted. C cycles six views. W and S pitch down and up. A and D bank. Using pitch or bank takes manual control. Shift adds power, Space reduces it. G operates the gear and R restarts. A crash costs 15 seconds and returns you to your last scored ring or the runway. Walk inside with W and S in cabin view. |
| Ash Run | Use the helicopter controls to lift five groups in 210 seconds. Keep an eye on temperature and ash. Move away from the plume to recover power. Turn back when the shore warning appears. The last rescue, timeout or engine failure ends the run. R retries. Low disables the inset camera. |

## Storm Studio

B opens the studio, then B hides or restores its panel. Escape exits it. Use the speed slider for slow motion or pause at zero. Choose Free to fly a separate camera. Drag the view, use WASD, Q and E, and hold Shift for speed. The focus slider sets distance in metres, with zero for deep focus. The PNG button renders a landscape image at 3840 × 2160. P saves a clean view at the current resolution.

Add four to eight camera keys and preview an eight-second curved path. Save path downloads the camera points as JSON. Restart + record starts a fresh take at the current destination. It replaces the saved take after 20 simulation seconds or when you press Stop. On the rooftop this reloads the game. Select another angle and press Replay. Each recorded frame advances the simulation by 1/60 of a second. Slower computers can take longer to play a take. A take remembers how much traffic it was recorded with, so it replays the same at another graphics level. The latest input recording stays in the browser. Remote pilots are outside the replay.

## Fly with friends

The included server hosts the game and a WebSocket relay on the same port. The default address only accepts connections from this computer. Open two Chrome windows, select Helicopter, Jet, Plane or Ash Run and pause. Create a room in one window. Enter the same code in the other and press Join. Resume in each. The upper display shows the room, connected pilots and round-trip time. Move away from the starting pad to separate the aircraft. Each pilot flies independently. Pausing stops your movement. New arrivals see the last aircraft positions, including a PAUSED label for pilots in menus. Leaving a room or returning to the roof disconnects you.

To host on a trusted private network, set HOST to the local network address of the computer running the game before starting Node. Guests use that address on port 4173. The room code groups up to eight pilots. The relay sends display names, aircraft types and positions while flying. It keeps rooms only in memory. The game does not include voice chat, public matchmaking or network traversal. Other networks require a route to a self-hosted instance.

## Online

The game is at [monsoon.quickcric.online](https://monsoon.quickcric.online). The files in `deploy` describe its web server. To put a new version online, run `sh deploy/publish.sh user@server`. It builds the current source, compresses it and replaces the files on the server. Nothing needs a restart.

Fly with friends is off online, so the game shows "Relay offline · flying solo". To turn it on, copy `relay` next to `docker-compose.yml` on the server, start it with `docker compose --profile friends up -d`, and add `reverse_proxy /sky monsoon-sky:4173` to the site in the edge Caddy. The relay accepts 400 pilots in all and 24 from one address.

## Playtesting

Press **F8** during play to toggle the diagnostics panel. On some Mac keyboards use **Fn + F8**. It shows the preset, frames per second, draw calls, triangles, live texture count and an estimate of GPU texture storage in MiB. Counts include additional rendering passes. On the rooftop it also draws Rapier collider outlines. Other destinations use their own movement systems. Safe mode uses the local collision fallback.

To repeat a test, open the [street benchmark](http://127.0.0.1:4173/?mode=street&skip&quality=Low&bench) or the [rooftop benchmark](http://127.0.0.1:4173/?mode=roof&skip&quality=Low&bench). Replace Low in the address with Medium or High. Keep the tab in front. Results print in the browser console after two seconds of warm-up and a twelve-second sample. Auto resolution lowers the internal render size after two slow seconds in a row and raises it again when the game runs smoothly. The measurement includes mipmaps and compressed blocks in tracked WebGL textures. Driver memory, geometry, framebuffers without texture storage and the browser itself are outside that estimate.

## Visual review

F1 shows the traffic corridor. F2 faces the rescue car. F3 frames the tea shop. F4 looks across Rooftop 7. During play press a key again to leave that camera. Changing between the street and roof views travels to the corresponding zone.

The street uses 11 material sets, local HDR lighting and 44 Draco prop models. Open Pause → Credits to see the sources. Six local vehicle models, five animated pedestrian models and four more district props come from Mint and tevy. High and Medium switch to smaller meshes with camera distance. The approximate transition distances are 17 and 11 metres for people, 32 and 21 metres for traffic and 15 and 10 metres for scooters. A small overlap keeps models stable near each threshold. Zombies switch on the same animated rig. Low requests only the smaller files. The player keeps the personalised outfit, name and number. Pedestrians farther than 40 metres use silhouettes.

The game loads local Basis Universal KTX2 files with separate albedo, normal and packed occlusion, roughness and metalness maps. High uses night_city_1k.hdr, Medium uses city_512.exr and Low uses night_512.exr. The local relay compresses JS, CSS, WASM and HDR. Versioned bundles cache for a year. Other files revalidate on each visit. Street models and road maps wait until their scenes need them. On dense displays the adaptive buffer can reach twice the CSS dimensions. The game menu loads the 3D engine only when you press Start. Direct links to play, safe mode and benchmark views start immediately.

High renders a half-resolution street reflection and a local shadow. Medium adds quarter-size street reflections after three seconds at 60 FPS. A slow spell costs sharpness first. If that is not enough the reflections go, and they wait 45 seconds or longer before they come back. Low uses the sky. Auto selects an initial preset, steps down after sustained slowdown at the resolution floor, and tries a higher preset after sustained smooth play. On a dense screen such as Retina it judges High at the normal size, one real pixel per CSS pixel on a laptop, and adds sharpness only when there is time to spare. Optional art loads in the background, six files at a time. A download that drops or goes silent is tried again until it arrives. "Loading detail" shows the progress on a slow connection, and "Reduced detail" names a file that is missing or broken. If a sky is missing the renderer tries a smaller local EXR. A missing prop leaves its spot empty. If a traffic model fails, the game shows its filename and keeps the original vehicle or walker available.

## Recovery

The rooftop starts with JavaScript collisions while Rapier loads in the background. If it fails, play continues and the shared loading line shows a notice for six seconds. Other destinations skip Rapier. A startup step taking 12 seconds brings up its name, a safe retry and a self-contained 2D backup. Loading carries on behind them, and the game still starts when it is ready. [Safe mode](http://127.0.0.1:4173/?safe=1) uses reduced graphics and JavaScript physics. The backup is a short tap game. The full rooftop requires WebGL 2.

## Project and checks

The playable files in dist have no package install step. The source uses Vite, TypeScript, React Three Fiber, Three.js, postprocessing, three-mesh-bvh and Rapier. The original city and moving models now use local street props, scanned materials and night lighting. See Pause → Credits for artists and licences. The startup poster is a frame from the game.

Use npm run dev to work on the source, npm run build to type-check and rebuild, and node checks/motion.mjs for movement checks. The optional browser checks need Playwright Core and installed Google Chrome. Set PLAYWRIGHT_CORE to an installed package directory if needed. With the packaged game running on port 4173, run sh checks/local.sh presets to sample each preset or sh checks/local.sh release for onboarding, touch and load failures. The ten-wave accelerated trial is development-only. With the dev server on port 5173, use PORT=5173 sh checks/local.sh 06-endless 'skip&trial' 400 night.

After every change, run `node checks/fixes.mjs` with the dev server on port 5173, or put `PORT=...` in front of it for another port. It tests the eight bugs that were fixed after the first version and takes a minute or two. Every line has to say PASS. `node checks/boost.mjs` does the same for the boost, the horn and the street sounds.

With the dev server on port 5174, run `PORT=5174 node checks/next-features.mjs` to check mission results, input, preferences and Studio replay across graphics levels. Use `PORT=5174 node checks/next.mjs review phone` to capture the four touch layouts in each destination.

For the hands-free tests, run `node checks/hands-unit.mjs`. With the game running on port 4173, try `sh checks/local.sh packaged hf-privacy 'mode=street&skip' 100 hands` and repeat with `hf-phone`, `hf-missing`, `hf-bench-drive-High` or `hf-bench-drive-Low`. For a reproducible performance test, include the matching quality and the study flag in the URL as described in PERFORMANCE.md. The harness uses a canvas stream and simulated speech events. It never needs your real camera or microphone.

All checks use a temporary browser context. The automatic test player is excluded from the packaged game. All rendering and audio synthesis run locally. Game assets are local. There are no ads or analytics. The optional voice commands use the browser speech service.
