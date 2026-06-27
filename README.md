<div align="center">

<img src="assets/logo.png" alt="Spark Estimator logo" width="180" />

# ⚡ Spark Estimator

### 📱 A mobile first, offline ready repair cost estimator PWA

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![PWA](https://img.shields.io/badge/PWA-5A0FC8?style=for-the-badge&logo=pwa&logoColor=white)
![Offline](https://img.shields.io/badge/Works%20Offline-00C853?style=for-the-badge&logo=serviceworker&logoColor=white)

[![Live Demo](https://img.shields.io/badge/🚀%20Live%20Demo-Open%20App-FF6D00?style=for-the-badge)](https://karthik016996148.github.io/spark-estimator/)
[![GitHub](https://img.shields.io/badge/⭐%20Source-GitHub-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/Karthik016996148/spark-estimator)

</div>

---

## ✨ What is it?

🏚️ Spark Estimator helps the Spark Homes acquisition team price a property **right on a phone**, while walking through the house.

Agents move room by room 🚶, tap the repairs that are needed ✅, punch in quantities 🔢, snap photos 📸, and watch the **running total update live** 💰. One tap exports a tidy ZIP with an Excel breakdown and every photo 📦.

> 🛠️ Built completely from scratch with vanilla **JavaScript**, **HTML**, and **CSS**. No build step. No framework. No backend required.

---

## 📸 Screenshots

<div align="center">

| 🏠 Room checklist | 📝 Line items + live total | 🧮 Deal Analyzer |
| :---: | :---: | :---: |
| <img src="assets/screenshots/rooms.png" alt="Room-by-room checklist" width="240" /> | <img src="assets/screenshots/items.png" alt="Line items with live total" width="240" /> | <img src="assets/screenshots/deal.png" alt="Deal Analyzer" width="240" /> |

</div>

---

## 🚀 Use the app

👉 **Just open the live app, no install needed:** [karthik016996148.github.io/spark-estimator](https://karthik016996148.github.io/spark-estimator/)

📲 On a phone, open that link and use the browser **Add to Home Screen** option to install it as a standalone app. After the first load it runs **fully offline**. 🔌

---

## 🧑‍💻 Run it locally (no server, no dependencies)

The app is plain static files with **no build step and no install**. The fastest way:

1. ⬇️ Download / clone the repo.
2. 🖱️ **Double-click `index.html`** — it opens straight from disk (`file://`) and the full estimator works (rooms, items, totals, search, Quick Measure, Deal Analyzer, Excel/ZIP export, PDF, backup).

> ℹ️ The only features that need the page to be **served over HTTP** are the PWA extras — offline caching, "Add to Home Screen" install, and the service worker. To enable those locally:

```bash
# from the project folder
python -m http.server 5173
# then open http://localhost:5173 on your phone or desktop
```

🌐 Any static host works too (GitHub Pages, Netlify, Vercel, and friends).

---

## 🎯 Features

| 🌟 Feature | 💬 What it does |
| :--- | :--- |
| 🏘️ **Projects** | Create, name, switch, and delete multiple properties. Each one keeps its own rooms, selections, quantities, price overrides, deal numbers, and photos. |
| 🚪 **Adjustable rooms** | 7 room types (Exterior, Interior, Kitchen, Living, Bedroom, Bathroom, Systems & Structure). Add or remove rooms freely, and multi rooms auto label like `Bathroom 1`, `Bedroom 2`. |
| 📋 **108 line items** | Organized in collapsible repair groups. Every item shows name, unit, quantity, unit cost, and a live line total. |
| 🚫 **No Action Needed** | A per group toggle so a group can be explicitly marked as reviewed. |
| 💲 **Smart pricing** | Per project unit cost overrides, a global standard pricing editor, plus add or delete custom items. |
| 🔎 **Instant search** | Tap the magnifier, type, and jump straight to any item. It opens the right room, expands the group, checks the item, and focuses the quantity field. |
| 📐 **Quick Measure** | Enter a room L × W and it computes the area and one tap fills the quantity for every square foot item (flooring, paint, drywall, and more). |
| 📊 **Progress tracker** | A live progress bar counted per group across every room. |
| 📸 **Photos + OCR** | Capture from the camera, view thumbnails, and read equipment serial numbers with optional OCR. |
| 📦 **One tap export** | Produces a ZIP with a styled `.xlsx` (grouped by room, subtotals, grand total) and a `photos/` folder. |
| 🧮 **Deal Analyzer** | The creative add on. Enter ARV and costs to get profit, ROI, margin, the 70% rule max offer, and a Go / Caution / No Go verdict. |
| 🧾 **PDF / print** | One tap builds a clean one page estimate (grouped by room, with the deal snapshot) ready to print or save as PDF. |
| 💾 **Backup & Restore** | Export every project, price, and photo to a single `.json` file, then restore it on any device. Your safety net against a cleared browser. |
| ⚡ **PWA + offline** | Installable, standalone display, and a service worker that caches the app shell and export libraries. |
| 🔄 **Safe updates** | New deploys roll out automatically and a gentle "Refresh" banner appears when a fresh version is ready. |

---

## 🧱 Architecture

```text
📄 index.html        App shell plus overlay and sheet host
🎨 css/styles.css    Mobile first styling
🗂️ js/data.js        Default catalog (108 items), groups, room templates
💾 js/store.js       Persistence: localStorage + IndexedDB, pricing resolution
🧠 js/app.js         Rendering, events, calculations, photos, OCR, export, deal analyzer
🔌 sw.js             Service worker (offline first cache)
📱 manifest.json     PWA manifest
🖼️ assets/, icons/   Spark logo plus generated app icons
```

### 🧩 Data model notes

* 🔑 Selection state is keyed per **room instance** (`<roomId>::<itemId>`), so the same item can live in Interior, Bedroom, and Living rooms without collisions.
* 💽 App state and the global catalog live in `localStorage`. Photos are downscaled to JPEG and stored as blobs in **IndexedDB**, so they never blow the small `localStorage` quota.
* ⚡ First paint never waits on IndexedDB. Thumbnails hydrate in the background.
* 🏷️ Effective unit cost resolves as: per project override ➡️ global override ➡️ catalog default.

---

## 📚 Libraries (all via CDN, cached for offline)

| 📦 Library | 🎁 Purpose |
| :--- | :--- |
| [SheetJS / xlsx&#8203;-js&#8203;-style](https://github.com/gitbrent/xlsx-js-style) | 📗 Styled Excel generation |
| [JSZip](https://stuk.github.io/jszip/) | 🤐 Bundles the spreadsheet and photos into a ZIP |
| [Tesseract.js](https://github.com/naptha/tesseract.js) | 🔠 Lazy loaded only when reading a serial number |

---

## 🌍 Browser support

✅ Tested in Chromium, and targets **Chrome for Android** and **Safari for iOS**.

📷 The camera uses the standard `<input type="file" accept="image/*" capture="environment">` pattern for reliable Android capture.

---

## 💵 Pricing source

📑 All default prices come exclusively from the official `repair-items.csv` (108 items, ids `ig / kt / ba / as / ex`). Item ids anchor the entire data model.

---

<div align="center">

<img src="icons/icon-192.png" alt="App icon" width="84" />

### ⚡ Made for fast, reliable, real world walkthroughs ⚡

[![Open the app](https://img.shields.io/badge/👉%20Try%20it%20now-karthik016996148.github.io%2Fspark--estimator-FF6D00?style=for-the-badge)](https://karthik016996148.github.io/spark-estimator/)

</div>
