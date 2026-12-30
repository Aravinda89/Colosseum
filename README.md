# Colosseum

An interactive 3D model of the Colosseum in Rome. Drag a timeline to take it from today's ruin back to the complete amphitheatre of about AD 90.

![The model split down the middle: the ruin as it stands today on the left, the complete building of about AD 90 on the right](docs/then-and-now.jpg)

## Run it

1. Clone the repo, or choose **Code > Download ZIP** and unzip it.
2. Open `index.html` in a browser.

There is nothing to install or build. You need an internet connection, because Three.js and the fonts load from the web, and a browser with WebGL 2. It has been tested in Chromium-based browsers on Windows, but not yet on a real phone.

If you would rather use a local server:

```sh
python -m http.server 8000
```

Then go to <http://localhost:8000>.

## What you can do

- **Rebuild it:** play the 30-second rebuild, drag the timeline, or jump to a stage.
- **Move around:** drag to turn, and scroll or pinch to zoom. The arrow keys, `+` and `-` work too.
- **Change where you stand:** outside, above, the top seats, the emperor's box, the arena or a corridor.
- **Then and now:** slide a divider between the ruin and the complete building.
- **Cutaway:** lift out a section to see the corridors and the walls under the seats.
- **Labels, awning, crowd and time of day:** switch or adjust each one.

## How accurate it is

The model is generated from measurements and rules. It contains no scans or photographs, so treat it as an informed reconstruction, not a survey.

**From published figures**

- The plan is 189 by 156 metres, and the outer wall is 48.5 metres high.
- Each of the three arcaded storeys has 80 arches. Ground-floor arches are 4.2 metres wide and 7.05 metres high.
- The top storey is solid, with windows and 240 masts for the awning.
- The outer wall survives for 33 of the 80 arches, on the north side.
- On the south side, travertine blocks laid by 2026 mark where the lost piers stood.

**Estimated**

- The arena is about 83 by 50 metres. Published sizes disagree, from 76 by 44 to 87 by 55.
- Inner wall thickness, the number of seat rows and the height of the top gallery are estimates.
- The awning's rigging and colours, and the choice of statues, are guesses. Nobody knows them exactly.
- Broken edges follow the real outline by eye, and individual missing stones are random.
- The rebuild order is simplified. On site, several stages overlapped.
- The surrounding streets, houses, hills and trees are a schematic backdrop.

## Sources

- [Wikipedia: Colosseum](https://en.wikipedia.org/wiki/Colosseum)
- [The-Colosseum.net: Numbers](https://the-colosseum.net/wp/en/numbers/)
- [ASCE: restoration of the southern side, June 2026](https://www.asce.org/publications-and-news/civil-engineering-source/article/2026/06/10/ancient-colosseum-in-rome-receives-modern-restoration-returning-it-to-original-layout)
- [Wanted in Rome: new paving for the lost outer ring, February 2026](https://www.wantedinrome.com/news/romes-colosseum-installs-new-paving-to-evoke-lost-outer-ring.html)

Built with [Three.js](https://threejs.org/) r160. The fonts are [Forum](https://fonts.google.com/specimen/Forum) and [Alegreya Sans](https://fonts.google.com/specimen/Alegreya+Sans).

## Code

| File | What it holds |
| --- | --- |
| `index.html`, `css/site.css` | The page, its controls and the About panel |
| `js/plan.js` | Dimensions, the ellipse, seat rows and the outline of the ruin |
| `js/geo.js` | Helpers that build blocks, columns and walls |
| `js/stone.js` | Materials and shaders, including how stones break and arrive |
| `js/build.js` | The amphitheatre, arena, cellars and people |
| `js/world.js` | Sun, sky, ground, awning and surroundings |
| `js/app.js` | Camera, timeline, controls and rendering |

## Licence

[MIT](LICENSE)
