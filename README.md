# Interactive Tree Portfolio — Devansh Sharma

A desktop-first (`>= 900px`) **Interactive Living Tree Portfolio** with a clean mobile Classic View fallback (`< 900px`), Day/Night Sun & Moon sky scenery, procedural Bezier branches, and a built-in no-backend content manager.

## Features
- **Interactive Living Tree (`100vw × 100vh`)**: Explore **Education**, **Projects**, **Skills**, **Awards & Certs**, **Clubs**, **Hobbies**, and **More** by clicking canopy limbs.
- **Procedural Branches & Leaves**: Branches fan out dynamically from `data.js` with one-word keyword tip leaves, sub-leaves, and a scrollable right-side **Branches & Skills** panel.
- **Pan & Zoom Anywhere**: Drag or scroll to pan on both the main screen and zoomed-in views, with `+` / `−` / `⌖ Center` controls.
- **Day & Night Scenery**: Sky-blue meadow with a glowing yellow **Sun** in Light Mode, transforming into a starry night sky with a **white Moon** in Dark Mode.
- **Contact Me (Roots)**: Click the glowing roots at the base of the trunk for one-click copy of Phone, LinkedIn ID, Email, and Location.
- **Built-in Content Manager**: Add, edit, or delete any item in-browser and export an updated `data.js` (or auto-save to `storage/portfolio-data.json` when running `python server.py`).

## Run Locally
```bash
# Static mode (double-click index.html) or with local auto-save storage:
python server.py
# Open http://localhost:8090
```

## Live Demo
- Deployed on Vercel: https://portfolio-three-amber-hyoafjij49.vercel.app
