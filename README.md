# Wilderist Entertainment website

Static site (no build step): `index.html`, `styles.css`, `cave.js`, `games.js`, `assets/`.
Games are listed in `games.js`. See `CLAUDE.md` for how the 3D cave scene works.

Run locally: `python -m http.server 8080` in this folder, then open http://localhost:8080.

Publishing: every push to `master` deploys to GitHub Pages (`.github/workflows/deploy.yml`).
The previous React version of the site is saved under the git tag `july-2026`.
