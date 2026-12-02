// Letterbloom-style animated poppy garden for the top-left Loopelle wordmark
(() => {
  const canvas = document.getElementById('logoCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = 176, H = 56;
  const WORD = 'Loopelle';
  const PAL = {
    bg: '#ffffff',
    flower: '#D9532F',
    stem: '#5E6B4E',
    line: '#FFD3C2',
    type: '#2478b5',
    core: '#1E1B18',
  };

  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function mulberry32(a) {
    return function () {
      let t = (a += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const hash = (id, f) => {
    let h = (id * 374761393 + f * 668265263) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const easeOut = t => 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);
  const spring = (t, d = 7, f = 15) => (t <= 0 ? 0 : 1 - Math.exp(-d * t) * Math.cos(f * t));
  const smoothstep = x => { const c = Math.max(0, Math.min(1, x)); return c * c * (3 - 2 * c); };

  const widthCache = new Map();
  function measureChar(ch) {
    if (widthCache.has(ch)) return widthCache.get(ch);
    ctx.font = '600 100px "Playfair Display", Georgia, serif';
    const w = (ctx.measureText(ch).width / 100) * (ch === ' ' ? 1.4 : 1);
    widthCache.set(ch, w);
    return w;
  }

  let letters = [];
  let S = 26;
  let pointer = null;

  function buildVine(rng, bx, by, dir, len, curv, addCurl) {
    const steps = 36;
    const stepLen = len / steps;
    const amp = (0.35 + rng() * 0.45) * curv;
    const waves = 1 + rng() * 1.6;
    const phase = rng() * Math.PI * 2;
    const bend = (rng() - 0.5) * 1.1;
    const pts = [{ x: bx, y: by }];
    let x = bx, y = by, a = dir;
    for (let i = 1; i <= steps; i++) {
      const u = i / steps;
      a = dir + bend * u + amp * Math.sin(u * Math.PI * waves + phase) * Math.min(1, 3 * u);
      x += Math.cos(a) * stepLen;
      y += Math.sin(a) * stepLen;
      pts.push({ x, y });
    }
    if (addCurl) {
      const side = rng() < 0.5 ? 1 : -1;
      const r0 = 0.05 + rng() * 0.05;
      for (let i = 1; i <= 12; i++) {
        const u = i / 12;
        const ang = a + side * u * Math.PI * 3.1;
        const r = r0 * (1 - 0.5 * u);
        x += Math.cos(ang) * (r * 0.45);
        y += Math.sin(ang) * (r * 0.45);
        pts.push({ x, y });
      }
    }
    return { pts, endAngle: a };
  }

  function makeTip(rng, wordPoppy, forced, pt, angle, delay, layer, isBranch) {
    const kind = forced || (rng() < wordPoppy ? 'poppy' : rng() < 0.45 ? 'pod' : rng() < 0.15 ? 'leaf' : 'curl');
    if (kind === 'curl') return null;
    if (kind === 'pod') {
      return { kind: 'pod', x: pt.x, y: pt.y, angle, size: 0.12 + rng() * 0.05, delay, layer, id: Math.floor(rng() * 1e6) };
    }
    if (kind === 'leaf') {
      return { kind: 'leaf', x: pt.x, y: pt.y, angle, len: 0.16 + rng() * 0.14, delay, layer, bend: (rng() - 0.5) * 0.5, id: Math.floor(rng() * 1e6) };
    }
    const R = (0.18 + rng() * 0.14) * (isBranch ? 0.75 : 1);
    const overBody = pt.y > -0.78 && pt.y < 0.05;
    const pLayer = overBody ? (rng() < 0.75 ? 0 : 1) : (rng() < 0.65 ? 1 : 0);
    return {
      kind: 'poppy', x: pt.x, y: pt.y, R, rot: (rng() - 0.5) * 0.9,
      p1: rng() * 6.28, p2: rng() * 6.28, delay, layer: pLayer, id: Math.floor(rng() * 1e6)
    };
  }

  function buildStem(rng, wordParams, bx, by, dir, len, delay, forcedTip, isBranch, initLayer) {
    const willCurl = !forcedTip && rng() > wordParams.poppyChance + 0.35;
    const { pts, endAngle } = buildVine(rng, bx, by, dir, len, wordParams.curviness, willCurl);
    const dur = Math.max(320, len * 620);
    const segs = [];
    const cutCount = 1 + Math.floor(rng() * 2);
    const cuts = [0];
    for (let i = 0; i < cutCount; i++) cuts.push(0.18 + rng() * 0.67);
    cuts.sort((a, b) => a - b);
    cuts.push(1);
    let curLayer = initLayer ?? (rng() < 0.5 ? 0 : 1);
    for (let i = 0; i < cuts.length - 1; i++) {
      const gap = rng() < 0.3 ? 0.03 : 0;
      const u0 = cuts[i], u1 = Math.max(u0, cuts[i + 1] - gap);
      segs.push({ u0, u1, layer: curLayer });
      curLayer = 1 - curLayer;
    }
    const layerAt = u => {
      for (const s of segs) if (u >= s.u0 && u <= s.u1) return s.layer;
      return segs[segs.length - 1].layer;
    };

    const leaves = [];
    const leafCount = Math.floor(rng() * 2.6 * wordParams.leafiness);
    for (let i = 0; i < leafCount; i++) {
      const u = 0.25 + rng() * 0.6;
      const idx = Math.min(pts.length - 2, Math.floor(u * (pts.length - 1)));
      const dx = pts[idx + 1].x - pts[idx].x, dy = pts[idx + 1].y - pts[idx].y;
      const side = i % 2 === 0 ? 1 : -1;
      leaves.push({
        u, x: pts[idx].x, y: pts[idx].y,
        angle: Math.atan2(dy, dx) + side * (0.55 + rng() * 0.5),
        len: (0.15 + rng() * 0.16) * (isBranch ? 0.8 : 1),
        delay: delay + dur * u, layer: layerAt(u), bend: (rng() - 0.5) * 0.5, id: Math.floor(rng() * 1e6)
      });
    }

    const tipPt = pts[pts.length - 1];
    const tip = willCurl ? null : makeTip(rng, wordParams.poppyChance, forcedTip, tipPt, endAngle, delay + dur * 0.8, segs[segs.length - 1].layer, isBranch);
    const branches = [];
    if (!isBranch && rng() < 0.28) {
      const bu = 0.35 + rng() * 0.35;
      const idx = Math.min(pts.length - 2, Math.floor(bu * (pts.length - 1)));
      const dx = pts[idx + 1].x - pts[idx].x, dy = pts[idx + 1].y - pts[idx].y;
      const side = rng() < 0.5 ? 1 : -1;
      branches.push(buildStem(rng, wordParams, pts[idx].x, pts[idx].y, Math.atan2(dy, dx) + side * 0.65, len * (0.38 + rng() * 0.18), delay + dur * bu, null, true, layerAt(bu)));
    }

    return { pts, segs, leaves, tip, branches, delay, dur, width: isBranch ? 0.015 : 0.019, id: Math.floor(rng() * 1e6) };
  }

  function buildGarden() {
    widthCache.clear();
    const widths = [...WORD].map(measureChar);
    const totalW = widths.reduce((a, b) => a + b, 0);
    S = Math.min(28, (W * 0.78) / totalW);
    const baseline = H * 0.68;
    let xCursor = (W - totalW * S) * 0.5;
    const rng = mulberry32(20261202);
    const wordParams = {
      poppyChance: 0.38,
      leafiness: 1.0,
      lean: 0.05,
      curviness: 1.05,
    };

    letters = [...WORD].map((ch, i) => {
      const w = widths[i];
      const cx = xCursor + (w * S) / 2;
      xCursor += w * S;
      const stems = [];
      const bx1 = (rng() - 0.5) * 0.65 * w;
      const by1 = -rng() * 0.28;
      stems.push(buildStem(rng, wordParams, bx1, by1, -Math.PI / 2 + (rng() - 0.5) * 0.65, 0.58 + rng() * 0.38, 60 + i * 75, i === 0 || i === 4 ? 'poppy' : null, false));
      if (rng() < 0.45) {
        stems.push(buildStem(rng, wordParams, (rng() - 0.5) * 0.6 * w, -rng() * 0.25, -Math.PI / 2 + (rng() - 0.5) * 0.75, 0.45 + rng() * 0.35, 160 + i * 75, null, false));
      }
      if (rng() < 0.35) {
        stems.push(buildStem(rng, wordParams, (rng() - 0.5) * 0.5 * w, -0.15 - rng() * 0.3, Math.PI / 2 + (rng() - 0.5) * 0.7, 0.3 + rng() * 0.28, 190 + i * 75, null, false));
      }
      return { ch, cx, baseline, w, stems, lean: { x: 0, y: 0 }, idx: i };
    });
  }

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function smoothClosed(pts) {
    if (pts.length < 3) return;
    ctx.beginPath();
    const m0x = (pts[pts.length - 1].x + pts[0].x) / 2;
    const m0y = (pts[pts.length - 1].y + pts[0].y) / 2;
    ctx.moveTo(m0x, m0y);
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], n = pts[(i + 1) % pts.length];
      ctx.quadraticCurveTo(p.x, p.y, (p.x + n.x) / 2, (p.y + n.y) / 2);
    }
    ctx.closePath();
  }

  function ptTransform(letter, px, py, t, boilFrame) {
    const h = Math.max(0, Math.min(2.2, -py));
    const sway = reduceMotion ? 0 : Math.sin((t / 1000) * 1.9 + letter.idx * 0.7 + h * 1.1) * 0.025 * S * h;
    const lx = letter.lean.x * 0.09 * S * (0.5 * h * h + 0.5 * h);
    const ly = letter.lean.y * 0.04 * S * (0.5 * h * h + 0.5 * h);
    return {
      x: letter.cx + px * S + sway + lx,
      y: letter.baseline + py * S + ly,
    };
  }

  function boilOffset(id, boilFrame) {
    if (reduceMotion) return { dx: 0, dy: 0, dr: 0 };
    const b = Math.max(0.45, 0.01 * S);
    return {
      dx: (hash(id, boilFrame) - 0.5) * 2 * b,
      dy: (hash(id + 17, boilFrame) - 0.5) * 2 * b,
      dr: (hash(id + 53, boilFrame) - 0.5) * 0.06,
    };
  }

  function drawLeaf(letter, lf, t, boilFrame) {
    const age = reduceMotion ? 2 : (t - lf.delay) / 1000;
    if (age <= 0) return;
    const sc = reduceMotion ? 1 : Math.max(0, spring(age, 7, 15));
    const L = lf.len * S * sc;
    if (L < 1) return;
    const p = ptTransform(letter, lf.x, lf.y, t, boilFrame);
    const bo = boilOffset(lf.id, boilFrame);
    ctx.save();
    ctx.translate(p.x + bo.dx, p.y + bo.dy);
    ctx.rotate(lf.angle + bo.dr);
    const n = 20;
    const left = [], right = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const toothPhase = (u * 5.5) % 1;
      const tooth = toothPhase < 0.7 ? toothPhase / 0.7 : 1 - (toothPhase - 0.7) / 0.3;
      const tooth2 = ((u * 5.5 + 0.09) % 1) < 0.7 ? ((u * 5.5 + 0.09) % 1) / 0.7 : 1 - (((u * 5.5 + 0.09) % 1) - 0.7) / 0.3;
      const env = Math.sin(Math.PI * Math.pow(u, 0.8));
      const hw1 = 0.3 * L * env * (0.28 + 0.72 * tooth);
      const hw2 = 0.3 * L * env * (0.28 + 0.72 * tooth2);
      const bendY = lf.bend * 0.15 * L * u * u;
      left.push({ x: u * L, y: bendY - hw1 });
      right.unshift({ x: u * L, y: bendY + hw2 });
    }
    smoothClosed([...left, ...right]);
    ctx.fillStyle = PAL.stem;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0.06 * L, 0);
    ctx.lineTo(0.84 * L, lf.bend * 0.15 * L * 0.7);
    ctx.strokeStyle = PAL.bg;
    ctx.lineWidth = Math.max(0.6, 0.025 * L);
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();
  }

  function drawPod(letter, pd, t, boilFrame) {
    const age = reduceMotion ? 2 : (t - pd.delay) / 1000;
    if (age <= 0) return;
    const sc = reduceMotion ? 1 : Math.max(0, spring(age, 7, 15));
    const L = pd.size * S * sc;
    if (L < 1) return;
    const p = ptTransform(letter, pd.x, pd.y, t, boilFrame);
    const bo = boilOffset(pd.id, boilFrame);
    ctx.save();
    ctx.translate(p.x + bo.dx, p.y + bo.dy);
    ctx.rotate(pd.angle + bo.dr);
    ctx.fillStyle = PAL.stem;
    ctx.beginPath();
    ctx.ellipse(0.55 * L, 0, 0.55 * L, 0.44 * L, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(1.12 * L, 0, 0.1 * L, 0.36 * L, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PAL.bg;
    ctx.lineWidth = Math.max(0.5, 0.05 * L);
    for (const off of [-0.18, 0, 0.18]) {
      ctx.beginPath();
      ctx.moveTo(0.15 * L, off * L);
      ctx.lineTo(0.95 * L, off * 0.8 * L);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawPoppy(letter, pop, t, boilFrame) {
    const ageMs = reduceMotion ? 2000 : t - pop.delay;
    if (ageMs <= 0) return;
    const R = pop.R * S;
    if (R < 1.5) return;
    const p = ptTransform(letter, pop.x, pop.y, t, boilFrame);
    const bo = boilOffset(pop.id, boilFrame);
    ctx.save();
    ctx.translate(p.x + bo.dx, p.y + bo.dy);
    ctx.rotate(pop.rot + bo.dr);

    const petals = [
      { cx: -0.42, cy: -0.24, rx: 0.6, ry: 0.56, r: -0.4 },
      { cx: 0.44, cy: -0.22, rx: 0.6, ry: 0.56, r: 0.4 },
      { cx: -0.38, cy: 0.24, rx: 0.6, ry: 0.5, r: 0.3 },
      { cx: 0.4, cy: 0.26, rx: 0.6, ry: 0.5, r: -0.3 },
    ];
    petals.forEach((pt, idx) => {
      const ptAge = reduceMotion ? 2 : (ageMs - idx * 85) / 1000;
      if (ptAge <= 0) return;
      const sc = reduceMotion ? 1 : Math.max(0, spring(ptAge, 8, 14));
      ctx.save();
      ctx.translate(0, 0.45 * R);
      ctx.scale(sc, sc);
      ctx.translate(0, -0.45 * R);
      const pts = [];
      for (let i = 0; i < 20; i++) {
        const th = (i / 20) * Math.PI * 2;
        const cr = 1 + 0.045 * Math.sin(5 * th + pop.p1 + i) + 0.03 * Math.sin(9 * th + pop.p2);
        const ex = pt.rx * R * cr * Math.cos(th);
        const ey = pt.ry * R * cr * Math.sin(th);
        const cosR = Math.cos(pt.r), sinR = Math.sin(pt.r);
        pts.push({
          x: pt.cx * R + ex * cosR - ey * sinR,
          y: pt.cy * R + ex * sinR + ey * cosR,
        });
      }
      smoothClosed(pts);
      ctx.fillStyle = PAL.flower;
      ctx.fill();
      ctx.restore();
    });

    const coreProg = reduceMotion ? 1 : easeOut((ageMs - 335) / 480);
    if (coreProg > 0) {
      ctx.fillStyle = PAL.core;
      ctx.beginPath();
      ctx.ellipse(0, -0.02 * R, 0.24 * R * coreProg, 0.21 * R * coreProg, 0, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 9; i++) {
        if (coreProg < (i + 1) / 10) continue;
        const a = (i / 9) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 0.33 * R, Math.sin(a) * 0.31 * R, Math.max(0.7, 0.05 * R), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = PAL.stem;
      ctx.beginPath();
      ctx.ellipse(0, -0.02 * R, 0.085 * R * coreProg, 0.075 * R * coreProg, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawStemLayer(letter, st, targetLayer, t, boilFrame) {
    const prog = reduceMotion ? 1 : easeOut((t - st.delay) / st.dur);
    if (prog <= 0) return;
    const bo = boilOffset(st.id, boilFrame);
    ctx.save();
    ctx.strokeStyle = PAL.stem;
    ctx.lineWidth = Math.max(0.8, st.width * S);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const seg of st.segs) {
      if (seg.layer !== targetLayer) continue;
      const u0 = seg.u0, u1 = Math.min(seg.u1, prog);
      if (u1 <= u0) continue;
      const i0 = Math.floor(u0 * (st.pts.length - 1));
      const i1 = Math.ceil(u1 * (st.pts.length - 1));
      ctx.beginPath();
      for (let i = i0; i <= i1 && i < st.pts.length; i++) {
        const p = ptTransform(letter, st.pts[i].x, st.pts[i].y, t, boilFrame);
        if (i === i0) ctx.moveTo(p.x + bo.dx, p.y + bo.dy);
        else ctx.lineTo(p.x + bo.dx, p.y + bo.dy);
      }
      ctx.stroke();
    }
    ctx.restore();

    for (const lf of st.leaves) if (lf.layer === targetLayer) drawLeaf(letter, lf, t, boilFrame);
    if (st.tip && st.tip.layer === targetLayer) {
      if (st.tip.kind === 'poppy') drawPoppy(letter, st.tip, t, boilFrame);
      else if (st.tip.kind === 'pod') drawPod(letter, st.tip, t, boilFrame);
      else if (st.tip.kind === 'leaf') drawLeaf(letter, st.tip, t, boilFrame);
    }
    for (const br of st.branches) drawStemLayer(letter, br, targetLayer, t, boilFrame);
  }

  function updateLean() {
    for (const l of letters) {
      let tx = 0, ty = 0;
      if (pointer) {
        const dx = pointer.x - l.cx, dy = pointer.y - (l.baseline - 0.6 * S);
        const d = Math.hypot(dx, dy);
        const reach = 120;
        if (d > 1 && d < reach) {
          const str = smoothstep(1 - d / reach);
          tx = (dx / d) * str;
          ty = (dy / d) * str;
        }
      }
      l.lean.x += (tx - l.lean.x) * 0.09;
      l.lean.y += (ty - l.lean.y) * 0.09;
    }
  }

  const start = performance.now();
  function frame(now) {
    const t = now - start;
    const boilFrame = Math.floor(t / 120);
    updateLean();
    ctx.clearRect(0, 0, W, H);

    for (const l of letters) for (const st of l.stems) drawStemLayer(l, st, 0, t, boilFrame);

    ctx.font = `600 ${S}px "Playfair Display", Georgia, serif`;
    ctx.fillStyle = PAL.type;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    for (const l of letters) ctx.fillText(l.ch, l.cx, l.baseline);

    for (const l of letters) for (const st of l.stems) drawStemLayer(l, st, 1, t, boilFrame);

    if (!reduceMotion) requestAnimationFrame(frame);
  }

  window.addEventListener('pointermove', e => {
    const r = canvas.getBoundingClientRect();
    pointer = { x: e.clientX - r.left, y: e.clientY - r.top };
  });
  window.addEventListener('pointerleave', () => { pointer = null; });

  resize();
  buildGarden();
  if (document.fonts && document.fonts.load) {
    document.fonts.load('600 100px "Playfair Display"').then(() => {
      buildGarden();
      if (reduceMotion) frame(performance.now());
    });
  }
  requestAnimationFrame(frame);
})();
