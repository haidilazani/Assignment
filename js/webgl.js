/* ==================================================================== *
 *  BUTTERMAX — WebGL liquid shader
 *  Raw WebGL (no libraries). Renders a flowing "buttery" liquid field
 *  with fractal-Brownian-motion domain warping and mouse interaction.
 *  Falls back to a static CSS gradient if WebGL is unavailable.
 * ==================================================================== */
(function () {
  "use strict";

  const VERT = `
    attribute vec2 a_pos;
    void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }
  `;

  const FRAG = `
    precision highp float;
    uniform vec2  u_res;
    uniform float u_time;
    uniform vec2  u_mouse;    // pixels
    uniform float u_mouseOn;  // 0..1 smoothed presence

    float hash(vec2 p){
      p = fract(p * vec2(123.34, 345.45));
      p += dot(p, p + 34.345);
      return fract(p.x * p.y);
    }
    float noise(vec2 p){
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      float a = hash(i);
      float b = hash(i + vec2(1.0, 0.0));
      float c = hash(i + vec2(0.0, 1.0));
      float d = hash(i + vec2(1.0, 1.0));
      return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
    }
    float fbm(vec2 p){
      float v = 0.0;
      float a = 0.5;
      mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
      for (int i = 0; i < 6; i++){
        v += a * noise(p);
        p = m * p;
        a *= 0.5;
      }
      return v;
    }
    void main(){
      vec2 uv = gl_FragCoord.xy / u_res.xy;
      float aspect = u_res.x / u_res.y;

      vec2 p = uv;
      p.x *= aspect;
      p *= 2.4;
      float t = u_time * 0.055;

      vec2 m = u_mouse / u_res.xy;
      m.x *= aspect;
      m *= 2.4;
      float md = distance(p, m);
      float mInf = u_mouseOn * exp(-md * 1.7) * 0.9;

      // domain warp for a liquid, folding motion
      vec2 q = vec2(fbm(p + t), fbm(p + vec2(5.2, 1.3) - t));
      vec2 r = vec2(
        fbm(p + 1.8 * q + vec2(1.7, 9.2) + 0.15 * t),
        fbm(p + 1.8 * q + vec2(8.3, 2.8) - 0.12 * t)
      );
      float f = fbm(p + 1.9 * r + mInf * 2.0) + mInf * 0.6;

      // buttery palette
      vec3 bg    = vec3(0.035, 0.035, 0.042);
      vec3 deep  = vec3(0.42, 0.26, 0.05);
      vec3 gold  = vec3(0.96, 0.77, 0.32);
      vec3 cream = vec3(1.0, 0.92, 0.72);

      vec3 col = bg;
      col = mix(col, deep,  smoothstep(0.34, 0.62, f));
      col = mix(col, gold,  smoothstep(0.55, 0.82, f));
      col = mix(col, cream, smoothstep(0.78, 0.96, f));

      // faint metallic banding
      col += 0.035 * sin(f * 38.0 + t * 3.0) * vec3(0.9, 0.7, 0.3);

      // vignette to keep edges dark & text legible
      float vig = smoothstep(1.3, 0.2, length(uv - 0.5));
      col *= 0.5 + 0.5 * vig;

      gl_FragColor = vec4(col, 1.0);
    }
  `;

  function compile(gl, type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      console.warn("[ButterGL] shader error:", gl.getShaderInfoLog(s));
      gl.deleteShader(s);
      return null;
    }
    return s;
  }

  function ButterGL(canvas) {
    const gl =
      canvas.getContext("webgl", { antialias: false, alpha: false }) ||
      canvas.getContext("experimental-webgl");
    if (!gl) return fallback(canvas);

    const vs = compile(gl, gl.VERTEX_SHADER, VERT);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return fallback(canvas);

    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return fallback(canvas);
    gl.useProgram(prog);

    // fullscreen triangle
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      gl.STATIC_DRAW
    );
    const loc = gl.getAttribLocation(prog, "a_pos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(prog, "u_res");
    const uTime = gl.getUniformLocation(prog, "u_time");
    const uMouse = gl.getUniformLocation(prog, "u_mouse");
    const uMouseOn = gl.getUniformLocation(prog, "u_mouseOn");

    const reduced =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let W = 0, H = 0;
    const DPR = Math.min(window.devicePixelRatio || 1, 1.75);

    function resize() {
      const r = canvas.getBoundingClientRect();
      W = Math.max(1, Math.floor(r.width * DPR));
      H = Math.max(1, Math.floor(r.height * DPR));
      canvas.width = W;
      canvas.height = H;
      gl.viewport(0, 0, W, H);
    }

    const mouse = { x: 0, y: 0, tx: 0, ty: 0, on: 0, ton: 0 };
    function pointer(e) {
      const r = canvas.getBoundingClientRect();
      const cx = (e.touches ? e.touches[0].clientX : e.clientX) - r.left;
      const cy = (e.touches ? e.touches[0].clientY : e.clientY) - r.top;
      mouse.tx = cx * DPR;
      mouse.ty = (r.height - cy) * DPR; // flip Y for gl_FragCoord
      mouse.ton = 1;
    }
    window.addEventListener("mousemove", pointer, { passive: true });
    window.addEventListener("touchmove", pointer, { passive: true });
    window.addEventListener("mouseout", () => (mouse.ton = 0));

    let raf = null;
    let running = false;
    const start = performance.now();

    function frame(now) {
      const t = (now - start) / 1000;
      // ease the mouse for a gooey lag
      mouse.x += (mouse.tx - mouse.x) * 0.08;
      mouse.y += (mouse.ty - mouse.y) * 0.08;
      mouse.on += (mouse.ton - mouse.on) * 0.05;

      gl.uniform2f(uRes, W, H);
      gl.uniform1f(uTime, reduced ? 8.0 : t);
      gl.uniform2f(uMouse, mouse.x, mouse.y);
      gl.uniform1f(uMouseOn, mouse.on);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      if (reduced) { running = false; return; } // one static frame
      raf = requestAnimationFrame(frame);
    }

    function play() {
      if (running || reduced) {
        if (reduced) frame(performance.now());
        return;
      }
      running = true;
      raf = requestAnimationFrame(frame);
    }
    function pause() {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      raf = null;
    }

    window.addEventListener("resize", resize);
    resize();

    // pause when hero scrolls out of view (perf)
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(
        (entries) => {
          entries.forEach((en) => (en.isIntersecting ? play() : pause()));
        },
        { threshold: 0.01 }
      ).observe(canvas);
    }
    document.addEventListener("visibilitychange", () =>
      document.hidden ? pause() : play()
    );

    play();
    return { play, pause, resize };
  }

  function fallback(canvas) {
    const el = canvas.parentElement || canvas;
    el.style.background =
      "radial-gradient(120% 90% at 30% 25%, #d99b2a 0%, #7a4a10 35%, #0a0a0b 75%)";
    canvas.style.display = "none";
    return null;
  }

  function boot() {
    document.querySelectorAll("[data-webgl]").forEach((el) => {
      let canvas = el.querySelector("canvas");
      if (!canvas) {
        canvas = document.createElement("canvas");
        el.appendChild(canvas);
      }
      ButterGL(canvas);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }

  window.ButterGL = ButterGL;
})();
