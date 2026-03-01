# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Vanilla JS vinyl record music player. No build step, no dependencies, no package manager. Open `index.html` directly in a browser to run.

## Architecture

Three files, no modules:

- **`index.html`** — Static markup. The turntable, tonearm (inline SVG), controls panel, and playlist are all hardcoded. JS hooks into elements via `id`.
- **`style.css`** — Flat CSS, no preprocessor. Animations use `@keyframes`. The tonearm uses two layers: `.tonearm-assembly` (position, rotated by JS) wraps `.tonearm-needle` (wobble, animated by CSS). These must not be merged or the JS transform and CSS animation will conflict.
- **`app.js`** — Single `state` object holds everything (`audio`, `playlist`, `currentIndex`, etc.). All logic is plain functions, no classes. Entry point is `init()`, called on `DOMContentLoaded`.

### Key patterns

**Tonearm rotation**: JS sets `transform: rotate(Xdeg)` on `.tonearm-assembly` directly (no CSS transition during `timeupdate`). The pivot origin (`transform-origin: 18px 14px`) matches the SVG circle center — do not change without updating both. Constants `ARM_REST`, `ARM_START`, `ARM_END` control the sweep.

**Audio sources**: Demo tracks must use `archive.org` URLs, not Wikimedia Commons. Wikimedia blocks requests from `file://` origins (CORS). Archive.org does not.

**Vinyl label counter-rotation**: `.vinyl-label-content` spins in reverse at the same speed as the record so the text stays readable while playing.

**Progress bar drag**: Uses a `isDraggingProgress` flag on `state` to suppress `updateTonearm()` during drag (avoids jitter). Mouse and touch events are both handled.
