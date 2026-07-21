/* ==================================================================== *
 *  BUTTERMAX — smooth scroll (Lenis-style, dependency-free)
 *  Keeps the native scrollbar & accessibility: the page stays its real
 *  height and scrolls normally, but a fixed content wrapper is eased
 *  toward the scroll position with linear interpolation for inertia.
 * ==================================================================== */
(function () {
  "use strict";

  const coarse =
    window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
  const reduced =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function init() {
    const content = document.querySelector(".scroll-content");
    // On touch devices / reduced motion, native scrolling feels better.
    if (!content || coarse || reduced) {
      window.__smooth = { refresh() {} };
      return;
    }

    document.documentElement.classList.add("has-smooth");
    document.body.classList.add("has-smooth");

    let current = 0;
    let target = 0;
    const ease = 0.085;
    let rafId = null;
    let docHeight = 0;

    function setHeight() {
      docHeight = content.getBoundingClientRect().height;
      document.body.style.height = docHeight + "px";
    }

    function onScroll() {
      target = window.scrollY || window.pageYOffset || 0;
      if (!rafId) loop();
    }

    function loop() {
      current += (target - current) * ease;
      if (Math.abs(target - current) < 0.05) current = target;
      content.style.transform =
        "translate3d(0," + -current.toFixed(2) + "px,0)";

      // expose eased progress for parallax consumers
      window.__scrollY = current;
      document.dispatchEvent(
        new CustomEvent("smoothscroll", { detail: { y: current } })
      );

      if (Math.abs(target - current) > 0.05) {
        rafId = requestAnimationFrame(loop);
      } else {
        rafId = null;
      }
    }

    // Recompute height when images/fonts settle or the viewport changes.
    const ro = new ResizeObserver(setHeight);
    ro.observe(content);
    window.addEventListener("resize", setHeight);
    window.addEventListener("load", setHeight);
    window.addEventListener("scroll", onScroll, { passive: true });

    setHeight();
    onScroll();

    window.__smooth = {
      refresh: setHeight,
      scrollTo(y) {
        window.scrollTo({ top: y, behavior: "smooth" });
      },
    };
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
