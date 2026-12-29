# Overprint licence and third-party notices

## Overprint

The following terms cover Overprint’s original code, documentation, examples and illustrations. Third-party material retains its own terms.

```text
MIT License

Copyright (c) 2026 Vincent Koc

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Third-party material

### Clearcoat motor · Creative Commons Attribution 4.0

The gallery uses [Orbital car polisher, start, run steady, stop](https://freesound.org/people/designerschoice/sounds/851443/) by Nicholas A. Judy (The Designer’s Choice), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The recording was trimmed, filtered, mixed to mono, crossfaded for looping and re-encoded. Playback speed varies with pad heat.

### Geist and Geist Mono · SIL Open Font License 1.1

Copyright 2024 The Geist Project Authors ([Geist](https://github.com/vercel/geist-font)). The build copies the unmodified Latin variable fonts from `@fontsource-variable/geist` and `@fontsource-variable/geist-mono`. Keep `geist-OFL.txt` and `geist-mono-OFL.txt` with the corresponding WOFF2 files when copying them from `dist/library/`. Each text file contains the upstream copyright notice and full font licence.

### SolidJS and its browser runtime · MIT

The gallery bundles SolidJS and [DOM Expressions](https://github.com/ryansolid/dom-expressions). Solid’s [signals](https://github.com/solidjs/solid/blob/1d3594cc1459c87b3ecbd5c19c8db13bc208e3b9/packages/solid/src/reactive/signal.ts) and [array helpers](https://github.com/solidjs/solid/blob/1d3594cc1459c87b3ecbd5c19c8db13bc208e3b9/packages/solid/src/reactive/array.ts) carry the MIT notices for S.js and S-array. The npm library uses the host’s Solid, React, Vue and Svelte runtimes.

The copyright lines below apply to SolidJS, DOM Expressions and the two S libraries, respectively.

```text
MIT License

Copyright (c) 2016-2025 Ryan Carniato
Copyright (c) 2018-2019 Ryan Carniato
Copyright (c) 2017 Adam Haile

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

### udomdiff · ISC

[DOM Expressions](https://github.com/ryansolid/dom-expressions/blob/c80c6289b7945505e98b62bcae0a90414bb0770e/packages/dom-expressions/src/reconcile.js) uses a modified version of [udomdiff](https://github.com/WebReflection/udomdiff) to update lists in the gallery.

```text
ISC License

Copyright (c) 2020, Andrea Giammarchi, @WebReflection

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY
AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM
LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE
OR OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR
PERFORMANCE OF THIS SOFTWARE.
```

### Palette credit

Overprint Night uses five accent colours from [Tokyo Night’s Storm palette](https://github.com/folke/tokyonight.nvim/blob/main/lua/tokyonight/colors/storm.lua). The interface and sample artwork are original to Overprint.

## Omotenashi demo fonts

Instrument Serif (regular and italic) and a Japanese subset of Noto Serif CJK JP
(© 2017–2024 Adobe) are distributed under the SIL Open Font License 1.1.
See [Instrument Serif](site/omotenashi/fonts/instrumentserif-OFL.txt) and
[Noto Serif](site/omotenashi/fonts/notoserifjp-OFL.txt). The Japanese subset
covers the demo text; other characters use system fallback.

## Bundled Solid compiler

The npm package includes a build of `babel-preset-solid` and its compiler dependencies, including parse5. Their complete upstream licence texts are shipped in [`dist/compiler/NOTICE.txt`](dist/compiler/NOTICE.txt). The compiler still uses the installed `@babel/core` and TypeScript preset.
