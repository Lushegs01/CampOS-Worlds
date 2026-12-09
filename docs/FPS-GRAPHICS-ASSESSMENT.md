# Arena graphics toolchain assessment

The campus dock opens ArenaApp. The lobby selects maps and weather from shared/arena. The room service owns match state, bots, damage, scoring and reconnect snapshots. Scene.tsx renders the shared collision layout and feeds local input, reconciliation, the camera-relative viewmodel, HUD and sound engine. Account progression uses the existing Supabase migrations. Vite builds the React/TypeScript client. The Arena already ships desktop and mobile asset tiers. Snow is a missing visual reference that fits the existing weather pipeline.

| Tool and subsystem | Selection, automation and expected result |
|---|---|
| Blender, Geometry Nodes, glTF exporter and Blender MCP | Offline, free GPL authoring. Use the checked-in Python build for modular architecture, UVs, retopology, rigging, animation and repeatable GLB export. Geometry Nodes suits repeated structures. The installed Blender CLI supports unattended builds. MCP would add interactive direction but adds no export capability needed here. |
| Substance Painter, Designer and Sampler | Paid offline tools. Painter bakes wear masks on hero props, Designer generates tileable PBR sets, Sampler derives maps from photographs. Their exported maps fit the existing color, normal and packed ARM inputs. Licensed seats and artist review are needed for authoring. Existing baked maps cover this change. |
| Poly Haven, Fab and ambientCG | Offline sources for HDRIs, scanned surfaces and props. Poly Haven and ambientCG publish CC0 assets. Fab terms, price, redistributability and formats vary per item. Record source, author, actual license, compressed bytes and mobile tier before import. Existing assets avoid a new download. |
| Meshy and Tripo | Metered cloud APIs for draft vehicles, architecture, characters and dressing. API or MCP automation needs credentials and verified output rights. Review silhouettes, normals, topology, UVs, scale and rig deformation in Blender, then bake and export. Unsuitable for unattended shipping. |
| Blender animation, Cascadeur and motion libraries | Blender actions export as GLB clips offline. Cascadeur can help an animator refine body weight, subject to its plan terms. Licensed motion clips require skeleton retargeting and redistribution review. Existing runtime IK and named weapon parts preserve hand contacts in first person. |
| Three.js, R3F, Drei, postprocessing, physics | Existing open-source runtime stack supports ACES, PBR, fog, shadows, instancing, separate viewmodels and quality-scaled post effects. Drei wrappers offer no required capability here. Use shared deterministic collisions on client and server. |
| glTF Transform, GLTFLoader, KTX2/Basis, Meshopt and Draco | Open-source tools. Offline glTF Transform and Basis encoding reduce transfer and texture memory. GLTFLoader, KTX2Loader and Meshopt decode shipped tiers. Draco offers geometry compression with another decoder and no benefit for the existing Meshopt assets. |
| Spector.js, Chrome Performance and browser GPU diagnostics | Free development tools. Inspect individual WebGL draws with Spector, main-thread stalls with Chrome tracing, renderer identity and frame counters with browser QA. Playwright scripts can repeat fixed-camera captures. Physical Android and iOS testing requires device access for thermal stability, GPU memory and touch latency. |
| Three Audio, PositionalAudio, Web Audio, FMOD and Wwise | Three audio nodes wrap browser Web Audio. Existing Web Audio engine already spatializes and limits voices after user activation. FMOD and Wwise add licensed authoring and runtime integrations. Neither is needed for weather rendering. |

The selected snow pipeline uses authored shader code, the existing roof-height texture and a single buffered particle draw. It needs no external art, license or runtime dependency. Existing model production commands and per-tier validation are documented in BLENDER_ASSET_PIPELINE.md.

## Implementation and verification

Select **Combat Arena → Training → Operation: Metropolis → Weather → Winter Front**, then enter the firing range. Private hosts can select the same simulation. The match service distributes the variant and elapsed time through its existing protocol. Quick Play uses Harmattan Noon. The host selects the winter preset once per match. Wind and accumulation then follow match time.

| Area | Engineering changes |
|---|---|
| Arena weather | The shared Metropolis variant list, city atmosphere, lighting type, scene builder, weather shader and surface shader implement the winter preset. World-space flakes wrap around the viewer, drift on the match clock and disappear below the sampled roof height. Exposed upward-facing weathered materials collect wind-patterned snow, with changes in color, roughness and metallic response. |
| Arena controls | ArenaApp, Lobby, input, store and shared settings support per-device movement key assignments. The lobby displays the selected keys. The movement stick and fire button track their initiating pointer through release, cancellation and loss of capture. |
| Match feedback | Hud displays a training preparation message while waiting for the scene. The existing inspection event now plays grip Foley through the local handling bus in audio and net. |
| Lower detail geometry | The city kit reduces bevel subdivisions and the environment uses the existing lighter tree and palm meshes on Low. |
| Asset processing | The Blender compression script validates geometry both before encoding and after optimization. The prop test invokes the same checks on decoded full and mobile deliveries. It checks scale against collision bounds, floor origin, vertex attributes, normal lengths, UV and position finiteness, indices and triangle budget. All eleven original Blender props passed in both tiers. |
| Asset rights | Snow, accumulation and the winter light preset are original code. The inspection cue reuses existing handling Foley. The original provenance and attribution records remain in ASSETS.md and audio/LICENSES.md. |

### Measured rendering cost

The same two cameras were captured in a live training instance, before and after reducing Low geometry. Chromium used SwiftShader, a 900 × 600 viewport and QA scale 0.35. These captures establish the rendering workload and show the effect of the geometry changes. Texture residency varies as the scene streams.

| Camera | Triangles before → after | Draw calls before → after | Final JS heap | Final resident textures |
|---|---:|---:|---:|---:|
| Central Plaza | 938,771 → 893,927 | 352 → 352 | 373 MB | 107 |
| Downtown shop | 895,595 → 853,439 | 298 → 298 | 412 MB | 157 |

The two runs reached deployment in 35.4 s and 28.5 s respectively. These are single samples. The software renderer reported 0–1 rounded FPS during capture. Sustained hardware frame time, GPU memory, thermal behavior and physical touch latency remain unmeasured.

[Original capture metrics](performance/metropolis-winter-front.json) · [Optimized capture metrics](performance/metropolis-winter-optimized.json) · [Plaza frame](screenshots/metropolis-photoreal/winter-optimized/snow-plaza-low.jpg) · [Shop frame](screenshots/metropolis-photoreal/winter-optimized/snow-interior-low.jpg)

The focused browser rendering test draws the actual material and particles into WebGL. It checks that a covered floor retains its original pixel values, the exposed half brightens, 1,000 flakes take one additional draw, and releasing the particle geometry returns the renderer to its starting geometry count. Run it with `node tests/browser-arena-snow.mjs`.

The offline pipeline also ran from source in an isolated directory. Blender 4.3.2 generated the existing rooftop tank, UV-unwrapped it, baked a 128² verification texture set and exported GLB. The updated intake and compression script produced a 91,976-byte GLB with 6,892 triangles and three embedded KTX2 textures. The repository retains its higher-resolution shipping asset.

Baseline TypeScript and production build passed. The initial 472-test run had one account-message timeout. An intermediate run had a checkout-message timeout. Both affected suites passed on retry. The final full suite passed all 475 tests, including the malformed-asset and mixed-input regression tests. The production release verifier passed with 40 precache entries and 2,723,443 bytes.

### Match and input verification

The two-client browser run passed all 12 checks. Two signed-in players entered from campus and joined opposite teams. Both browsers rendered their opponent. The server awarded two eliminations, completed the match and persisted the result, progression and rankings. Returning to campus restored walking. In an 844 × 390 landscape touch emulation, firing consumed ammunition, the movement stick moved the player, and controls stayed in the viewport.

The Winter Front follow-up gives the flurries an 80-second wind cycle. Exposed surfaces gradually collect cover during the first two minutes of play. Late joiners derive both effects from match elapsed time. During warm-up the flakes move while ground cover holds at its initial amount. The WebGL test checks three levels of accumulation on exposed and sheltered surfaces.

A regression test also caught an idle gamepad clearing held touch buttons. The input layer now combines independently tracked gamepad, touch and mouse buttons. Unplugging the gamepad clears its held state. The test covers touch firing with an idle controller, releasing touch while the controller trigger is held, and disconnecting the controller. [Two-client and touch-emulation results](performance/arena-browser-winter.json)

Final Medium-profile captures used a 1280 × 720 viewport and 0.55 render scale. The software-rendered client reconnected during deployment and completed both views. The rooftop required 475 draw calls and the industrial yard required 476. The HUD sampler rounded both frame rates to zero. The full-scale Medium attempt did not yield a verified frame. This leaves hardware playability and fidelity against the ten visual references open for acceptance.

[Rooftop](screenshots/metropolis-photoreal/winter-front-final/snow-rooftop-medium.jpg) · [Industrial yard](screenshots/metropolis-photoreal/winter-front-final/snow-industrial-medium.jpg) · [Capture measurements](performance/metropolis-winter-front-final.json)

## Harbor substation asset selection

The industrial reference shows how separate metal panels, hardware and surface wear convey scale at eye level. The previous Metropolis switchgear had a box silhouette and flat panel marks. The replacement uses the offline Blender Python kit for door reveals, gauge bezels, raised handles and louvers. Cycles bakes the painted steel and galvanized trim into one material with three texture maps. The full and mobile loaders already support the resulting Meshopt and KTX2 payload. An original mesh also fits the existing collision dimensions without licensing or retopology work. Compare the result from the substation camera on the low graphics tier, where small markings are most likely to disappear.

### Material and animation handoff

| Asset family | Authoring and runtime treatment |
|---|---|
| Concrete, asphalt and brick | Use tileable scans at a consistent meter scale. Sample color as sRGB and normal and roughness as linear data. Add localized dirt and water staining through the city's existing surface variation. |
| Painted steel and rust | Bake paint, exposed metal and corrosion into distinct roughness and metallic regions. Reserve mesh detail for silhouettes, panel edges and handles. The switchgear uses this route. |
| Glass and fabric | Use opaque rough reflections for tiny gauge faces. Reserve transparency for windows that reveal a playable interior. Fabric uses nonmetallic roughness and fine normals that survive the mobile mip chain. |
| Characters and first-person equipment | Author body clips against the runtime skeleton with Blender actions. Keep hand attachment points and weapon-part names stable. Check aim transitions, fire, reload, sprint, jump, landing and reactions against the existing animation states before accepting a replacement. Review first-person contacts at gameplay FOV and third-person deformation at play distance. |

### Substation results

At the same player position on Low, the three doors, painted steel, meters and louvers are visible in the firing range. Both captures used Harmattan Noon at a 960 × 540 viewport and 0.45 render scale. The new 3,444-triangle mesh adds 421,604 bytes to the full asset pack and 183,764 bytes to the phone tier. Both files decode with one material.

| Fixed-camera measurement | Previous | Updated |
|---|---:|---:|
| Draw calls | 108 | 108 |
| Scene triangles | 311,781 | 318,453 |
| Resident textures | 64 | 67 |
| Resident geometries | 324 | 325 |

The updated SwiftShader run had a median animation-frame callback interval of 608 ms across 12 samples. Physical Android and iOS performance remains unmeasured. The asset validator now rejects missing PBR maps and UV sets collapsed along either axis. All 475 tests, the production build and the release artifact check passed.

[Previous frame](screenshots/metropolis-photoreal/substation-before/day-substation-low.jpg) · [Updated frame](screenshots/metropolis-photoreal/substation-after/day-substation-low.jpg) · [Previous measurements](performance/metropolis-substation-before.json) · [Updated measurements](performance/metropolis-substation-after.json)
