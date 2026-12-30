# Sabari Rail ride

A real-time 3D train ride along the planned Sabari Rail line in Kerala, from Angamaly to Erumeli, built with Three.js. No build step.

> The route is true to scale: 108.6 km, following the proposed line as mapped in OpenStreetMap. Hills, rivers, main roads and many buildings come from open map data. The railway beyond Kalady is only proposed, so its stations, bridges, tunnels and levels are conceptual, and so are the planting and the look of the buildings. Kalady station is a design in the style of Kerala stations, not a copy of the real building. This is not a survey map or an official project.

## Run it

The page uses JavaScript modules, so it needs a local web server. Opening `index.html` directly will not work.

```sh
npx serve .
```

or

```sh
python3 -m http.server 8000
```

Then open the address shown (for Python, http://localhost:8000). An internet connection is needed, because Three.js, Bootstrap, the fonts and the HDRI files load from CDNs. A computer with a dedicated graphics card is recommended.

## Controls

| Control | What it does |
| --- | --- |
| Camera | Film mode, seven outside shots, on the platform, at the doors, coach aisle, window seat, and Walk around |
| Light | Night, morning, midday, overcast, dusk |
| Weather | Heavy rain, after rain, dry |
| Journey | Highlights shows the stretch around each station and skips the rest. Whole line runs the full distance, at least an hour, plus the stops. At stations sets how long the train stands: 15 seconds, 30 seconds, 1 minute, or pass through |
| Leave now | Appears while the doors are open and ends the wait |
| Quality | Auto, Light, Balanced, High or 4K. Auto checks the graphics chip, starts quickly, then sharpens step by step up to 4K while the computer keeps up |
| Route line | Click any of the 14 stations to go there |
| Drag, scroll, pinch | Look around and zoom |

Camera keys: `0` film, `1` rear, `2` low front, `3` through the trees, `4` wheels, `5` three-quarter, `6` trackside, `7` aerial, `8` coach aisle, `9` window seat, `P` on the platform, `O` at the doors. `L` is Leave now. The controls fade after a few quiet seconds and return with any movement.

Dry weather at midday is the lightest combination for slower machines.

## Walk around

Choose **Walk around** in the Camera menu, or press `C`. `W A S D` or the arrow keys walk, `Shift` runs, drag or click to look, `Esc` frees the mouse, `E` sits, stands or goes to the next coach, and `C` changes view. On a phone, use the pad to walk, drag to look, and the button to act. While you are on a platform the train waits for you, unless you choose Leave now.

Tea and snack sellers walk the platforms and the coaches. When one is near, press `E` to buy with play money, and `F` to sip or eat what you bought. Prices are made up.

## Sound

Press **Sound off** at the top right, or `M`, to turn sound on. **Volume** has a slider each for the train, weather and nature, people, and announcements. `H` sounds the horn. Every sound is made in code, so there are no recordings to license. Announcements are a chime with text until voices are recorded; `docs/VOICES.md` has the lines.

## Files

| File | Contents |
| --- | --- |
| `index.html`, `style.css` | Page, controls and layout |
| `js/main.js` | Start-up, lighting presets, controls and frame loop |
| `js/quality.js` | The quality levels and what each one trades for speed |
| `js/cull.js` | Draws only the plants, poles and masts the camera can use |
| `js/ui.js` | Control strip and straight route line |
| `js/inside.js` | Coach interior, loaded after the ride has started |
| `js/geo.js` | Loads the map data in `geo/` as the train moves |
| `js/route.js` | The true-scale line: position, levels, banking, bridges, tunnels, rivers and land height |
| `js/world.js` | Land tiles, roads, buildings and water |
| `js/way.js` | Track, overhead line, bridges, viaducts and tunnels |
| `js/plans.js` | The 14 station plans: size, shelter, building, yard and local character |
| `js/town.js` | Builds a station from its plan |
| `js/seats.js` | Seats and aisle of each coach |
| `js/acoach.js` | The two air-conditioned coaches |
| `js/other.js` | The second train and the rules for passing on a single line |
| `js/traffic.js` | Moving vehicles on the mapped roads and in the station yards |
| `js/life.js` | Birds and the driver's desk |
| `js/marks.js` | Local things in the yards: jeeps, buses, timber, pineapples, lemongrass, rubber, places of worship |
| `js/stations.js` | Brings stations in and out, signals and name boards |
| `js/belt.js` | Instanced trackside plants |
| `js/train.js` | Locomotive and coach models |
| `js/motion.js` | Train physics: couplers, brakes and suspension |
| `js/stops.js` | Station stops: braking, doors, waiting and departure |
| `js/body.js` | The people: body shapes, clothes, faces, luggage and poses |
| `js/folk.js` | What passengers do: waiting, queueing, getting off and on, finding a seat |
| `js/walk.js` | Walking: movement, collisions, seats and the on-screen controls |
| `js/trade.js` | Tea and snack sellers, the menu, play money and steam |
| `js/sound.js` | All sounds, made in code, and the volume controls |
| `js/cams.js` | Camera shots, crane moves and dissolves |
| `js/mat.js`, `js/pbr.js` | Shared materials, painted textures and carriage glass |
| `js/wet.js` | Puddle and train reflections, and wheel spray |
| `js/storm.js` | Raymarched fog and light beams, rain and splashes |
| `js/night.js` | Night light sources |
| `js/cine.js` | Depth of field, motion blur and film grade |
| `geo/` | Packed land, road, building and water data for the ride |
| `data/` | Route dataset: line, stations, crossings and level profile |
| `docs/CHECKLIST.md` | The brief, point by point: done, partly done, not done |
| `docs/PLAN.md` | Audit, evidence and the 12-phase plan |

## Credits

- [Three.js](https://threejs.org) 0.170 (MIT)
- [Bootstrap](https://getbootstrap.com) 5.3 (MIT)
- Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) (ODbL), via [Overture Maps](https://overturemaps.org)
- Land height from Copernicus DEM GLO-30, produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA; all rights reserved
- Land cover © ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021), CC BY 4.0
- HDRI lighting from [@pmndrs/assets](https://github.com/pmndrs/assets) (CC0)
- Anek Latin, Anek Malayalam and Anek Devanagari, from Google Fonts
