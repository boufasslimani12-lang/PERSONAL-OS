# BFS Organisation — logo

**Concept.** The symbol is a "B" built the way the platform works: a foundation pillar carrying two stacked
modules, one base that holds every area of life. The top module is a lighter teal accent ("what's next").
The logotype is a custom geometric **BFS** that shares the symbol's stroke rhythm; "ORGANISATION" is a quiet,
widely spaced descriptor. Everything is drawn as SVG paths, so no font is needed.

| File | Use |
|---|---|
| `bfs-logo-light.svg` / `bfs-logo-dark.svg` | Primary logo (symbol + BFS + ORGANISATION) on light / dark backgrounds |
| `bfs-symbol-light.svg` / `bfs-symbol-dark.svg` | Symbol only, on light / dark backgrounds |
| `bfs-icon.svg` | App icon / favicon: deep-teal tile, works on light and dark |
| `icon-192.png`, `icon-512.png`, `app/apple-icon.png` | Raster app icons (web manifest, iOS home screen) |
| `generate.py` | Single source of the geometry: regenerates every SVG (`python3 generate.py out`) |

**Colours**

| | Light | Dark |
|---|---|---|
| Pillar + base module | `#0d7363` (`--primary`) | `#3fd2b2` (`--primary`) |
| Top module | `#4fc3a8` (`--brand-accent`) | `#a8eedd` (`--brand-accent`) |
| Logotype | `#111816` (foreground) | `#f1f5f4` |
| Descriptor | `#5d6c67` (muted) | `#93a39e` |
| App icon | tile `#0d7363`, pillar + base `#ffffff`, top `#8fe6d1` | same |

**Rules.** Keep clear space of at least the pillar's width around the logo. Minimum sizes: symbol 16 px,
primary logo 24 px high (below that, use the symbol). Don't recolour the modules separately, add effects or
gradients, stretch, or set "BFS" in a font instead of the logotype.

**In the app.** `components/layout/brand.tsx` — `BrandMark`, `BrandLogotype`, `BrandLockup` (`md` sidebar/header,
`lg` login) and `Brand` (lockup linking to the dashboard). Colours come from the theme tokens, so light and dark
mode switch automatically.
