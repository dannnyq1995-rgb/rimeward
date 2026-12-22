# RIMEWARD: Bastion of the Shattered Crown

An original fantasy tower defense for the browser, built with three.js and TypeScript.

**Status:** milestone M1. One map is playable from start to finish: three towers, four enemies,
15 waves. See [PROGRESS.md](PROGRESS.md).

## Run it

Needs Node 22.18 or newer.

```bash
npm install
```

```bash
npm run dev
```

`npm run build` writes a static site to `dist/` that runs from any folder on any web server.

## Controls

| Input                                      | Effect                                      |
| ------------------------------------------ | ------------------------------------------- |
| Q, W, E, then left click                   | Choose a tower and build it                 |
| Shift + click                              | Build and keep building                     |
| Left click on a tower or enemy, Tab        | Select, next tower                          |
| U, Del                                     | Upgrade, sell the selected tower            |
| Right click, Esc                           | Cancel; Esc opens the menu if nothing is up |
| N                                          | Call the next wave early for bonus gold     |
| F1 / F2 / F3, P                            | Speed 1x / 2x / 3x, pause                   |
| Arrow keys, screen edge, middle-mouse drag | Move the camera                             |
| Mouse wheel, Alt + left drag, Home         | Zoom, rotate, reset rotation                |
| Space                                      | Jump to the last enemy that broke through   |
| F9                                         | Debug overlay                               |

Third-party files are listed in [ASSET_LICENSES.md](ASSET_LICENSES.md).
