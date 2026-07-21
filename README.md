# Buttermax — design recreation

A high-fidelity, dependency-free **recreation** of the look and feel of
[buttermax.net](https://buttermax.net), built as a front-end study.

> **Honest disclaimer**
> This is **not a 1:1 copy** of the original site, and it is **not affiliated
> with Buttermax or Active Theory**. The original is an Awwwards-winning
> WebGL experience whose exact source, fonts, imagery and custom shaders are
> proprietary (and were not accessible from the build environment). This
> project reinterprets the *architecture, aesthetic and interaction language*
> using original code and placeholder assets. Use it for learning, not as a
> replacement for the real thing.

## What's inside

- **Four pages** — Home, Projects, Profile, Contact — with shared nav/footer.
- **Real WebGL shader** — a raw-WebGL (no Three.js) fragment shader that
  renders a flowing "buttery" liquid field with fbm domain-warping and mouse
  interaction, used as the hero background.
- **Custom smooth scrolling** — a Lenis-style inertia scroller that keeps the
  native scrollbar and accessibility intact.
- **Interactions** — custom cursor, animated preloader, scroll reveals,
  velocity-reactive marquees, and a cursor-following project preview.
- **Zero dependencies / no build step** — plain HTML, CSS and JS. Nothing is
  loaded from a CDN, so it runs fully offline.

## Run it

It's a static site — open `index.html` directly, or serve the folder:

```bash
# any static server works, e.g.
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Structure

```
.
├── index.html            # Home — hero + signature liquid shader
├── projects.html         # Project list with hover previews
├── profile.html          # Studio / about
├── contact.html          # Contact form + details
├── css/
│   ├── reset.css
│   └── style.css         # theme, layout, components
├── js/
│   ├── webgl.js          # raw-WebGL liquid shader
│   ├── smooth-scroll.js  # inertia smooth scroll
│   └── main.js           # cursor, preloader, reveals, marquee, forms
└── assets/
    ├── favicon.svg
    └── img/              # generated gradient placeholders (SVG)
```

## Notes

- The contact form is front-end only (no backend); submitting shows a
  confirmation state and resets.
- Motion respects `prefers-reduced-motion`; the shader renders a single
  static frame and reveals resolve instantly for those users.
- Touch/coarse-pointer devices fall back to native scrolling and hide the
  custom cursor.
```
