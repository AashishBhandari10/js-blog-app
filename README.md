# Simple JS Blog (Vanilla JavaScript)

A lightweight, single-file front‑end blog that runs locally in your browser. Posts are saved in **localStorage**, so no database or server is required.

## Features
- Create, read, update, delete (CRUD) posts
- Tags and search
- Light/Dark theme toggle
- Export/Import posts as JSON
- Minimal formatting: `*bold*` and `_italic_`

> Tip: For the best experience, use a modern browser (Chrome, Edge, Firefox).

## Optional: Run a local server (VS Code Live Server)
If your browser blocks local file access, you can:
- Install **VS Code** + the **Live Server** extension.
- Right‑click `index.html` > **Open with Live Server**.

## Files
- `index.html` – markup + modals
- `styles.css` – clean, responsive design
- `app.js` – all blog logic (localStorage)
- `posts-export.json` – created when you export

## Data Location
Posts are stored under `localStorage` key: `jsBlogPosts_v1` in your browser profile.

## License
MIT – Use freely for learning and portfolios.
