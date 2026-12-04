# Composition brief (v2)

- Both cuts are generated from `build.mjs` (`node brag-output/build.mjs`): `composition/` at 1920×1080 and `composition-vertical/` at 1080×1920, 68s each.
- Palette: cream #f9f7f2, ink #000, gold #b89a6a / #8d7348, eyebrow #6b5430, satin black ribbon with gold edges.
- Type: Playfair Display 500 for headlines, Inter for small text (local woff2).
- Assets in `assets/img/`: `hero.png` (site hero box), `logo.png` (Kay dancer mark, paired with a serif "ay"), real product photos from the live shop.
- Ribbon: SVG stroke drawn with dash offset; bow loops, tails and knot scale out from the knot; gold shimmer is a moving gradient masked to the ribbon and bow.
- Motion rules: `slam` ends on the beat, `drift` slow-zooms afterwards, `jolt` gives a small camera kick on the hit.
- Vertical edge line fix: html, body, root and clips all have explicit pixel sizes with overflow hidden.
