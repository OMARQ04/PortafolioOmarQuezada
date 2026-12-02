# OQ — Technical Artist / Rigging Portfolio

A modular portfolio prototype built with **HTML, CSS and Vanilla JavaScript (ES modules)**. No front-end framework is used.

## Run locally

Because the site uses `fetch()` to load local JSON, run it through a local web server instead of opening the HTML file directly (file URLs are blocked by browsers for module/data fetches).

### Python
```bash
python -m http.server 8000
```
Then open: <http://localhost:8000>

### VS Code
Use the Live Server extension and open `index.html`.

## Structure
- `index.html`, `index.css`, `index.js`: landing page
- `pages/project/`: reusable project-detail page, its JS and CSS
- `components/`: UI modules (loader, navigation, cards, marquee, progress, media, transitions)
- `services/`: data-fetch layer ready to swap local JSON for an API
- `data/`: placeholder profile and project data
- `assets/`: local SVG placeholder artwork and folders for images/videos/icons/fonts
- `utils/`: helpers, scroll and animation utilities

## Recent interaction updates
- Intro now holds the OQ monogram after the loading bar completes, then animates it toward the top-left brand position before revealing the landing page.
- The navigation button opens a rounded drop-down panel with a featured Projects tile, Home, About, Contact and Social links.
- Project cards are stacked vertically (one per row) at every screen size.
- Project detail sections are arranged horizontally with snap scrolling, wheel-to-horizontal behavior, keyboard arrows (while hovering the track), and a horizontal section indicator. At the track edges, wheel scrolling returns to normal page scrolling.

## Add/edit projects
Edit `data/projects.json`. Each project needs an `id`, `title`, `category`, `thumbnail`, `theme`, and `sections`. Open a project card from the home page; the detail page reads the ID from the URL and renders the configured sections.


## Replace placeholder content
- `data/profile.json`: profile, contact, social links and hero copy
- `data/projects.json`: projects, section content, tools and colors
- `assets/images/`: replace SVG placeholders with your real previews/renders
- `assets/videos/`: add optimized video previews and update their paths in the JSON

The current email and social URLs are examples; replace them before publishing.


## Future API integration
Services currently load local JSON via `fetch()`. Replace URLs in `services/projectService.js` and `services/profileService.js` with API endpoints. UI components should not need to be rewritten when the data source changes.


## Accessibility and performance
The project includes reduced-motion CSS, keyboard-focusable project cards, lazy-loaded project thumbnails, and native video controls. Consider optimizing your media and checking contrast before deployment.
