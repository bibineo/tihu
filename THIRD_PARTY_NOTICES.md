# Third-party notices

Project code and original assets use the MIT license in [LICENSE](LICENSE). Third-party dependencies retain their own licenses. Dependencies are installed with npm, with versions recorded in `package-lock.json`.

| Dependency | Use | License |
| --- | --- | --- |
| Three.js | Browser 3D rendering, bundled in `index.html` | MIT |
| pg and its dependencies | PostgreSQL client | MIT |
| PGlite | Local development and in-memory database tests | Apache-2.0 |
| esbuild | Build tooling | MIT |
| playwright-core | Browser test tooling | Apache-2.0 |

The sky illustration is included in `assets/sky.png`. The rider, bicycle, tracks, islands, interface artwork and audio are defined by the project source. System fonts are requested from the browser and are not distributed with this repository.

## Three.js license

The following notice accompanies the Three.js code bundled in the standalone game. `build.mjs` also embeds this text into `index.html`.

```text
The MIT License

Copyright © 2010-2026 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
```
