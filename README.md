# Sushrut KM: personal website

A static personal website for Sushrut KM, a developer turned marketer.
Head of Growth & Content at Devable.ai.

## Stack

- Plain HTML, CSS, and vanilla JavaScript (no build step)
- Metric-first, image-led design: Hanken Grotesk + JetBrains Mono, light pages with a dark "work stage", green signal accent
- Animated isometric dot-matrix card art rendered on canvas (`cards.js`), paused offscreen and static under reduced motion

## Structure

- `index.html`: home (hero, selected work, talks, results, writing)
- `about.html`, `projects.html`, `writing.html`, `kind-words.html`, `toolkit.html`, `reading.html`: subpages
- `v2.css`: design tokens, nav, footer and homepage styles (shared by every page)
- `pages.css`: subpage components (timeline, project grid, testimonials, lists, chips)
- `cards.js`: canvas scenes for work, writing and project cards (`data-scene="..."`)
- `script.js`: subpage nav, scroll reveal, contact modal, local time, copy email

## Run locally

Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```
