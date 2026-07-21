/* ==================================================================== *
 *  BUTTERMAX — interactions
 *  Preloader · custom cursor · nav · scroll reveals · velocity marquee
 *  project hover previews · contact form · misc polish
 * ==================================================================== */
(function () {
  "use strict";

  const reduced =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const coarse =
    window.matchMedia && window.matchMedia("(pointer: coarse)").matches;

  const on = (el, ev, fn, o) => el && el.addEventListener(ev, fn, o);
  const qs = (s, r = document) => r.querySelector(s);
  const qsa = (s, r = document) => Array.from(r.querySelectorAll(s));

  /* ---------------------------------------------------------------- *
   *  Preloader
   * ---------------------------------------------------------------- */
  function preloader() {
    const el = qs(".preloader");
    if (!el) { onLoaded(); return; }
    const count = qs(".preloader__count", el);
    const bar = qs(".preloader__bar span", el);
    let n = 0;
    const dur = reduced ? 0 : 1100;
    const t0 = performance.now();

    function step(now) {
      const p = Math.min((now - t0) / dur, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      n = Math.round(eased * 100);
      if (count) count.textContent = String(n).padStart(2, "0");
      if (bar) bar.style.width = eased * 100 + "%";
      if (p < 1) {
        requestAnimationFrame(step);
      } else {
        el.classList.add("done");
        setTimeout(onLoaded, reduced ? 0 : 200);
      }
    }
    if (reduced) { el.classList.add("done"); onLoaded(); return; }
    requestAnimationFrame(step);
  }

  function onLoaded() {
    document.body.classList.add("loaded");
    // fire hero line reveal
    qsa(".hero__title.reveal-lines, .hero .reveal-lines").forEach((h) =>
      h.classList.add("in")
    );
    // nudge smooth-scroll to recompute after layout settles
    if (window.__smooth) window.__smooth.refresh();
  }

  /* ---------------------------------------------------------------- *
   *  Custom cursor
   * ---------------------------------------------------------------- */
  function cursor() {
    if (coarse) return;
    const ring = qs(".cursor");
    const dot = qs(".cursor-dot");
    if (!ring || !dot) return;

    let x = innerWidth / 2, y = innerHeight / 2;
    let rx = x, ry = y;

    on(window, "mousemove", (e) => {
      x = e.clientX; y = e.clientY;
      dot.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`;
    });

    (function raf() {
      rx += (x - rx) * 0.18;
      ry += (y - ry) * 0.18;
      ring.style.transform = `translate(${rx}px,${ry}px) translate(-50%,-50%)`;
      requestAnimationFrame(raf);
    })();

    const hoverSel = "a, button, .project, .prow, .cap, [data-cursor]";
    qsa(hoverSel).forEach((el) => {
      on(el, "mouseenter", () => ring.classList.add("is-hover"));
      on(el, "mouseleave", () => ring.classList.remove("is-hover"));
    });
    on(document, "mouseleave", () => ring.classList.add("is-hidden"));
    on(document, "mouseenter", () => ring.classList.remove("is-hidden"));
  }

  /* ---------------------------------------------------------------- *
   *  Navigation — mobile toggle, active link, hide on scroll down
   * ---------------------------------------------------------------- */
  function nav() {
    const toggle = qs(".nav__toggle");
    const links = qs(".nav__links");
    const navEl = qs(".nav");

    if (toggle && links) {
      on(toggle, "click", () => {
        const open = links.classList.toggle("open");
        toggle.classList.toggle("open", open);
        document.body.style.overflow = open ? "hidden" : "";
      });
      qsa("a", links).forEach((a) =>
        on(a, "click", () => {
          links.classList.remove("open");
          toggle.classList.remove("open");
          document.body.style.overflow = "";
        })
      );
    }

    // active link by pathname
    const path = location.pathname.split("/").pop() || "index.html";
    qsa(".nav__links a").forEach((a) => {
      const href = a.getAttribute("href");
      if (
        href === path ||
        (path === "index.html" && (href === "index.html" || href === "./"))
      ) {
        a.classList.add("active");
      }
    });

    // hide nav on scroll down, reveal on scroll up
    if (navEl) {
      let last = 0;
      const read = () => window.__scrollY || window.scrollY || 0;
      const update = () => {
        const y = read();
        if (y > last && y > 200) navEl.style.transform = "translateY(-120%)";
        else navEl.style.transform = "translateY(0)";
        last = y;
      };
      on(document, "smoothscroll", update);
      on(window, "scroll", update, { passive: true });
    }
  }

  /* ---------------------------------------------------------------- *
   *  Scroll reveals
   * ---------------------------------------------------------------- */
  function reveals() {
    const els = qsa("[data-reveal], .reveal-lines:not(.hero__title)");
    if (!("IntersectionObserver" in window) || reduced) {
      els.forEach((e) => e.classList.add("in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add("in");
            io.unobserve(en.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: "0px 0px -8% 0px" }
    );
    els.forEach((e) => io.observe(e));
  }

  /* ---------------------------------------------------------------- *
   *  Velocity marquee — base drift + scroll-speed boost
   * ---------------------------------------------------------------- */
  function marquees() {
    qsa(".marquee").forEach((m) => {
      const track = qs(".marquee__track", m);
      if (!track) return;
      // duplicate content until it comfortably overflows twice
      const original = track.innerHTML;
      track.innerHTML = original + original;
      let base = parseFloat(m.dataset.speed || "0.6");
      if (m.dataset.dir === "-1") base = -base;

      let x = 0;
      let half = track.scrollWidth / 2;
      let vel = 0;
      let lastScroll = 0;

      const readScroll = () => window.__scrollY || window.scrollY || 0;
      lastScroll = readScroll();

      on(window, "resize", () => (half = track.scrollWidth / 2));

      (function raf() {
        const s = readScroll();
        vel = (s - lastScroll) * 0.06;
        lastScroll = s;
        x -= base + Math.abs(vel) * Math.sign(base || 1);
        if (base >= 0 && -x >= half) x += half;
        if (base < 0 && x >= 0) x -= half;
        track.style.transform = `translate3d(${x}px,0,0)`;
        requestAnimationFrame(raf);
      })();
    });
  }

  /* ---------------------------------------------------------------- *
   *  Projects list — floating preview image following the cursor
   * ---------------------------------------------------------------- */
  function projectPreview() {
    const list = qs(".plist");
    if (!list || coarse) return;
    const preview = qs(".plist-preview");
    if (!preview) return;
    const img = qs("img", preview);

    let tx = 0, ty = 0, cx = 0, cy = 0, active = false;

    qsa(".prow", list).forEach((row) => {
      on(row, "mouseenter", () => {
        const src = row.dataset.img;
        if (src && img) img.src = src;
        preview.classList.add("show");
        active = true;
      });
      on(row, "mouseleave", () => {
        preview.classList.remove("show");
        active = false;
      });
    });

    on(window, "mousemove", (e) => { tx = e.clientX; ty = e.clientY; });
    (function raf() {
      cx += (tx - cx) * 0.12;
      cy += (ty - cy) * 0.12;
      if (active) preview.style.transform =
        `translate(${cx}px,${cy}px) translate(-50%,-50%) scale(1)`;
      requestAnimationFrame(raf);
    })();
  }

  /* ---------------------------------------------------------------- *
   *  Contact form (front-end only demo)
   * ---------------------------------------------------------------- */
  function contactForm() {
    const form = qs(".form");
    if (!form) return;
    on(form, "submit", (e) => {
      e.preventDefault();
      const btn = qs("button[type=submit]", form);
      if (btn) {
        btn.disabled = true;
        const label = btn.querySelector(".btn__label") || btn;
        label.textContent = "Message sent ✓";
        btn.style.background = "var(--accent)";
        btn.style.color = "#0a0a0b";
      }
      setTimeout(() => form.reset(), 400);
    });
  }

  /* ---------------------------------------------------------------- *
   *  Misc
   * ---------------------------------------------------------------- */
  function misc() {
    qsa("[data-year]").forEach((e) => (e.textContent = new Date().getFullYear()));
  }

  /* ---------------------------------------------------------------- */
  function boot() {
    cursor();
    nav();
    reveals();
    marquees();
    projectPreview();
    contactForm();
    misc();
    preloader(); // last: triggers hero reveal on finish
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
