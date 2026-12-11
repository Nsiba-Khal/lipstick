# VELORA — storefront

A luxury lipstick storefront, built as a spec project: hand-written HTML, CSS
and JavaScript, no framework and no build step. The brand, the range, the
prices and the reviews are invented. The front end is not.

## Pages

| File | What it is |
|---|---|
| `index.html` | Home — hero, collection, the lightness argument, journal |
| `collection.html` | All five shades, with light / mid / deep filters |
| `product.html` | Product page — shade picker, zoomable gallery, ingredients |

A cart drawer sits on every page; the journal is a section of the home page.

## Running it

There is no build. Serve the folder over HTTP — opening `index.html` from the
filesystem works, but a server matches how it is deployed:

```
python -m http.server 8000
```

## Layout

```
*.html          the three pages
velora.css      every style, including the design tokens at the top
fonts.css       @font-face declarations
shop.js         shade picker, gallery, zoom, cart drawer
img/            product and editorial photography
img/zoom/       1400px sources, swapped in when the magnifier opens
```

## Notes for editing

- Colour tokens live at the top of `velora.css`. `--surface-product` is shared
  by the page *and* the photography: product shots are shot on that exact
  value, so changing it alone will leave the images sitting on a different
  ground than their frames.
- The shade order runs light to deep by measured lightness (L* 43.8 down to
  12.7). The copy states those numbers, so reordering the range means
  updating the text too.
- All internal links are relative, so the site works from any subfolder.
