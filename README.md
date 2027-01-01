# Interactive Tree Portfolio — Devansh Sharma

A desktop-first (`>= 900px`) **Interactive Living Tree Portfolio** with a responsive **Classic View** fallback (`< 900px` and manual toggle), Day/Night Sun & Moon sky scenery, smart collision-free procedural Bezier branches, live GitHub integration, and a built-in no-backend content manager.

## Live Demo & Repository
- **Live Site (Vercel Production)**: https://portfolio-three-amber-hyoafjij49.vercel.app
- **GitHub Repository**: https://github.com/Shadow-18-creator/interactive-tree-portfolio

## Features
- **Interactive Living Tree (`100vw × 100vh`)**: Explore **Education**, **Projects**, **Skills**, **Awards & Certs**, **Clubs**, **Hobbies**, and **More** by clicking canopy limbs.
- **Smart Collision-Free Branch & Leaf Layout (`computeSmartBranchLayout`)**: Branches scale dynamically based on leaf count and run a 2D bounding-box collision resolver across branches, tip leaves, and canopy pills so labels remain readable without overlapping.
- **Pan, Zoom & Stage Resize**: Drag or scroll to pan on both the main screen and zoomed-in views, with `+` / `−` / `⌖ Center` controls and responsive viewport handling across desktop, tablet, and mobile.
- **Live GitHub Sync**: Fetches real-time GitHub profile and repository data for `Shadow-18-creator`.
- **Global Search (`Ctrl+K`)**: Instant search across all 7 portfolio domains.
- **Day & Night Scenery**: Sky-blue meadow with a glowing yellow **Sun** hero card in Light Mode, transforming into a starry night sky with a **white Moon** in Dark Mode.
- **Contact Me (Roots)**: Click the glowing roots at the base of the trunk for one-click copy of Phone, LinkedIn ID, Email, and Location.
- **Built-in Content Manager**: Add, edit, or delete any item in-browser and export an updated `data.js` (or auto-save to `storage/portfolio-data.json` when running `python server.py`).
- **SEO Ready**: Includes `robots.txt`, `sitemap.xml`, meta tags, Open Graph metadata, and JSON-LD structured data.

## Project Structure
```text
portfolio/
├── index.html                 # Main application shell & SEO metadata
├── styles.css                 # Day/Night themes, tree stage, HUD, & responsive styles
├── core.js                    # Domain normalization, smart branch layout, & search helpers
├── app.js                     # Tree renderer, pan/zoom controller, modals, & GitHub sync
├── data.js                    # Static portfolio dataset
├── storage/portfolio-data.json# JSON data store synced with data.js
├── server.py                  # Optional local dev server with JSON auto-save
├── robots.txt                 # Search engine crawl rules
├── sitemap.xml                # Sitemap for production URL
└── tests/portfolio.test.js    # Node.js unit test suite
```

## Run Locally
```bash
# Static mode (open index.html directly) or with local auto-save storage:
python server.py
# Open http://localhost:8090
```

## Verification & Test Results
Run the syntax checks and unit test suite:
```bash
node --check core.js
node --check app.js
npm test
```

Latest test run (`node --test tests/*.test.js`): **12/12 passing** (0 failed, 0 skipped):
- `esc() safely escapes HTML special characters`
- `safeUrl() allows safe protocols & relative assets while blocking unsafe schemes`
- `splitCsv() trims and filters empty values`
- `getLeafKeyword() extracts concise one-word labels per domain`
- `quadBezierPoint() & createTaperedBoughPath() return valid geometry`
- `getTreeDomains() normalizes all 7 portfolio domains with full data`
- `filterSearchItems() matches across domains for Ctrl+K search`
- `portfolio-data.json, data.js, and static assets are in sync and exist on disk`
- `HTML & CSS include responsive breakpoints, resize controls, and Tree/Classic dual-mode hooks`
- `computeSmartBranchLayout() adapts branch length to leaf count without overlapping pills`
- `computeSmartBranchLayout() prevents cross-branch pill overlaps in Clubs and Skills`
- `SEO assets (robots.txt, sitemap.xml, meta tags, Open Graph, JSON-LD) are present`
