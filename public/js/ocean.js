(() => {
  const canvas = document.querySelector(".mj-ocean-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const toggle = document.querySelector(".mj-ocean-toggle");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let paused = motion.matches, w = 0, h = 0, time = 0, last = 0, frame = 0;
  let seed = 5417;
  function random() {
    seed = seed * 16807 % 2147483647;
    return (seed - 1) / 2147483646;
  }
  const spray = Array.from({length: 180}, () => ({
    vx: (random() - .5) * 2, vy: .45 + random() * .8,
    life: .7 + random() * .6, char: ".:;+*"[Math.floor(random() * 5)]
  }));
  const stars = Array.from({length: 260}, () => ({
    x: random(), y: random(), phase: random() * 6.28
  }));
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  function resize() {
    const rect = canvas.getBoundingClientRect();
    w = rect.width; h = rect.height;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }
  function draw() {
    if (!w || !h) return;
    ctx.clearRect(0, 0, w, h);
    const cell = clamp(w / 145, 6, 11);
    const row = cell * 1.12;
    ctx.font = "600 " + cell + "px Consolas, ui-monospace, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    function char(c, x, y, color, alpha) {
      ctx.globalAlpha = clamp(alpha, 0, 1);
      ctx.fillStyle = color;
      ctx.fillText(c, x, y);
    }
    const sea = h * .61;
    // A continuous field of visible terminal characters.
    for (let y = row; y < h; y += row) {
      for (let x = cell; x < w; x += cell * 1.15) {
        const wave = Math.sin(x * .021 + y * .031 - time * .7)
          + Math.cos(x * .012 - y * .043 + time * .4);
        const depth = y / h;
        const c = wave > 1.45 ? ":" : wave > .3 ? "." : "·";
        char(c, x, y, "#36c9df", .045 + Math.max(0, wave) * .085
          + (depth > .6 ? .025 : 0));
      }
    }
    for (const p of stars) {
      char("+", p.x * w, p.y * sea, "#9cf9ff",
        .12 + .16 * (1 + Math.sin(time + p.phase)) / 2);
    }
    const phase = paused && motion.matches ? .43 : (time / 7.5) % 1;
    // The entire body stays underwater at the loop boundary.
    // A ballistic arc gives the leap a continuous rise and fall.
    const arc = 4 * phase * (1 - phase);
    const centerX = w * (.84 - .68 * phase);
    const centerY = sea + h * .51 - h * .88 * arc;
    const scale = Math.min(w * .68 / 2.85, h * .34);
    const pitch = .82 * Math.cos(Math.PI * phase)
      + .20 * Math.sin(2 * Math.PI * phase) * arc;
    // Rotate 270 degrees in the air, easing at both ends.
    const rollProgress = clamp((phase - .17) / .66, 0, 1);
    const rollEase = rollProgress ** 3 * (10 + rollProgress * (-15 + 6 * rollProgress));
    const roll = 1.5 * Math.PI * rollEase;
    const yaw = .42 + .16 * Math.sin(Math.PI * 2 * phase);
    const grid = new Map();
    const dx = cell * 1.15;
    function point(x, y, z, light) {
      const ry = y * Math.cos(roll) - z * Math.sin(roll);
      const rz = y * Math.sin(roll) + z * Math.cos(roll);
      const px = x * Math.cos(yaw) + rz * Math.sin(yaw);
      const pz = rz * Math.cos(yaw) - x * Math.sin(yaw);
      const sx = centerX + (px * Math.cos(pitch) - ry * Math.sin(pitch)) * scale;
      const sy = centerY + (px * Math.sin(pitch) + ry * Math.cos(pitch)) * scale;
      if (sy > sea + Math.sin(sx * .018 + time) * 5) return;
      const ix = Math.round(sx / dx), iy = Math.round(sy / row);
      const key = ix + "," + iy;
      const old = grid.get(key);
      if (!old || pz > old.z) grid.set(key, {x: ix * dx, y: iy * row, z: pz, l: light});
    }
    // Surface samples form the head, body and tapered tail stock.
    for (let i = 0; i <= 155; i++) {
      const u = i / 155;
      const x = -1.3 + 2.25 * u;
      const r = Math.pow(Math.sin(Math.PI * u), .53) * (.58 - .43 * u);
      const bend = .13 * u * u * u * Math.sin(time * 3 - u * 3);
      for (let j = 0; j < 64; j++) {
        const a = j / 64 * Math.PI * 2;
        const y = r * Math.cos(a) + bend;
        const z = r * .88 * Math.sin(a);
        const grooves = Math.cos(a * 13) > .45 && y > 0 && u < .65;
        point(x, y, z, .52 + .22 * Math.sin(a) - .18 * Math.cos(a) - (grooves ? .28 : 0));
      }
    }
    for (const side of [-1, 1]) {
      for (let i = 0; i <= 40; i++) {
        const u = i / 40;
        for (let j = 0; j <= 15; j++) {
          const v = j / 15 - .5;
          point(.86 + .4 * u + v * .34 * Math.sin(Math.PI * u),
            .13 * Math.sin(time * 3 - 3) + .035 * Math.sin(Math.PI * u),
            side * .68 * u, .74);
          point(-.5 + .48 * u + v * .30 * Math.sin(Math.PI * u),
            .08 + .59 * u, side * (.24 + .53 * u), .68);
        }
      }
    }
    for (const p of grid.values()) {
      const l = clamp(p.l + p.z * .18, .05, 1);
      const c = l > .79 ? "#" : l > .65 ? "%" : l > .49 ? "=" : l > .32 ? ":" : ".";
      char(c, p.x, p.y, l > .68 ? "#b6fff0" : "#32dce9", .52 + l * .48);
    }
    // Water surface and foreground ripples cover the submerged portion.
    const water = ctx.createLinearGradient(0, sea, 0, h);
    water.addColorStop(0, "#07334b");
    water.addColorStop(1, "#020b18");
    ctx.globalAlpha = .92;
    ctx.fillStyle = water;
    ctx.fillRect(0, sea + 5, w, h - sea);
    for (let r = 0; r < Math.ceil((h - sea) / row); r++) {
      for (let x = 0; x < w; x += dx) {
        const y = sea + r * row + Math.sin(x * .025 + time * 1.8 + r * .3) * (4 + r * .15);
        const wave = Math.sin(x * .04 - time * 2 + r * .8);
        char(wave > .55 ? "~" : wave > -.25 ? "=" : ".", x, y,
          "#45d8ee", (1 - r * row / (h - sea)) * (wave > .55 ? .55 : .22));
      }
    }
    // Splash bursts at takeoff and landing, with ballistic droplets.
    for (const impact of [.09, .90]) {
      const age = (phase - impact) * 7.5;
      if (age < 0 || age > 1.35) continue;
      const origin = w * (.84 - .68 * impact);
      for (const s of spray) {
        const a = age / s.life;
        const y = sea - (s.vy * a - 1.05 * a * a) * h * .18;
        if (y > sea) continue;
        char(s.char, origin + s.vx * a * w * .17, y, "#a2fff1",
          (1 - age / 1.35) * .85);
      }
    }
    ctx.globalAlpha = 1;
  }
  function tick(now) {
    if (paused || document.hidden) { frame = 0; last = 0; return; }
    if (!last) last = now;
    if (now - last >= 32) {
      time += Math.min((now - last) / 1000, .1);
      last = now;
      draw();
    }
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    if (toggle) {
      toggle.textContent = paused ? "▶ PLAY" : "Ⅱ PAUSE";
      toggle.setAttribute("aria-label", paused ? "播放動畫" : "暫停動畫");
    }
    if (frame) cancelAnimationFrame(frame);
    frame = 0; last = 0;
    if (!paused && !document.hidden) frame = requestAnimationFrame(tick);
    else draw();
  }
  toggle?.addEventListener("click", () => { paused = !paused; sync(); });
  motion.addEventListener("change", () => { paused = motion.matches; sync(); });
  document.addEventListener("visibilitychange", sync);
  if ("ResizeObserver" in window) new ResizeObserver(resize).observe(canvas);
  else window.addEventListener("resize", resize);
  resize();
  sync();
})();
