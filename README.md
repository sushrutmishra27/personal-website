# Sushrut KM · Personal Website

A static personal website for Sushrut KM, a developer turned marketer and
Head of Growth & Content at Devable.ai.

## Stack

- Plain HTML, CSS, and vanilla JavaScript. No build step, no dependencies.
- Paper and ink palette with one green signal colour, and dark dot-matrix stages.
- Every illustration is drawn live on `<canvas>` by `cards.js`.

## Structure

- `index.html` · home
- `projects.html` · work
- `writing.html` · writing
- `about.html` · about
- `kind-words.html` · testimonials
- `toolkit.html` · skills and toolkit
- `reading.html` · reading list
- `v2.css` · shared styles
- `site.js` · shared behaviour (nav, scroll reveal, copy email, local time, writing filter)
- `cards.js` · canvas scenes (hero range, work cards, writing thumbnails)
- `assets/` · images

To add a scene, register a function on `scenes` in `cards.js` and put
`<div class="scene" data-scene="name"><canvas></canvas></div>` in the page.

## Run locally

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```
