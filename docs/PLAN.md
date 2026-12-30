# Sabari Rail ride: audit, route evidence and build plan

29 December 2026. Covers phases 1 and 2 of the simulator brief. No simulation code was changed for this document.

**Phase 3 status:** built and tested. Result: 108.63 km, tightest curve 535 m, steepest gradient 1 in 100 (assumed limit), 18 conceptual tunnels, 50 bridges and viaducts, 29,058 mapped buildings within 380 m. The line was eased sideways by a median of 26 m, and up to 447 m where the map only has long straight pieces.

## 1. What exists today

| Area | Current state | Fit with the brief |
| --- | --- | --- |
| Rendering | Three.js 0.170, native modules, no build step. ACES, selective bloom, raymarched fog, mirrored-camera reflections, depth of field, film grade | Keep |
| Route (`js/route.js`) | One spline through 14 town coordinates at 90 scene metres per real km | Replace: see section 3 |
| Land (`js/world.js`) | Streamed 280 m tiles, but hills, fields and villages are invented | Replace heights and land use with real data |
| Train (`js/train.js`, `js/motion.js`) | Locomotive and six coaches, independent couplers, bogies and suspension | Keep; add doors and stopping |
| Interior (`js/inside.js`) | One bench-seat coach, loaded after the ride starts | The exterior sleeper coach should become the matching second-class seating coach |
| Stations | One model repeated 14 times with different name boards. The train slows but never stops | Rebuild |
| People, vendors, sound, walking | None | New |
| Quality | Auto, Light, Balanced, High, 4K; instances trimmed to the camera; resolution adapts to frame time | Map to Low, Medium, High, Ultra |
| Tests | Local Playwright scripts, not in the repository | Move into the repository |

Largest risks: the frame loop, start-up and controls all share `js/main.js`, and no test has run on real graphics hardware. Speed on Intel UHD 630 is unknown.

## 2. Route evidence

| Item | Finding | Confidence |
| --- | --- | --- |
| Angamaly to the Periyar, 7.36 km | Mapped in detail as under construction. Reported as built and unopened | High |
| Periyar to Erumeli, 101.4 km | Mapped in OpenStreetMap as proposed, with 92 points | Approximate |
| Total | 108.8 km mapped, 111 km published | Agrees within 2% |
| Station order and distance | 14 stations, published distances. Scaled onto the mapped line they fall within 2.6 km of the point nearest each named place | Good for order, approximate for position |
| Survey status | Boundary stones reported from Angamaly to Ramapuram; aerial survey only beyond. Reported June 2025 | As reported |
| River crossings | Periyar, Kaliyar, Thodupuzha, Meenachil, Chittar and smaller streams | Rivers real; bridges conceptual, except the Periyar bridge, reported as built |
| Land within 500 m | About 92% tree cover, 4% built-up. Satellite classes cannot separate rubber, coconut and forest | Measured |

Known limits:
- Some mapped pieces are straight for up to 7.35 km, so local curves are not known. Hills over the line there may mean a tunnel, a cutting or simply a coarse drawing. The data does not say which.
- No official alignment drawing, gradient table or tunnel list was found.
- Elevation is a surface model. It includes treetops and roofs, so it must be lowered under trees before track is laid on it.
- The 1 in 100 gradient in `profile.csv` is an assumption, not a published figure.
- Station buildings from Perumbavoor to Erumeli do not exist. Every design there will be labelled conceptual.

## 3. Main finding

The ride currently passes through town centres. The mapped line passes beside them, 0.04 to 2.65 km away. Its present station coordinates also came from a Google place search. Phase 3 replaces both with the open data in `data/`.

## 4. Data files

| File | Contents |
| --- | --- |
| `data/route.geojson` | Line, split into built and proposed |
| `data/stations.json` | 14 stations: position, published distance, checks, height, land cover, status |
| `data/crossings.geojson` | Water and road crossings, with distance along the line |
| `data/profile.csv` | Height, illustrative track level and land cover every 200 m |

Credits: © OpenStreetMap contributors (ODbL) through Overture Maps; Copernicus DEM GLO-30, © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA; ESA WorldCover 2021 (CC BY 4.0). Distances and status: Onmanorama, 5 June 2025.

## 5. Phases

Each phase ships only after its check passes, with screenshots and a clean browser console.

| Phase | Delivers | Check |
| --- | --- | --- |
| 3. Real route and land | Real line, heights, rivers, roads and land cover, streamed in chunks. Real-distance and cinematic modes | Train stays on the rails for the whole line in both modes; no gap in the land |
| 4. One station | Kalady, the only new station already built, as the prototype. Building, platform, shelter, tea stall, forecourt | Reviewed against photographs supplied or licensed |
| 5. Stopping | The 12-state arrival and departure sequence, doors, dwell, skip | Doors within 0.5 m of their platform marks at all 14 stops; doors never open while moving |
| 6. Passengers | People with origin, destination, coach and seat; queues, boarding, exit | Head count balances after a full run; nobody boards a moving train |
| 7. Walking | First-person mode, collision, seats, phone controls | A full trip on foot: platform, seat, exit |
| 8. Vendors | Tea and snack sellers, orders, virtual rupees | Player and passengers can both buy |
| 9. Sound | Engine, track, rain, station announcements in three languages | Volume controls work; inside and outside differ |
| 10. All stations | 14 individual stations in three sizes | Each differs in plan and setting |
| 11. Finish and speed | Occlusion, compressed assets, tuned presets | 30 frames per second on a real UHD 630 on Low |
| 12. Release | Full regression test | Every acceptance item in the brief |

## 6. Inputs needed

1. **People.** Convincing Kerala passengers need licensed, animated 3D models. Code-drawn figures would look like placeholders, which the brief rules out.
2. **Voices.** Vendor calls and announcements need recordings, or approval to use a generated voice.
3. **A UHD 630 computer** to test on. Nothing here can measure that hardware.
4. **Reference pictures** as files. The shared links do not expose the images.

## Phase 4 status: done (preview)
Kalady is built in full (`js/town.js`): two platforms, a loop line, canopies, footbridge, gantries, stalls, station building and forecourt. The layout is a concept in the manner of Kerala's working stations, not a survey of the real Kalady building. New camera: On the platform. People, sounds and stopping at the platform belong to later phases.

## Phase 5 status: done
The train stops by itself at all 14 stations (`js/stops.js`), following the 12 states in the brief. Test: 14 stops at frame rates from 20 to 144 a second, starting 700 to 1,200 m out; it halted within 0.15 m of the mark each time, and the doors never opened while it was moving (102,836 steps). Passengers (phase 6) and announcements, braking and door sounds (phase 9) attach to the same states.

## Phase 6 status: done
Passengers (`js/body.js`, `js/folk.js`): each has an origin, destination, coach, door and seat for the whole trip. Test: a full run of 14 stops plus five short stops. The head count balanced (start + boarded - left = aboard), nobody shared a seat, and nobody was in a doorway while the train moved or the doors were shut. Cost on the test machine: about 1 ms of script a frame.
Not yet: the people seen through coach windows from outside are still painted shapes, not the actual passengers (phase 7 with the interiors); tea and snacks (phase 8); voices (phase 9); umbrellas; standing passengers; porters.

## Phase 7 status: done
Walk around (`js/walk.js`): platforms, open coach doorways, all six coaches, any free seat and the benches. The windows now show the passengers who really sit there. Test: 80,000 random steps with no forbidden place reached and 231 door crossings. Known limits: every coach has the same sleeper-class interior, including the two AC coaches; going from coach to coach uses a short fade; footbridge, platform 2 and the inside of station buildings are not open.

## Phase 8 status: done
Tea and snack sellers (`js/trade.js`) on all 14 platforms and in the coach being visited, a stall keeper at Kalady, 11 items, passengers who buy for themselves, and a menu for the visitor with play money. Test: 12 platform sales in 150 seconds and 27 coach sales in 15 minutes. The Malayalam calls are shown as labels while walking; recorded voices belong to phase 9 and must be licensed or original. Known limits: only the coach being visited is served; the sellers stay on the train.

## Phase 9 status: sounds done, voices open
`js/sound.js` makes the engine, wheels, rail joints, brakes, doors, horn, rain, thunder, wind, rivers, birds, insects, frogs, road, crowd, tea and footsteps, with separate acoustics for coaches, canopies and tunnels. Test: seven scenes rendered to audio; no clipping (highest peak 0.78), scene loudness between -23 and -16 dB, and the rail joints beat every 0.5 s at 26 m/s, as 13 m rails should. Nobody has yet judged it by ear. Spoken announcements and seller calls wait for recordings: see docs/VOICES.md. Announcements use the final destination; station-by-station wording comes with the voices.

## Phase 10 status: done
Every station now has its own plan in `js/plans.js`: size, shelter, building, colours, yard and what the town is known for. `js/town.js` builds it, and `js/marks.js` adds the local things. Passengers, the walker, the sellers and the cameras read the same plan, so walls and people agree.

| Size | Stations | Differences |
| --- | --- | --- |
| Large, two platforms | Angamaly, Kalady, Muvattupuzha, Erumeli | Loop line, footbridge, lattice shelters; modern, long-roofed, pavilion and pilgrim-hall buildings |
| Large, one platform | Kothamangalam, Thodupuzha | A bridge begins just before the platforms, so there is no room for a loop line. Hill jeeps, buses, a church at Kothamangalam |
| Medium | Perumbavoor, Ramapuram, Bharananganam, Kanjirappally Road | One platform, smaller building and yard; timber, a temple, a church, rubber sheets |
| Small halt | Odakkali, Vazhakulam, Karimkunnam, Chemmalamattom | Pavers, one shelter, a ticket hut and a lane; lemongrass, pineapples, rubber sheets, a chapel |

What each place is known for was checked against public sources. The buildings, including the places of worship, are our own simple designs and do not copy the real ones. Nothing beyond Kalady has been built.

Tests: all waiting passengers board at all 14 stops and the head count balances; stops within 0.15 m; no wrong place in 200,000 random walking steps at eight stations; compared with phase 9, triangles per frame rise by up to 29 percent (Muvattupuzha 1.85 to 2.39 million, Angamaly 2.04 to 2.55) and stay at about what Kalady already needed (2.6 million). Fixed on the way: after standing up from a seat, the view kept turning back until the mouse was moved. Not tested on a real graphics card.

## Phase 11 status: done, except the test on a real graphics card
Measured at 1366 x 768 at five places, before and after, in triangles for the heavier of two neighbouring frames:

| Place | Light before | Light after |
| --- | --- | --- |
| Angamaly platform | 2.53 M | 1.57 M |
| Muvattupuzha platform | 2.39 M | 1.32 M |
| Erumeli platform | 2.60 M | 1.38 M |
| Open line, km 20 | 1.93 M | 1.03 M |
| From the air, km 60 | 2.11 M | 1.19 M |

High is about 14 percent lighter. What changed:

- Bogies and wheels have a plain model beyond 30 m (60 m on High), used also for shadows and reflections.
- Shadows and reflections are redrawn on alternate frames instead of the same one, so frames are more even.
- On Light and Balanced, small things and land beyond 430 m are left out of reflections, and small things cast no shadow.
- Sleepers are plain away from the camera. Rail clips were being placed about 200 m behind the camera; they are now around it.
- Very slow computers (over 2.5 seconds a frame) were never eased at all; now they are. Two more steps exist, ending with reflections off.
- What suited a computer is remembered for its next visit. The Quality menu shows frames a second and the drawing size.

Not changed: preparing the shaders is most of the loading time (about 10 of 14 seconds on the software renderer used for tests). The target of 30 frames a second on a UHD 630 is untested, because no such computer was available.

## Phase 12 status: done
Every point of the brief was checked: see docs/CHECKLIST.md for results and for what is not done.
