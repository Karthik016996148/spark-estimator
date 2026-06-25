# Spark Estimator

A mobile-first, offline-capable repair cost estimator PWA for the Spark Homes acquisition team. Agents walk a property room-by-room on a phone, check off needed repairs, enter quantities, attach photos, and watch a running total update in real time — then export a ZIP containing an Excel cost breakdown and all photos.

Built from scratch with vanilla JavaScript, HTML, and CSS. No build step, no framework, no required backend.

## Quick start

It's a set of static files. Because it uses a service worker and `fetch` of local modules, serve it over HTTP rather than opening `index.html` from disk:

```bash
# from the project folder
python -m http.server 5173
# then open http://localhost:5173 on your phone or desktop
```

Any static host works too (GitHub Pages, Netlify, etc.). On a phone, use the browser's **Add to Home Screen** to install it as a standalone app. After the first load it works fully offline.

## Features

- **Projects** — create, name, switch, and delete multiple properties. Each keeps its own rooms, selections, quantities, price overrides, deal numbers, and photos.
- **Adjustable rooms** — 7 room types (Exterior, Interior/General, Kitchen, Living/Common, Bedroom, Bathroom, Systems & Structure). Add or remove room instances freely; multi rooms auto-label ("Bathroom 1", "Bedroom 2", …).
- **108 line items** in collapsible repair groups (all 19 brief-required groups plus a few extra so every item is grouped and progress-tracked). Each item shows name, unit, quantity, unit cost, and a live line total.
- **No Action Needed** toggle per group, so a group can be explicitly marked reviewed.
- **Pricing**
  - Per-project unit-cost override on any line item (tap **Unit $**).
  - Global standard-pricing editor (gear icon) that rolls a price change across every project.
  - Add custom line items to any group; delete standard or custom items.
- **Instant search / quick-add** — tap the magnifier and type to find any of the 108 items across every room; selecting a result jumps to the right room, expands its group, checks the item, and focuses the quantity field. Skips the scroll entirely during a fast walkthrough.
- **Quick Measure** — enter room dimensions (L×W) and the app computes the area and one-tap fills the quantity for every square-foot line item in that room (flooring, paint, drywall, subfloor, rewire, etc.). Eliminates the most common source of field math errors.
- **Progress bar** counted per group across all rooms.
- **Photos** — capture from the device camera (`capture="environment"`), thumbnails, per-photo delete, project-wide gallery. Optional **serial-number OCR** for equipment plates (HVAC, water heaters, appliances).
- **Export** — one tap produces `Spark-Estimate-<name>-<date>.zip` containing a styled `.xlsx` (grouped by room, subtotals, grand total) and a `photos/` folder.
- **Deal Analyzer** (creative addition) — enter ARV, purchase price, holding and closing costs; it pulls the live repair total and returns total cost basis, projected profit, ROI, margin, the 70%-rule max offer, and a Go / Caution / No-Go verdict.
- **PWA / offline** — web app manifest, installable, standalone display, service worker that caches the app shell and the export libraries.

## Architecture

```
index.html        App shell + overlay/sheet host
css/styles.css    Mobile-first styling
js/data.js        Default catalog (108 items from the official price list), groups, room templates
js/store.js       Persistence: localStorage (projects + global catalog) and IndexedDB (photos); pricing resolution
js/app.js         Rendering, events, calculations, photos/OCR, export, deal analyzer
sw.js             Service worker (offline-first cache)
manifest.json     PWA manifest
assets/, icons/   Spark logo + generated app icons
```

### Data model notes

- Selection state is keyed per **room instance** (`<roomId>::<itemId>`), so the same catalog item (e.g. Flooring) can appear in Interior, Bedroom, and Living rooms without collisions.
- App state and the global catalog live in `localStorage`. Photos are downscaled to JPEG and stored as blobs in **IndexedDB** so they never blow the small `localStorage` quota; only light photo metadata (label, serial) is kept on the project. First paint never waits on IndexedDB — thumbnails hydrate in the background.
- Effective unit cost resolves as: per-project override → global override → catalog default.

## Libraries (all via CDN, cached for offline)

- [SheetJS / xlsx-js-style](https://github.com/gitbrent/xlsx-js-style) — styled Excel generation.
- [JSZip](https://stuk.github.io/jszip/) — ZIP bundling of the spreadsheet + photos.
- [Tesseract.js](https://github.com/naptha/tesseract.js) — lazy-loaded only when reading a serial number (one-time download; needs a connection the first time).

## Browser support

Tested rendering and core flows in Chromium. Targets Chrome for Android and Safari for iOS. The camera input uses the standard `<input type="file" accept="image/*" capture="environment">` pattern for reliable Android capture.

## Pricing source

All default prices come exclusively from the official `repair-items.csv` (108 items, ids `ig/kt/ba/as/ex`). Item ids anchor the data model.
