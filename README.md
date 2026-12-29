# Sabari Rail ride

A real-time 3D train ride along the planned Sabari Rail line in Kerala, from Angamaly to Erumeli, built with Three.js. No build step.

> This is an imagined ride. The line passes the 14 planned station areas in order, but distances are compressed, and the scenery, stations and train are illustrative. It is not a survey map or an official project.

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
| Camera | Film mode, seven outside shots, coach aisle and window seat |
| Light | Night, morning, midday, overcast, dusk |
| Weather | Heavy rain, after rain, dry |
| Quality | Auto, Light, Balanced, High or 4K. Auto checks the graphics chip, starts quickly, then sharpens step by step up to 4K while the computer keeps up |
| Route line | Click any of the 14 stations to go there |
| Drag, scroll, pinch | Look around and zoom |

Camera keys: `0` film, `1` rear, `2` low front, `3` through the trees, `4` wheels, `5` three-quarter, `6` trackside, `7` aerial, `8` coach aisle, `9` window seat. The controls fade after a few quiet seconds and return with any movement.

Dry weather at midday is the lightest combination for slower machines.

## Files

| File | Contents |
| --- | --- |
| `index.html`, `style.css` | Page, controls and layout |
| `js/main.js` | Start-up, lighting presets, controls and frame loop |
| `js/quality.js` | The three quality levels and what each one trades for speed |
| `js/cull.js` | Draws only the plants, poles and masts the camera can use |
| `js/ui.js` | Control strip and straight route line |
| `js/inside.js` | Coach interior, loaded after the ride has started |
| `js/route.js` | Station coordinates, track spline, banking, land height and rivers |
| `js/world.js` | Terrain tiles, track, bridges, overhead line and stations |
| `js/belt.js` | Instanced trackside plants (700 trees, 1,500 bushes, 5,000 grass tufts), signals and poles |
| `js/train.js` | Locomotive and coach models |
| `js/motion.js` | Train physics: couplers, brakes and suspension |
| `js/cams.js` | Seven camera shots, crane moves and dissolves |
| `js/mat.js`, `js/pbr.js` | Shared materials, painted textures and carriage glass |
| `js/wet.js` | Puddle and train reflections, and wheel spray |
| `js/storm.js` | Raymarched fog and light beams, rain and splashes |
| `js/night.js` | Night light sources |
| `js/cine.js` | Depth of field, motion blur and film grade |

## Credits

- [Three.js](https://threejs.org) 0.170 (MIT)
- [Bootstrap](https://getbootstrap.com) 5.3 (MIT)
- HDRI lighting from [@pmndrs/assets](https://github.com/pmndrs/assets) (CC0)
- Anek Latin, Anek Malayalam and Anek Devanagari, from Google Fonts
