// Reusable 3D layered butterfly sprite animation for Loopelle logo stages
(() => {
  const stages = [...document.querySelectorAll('.logo-stage')];
  if (!stages.length) return;

  const COLS = 6, ROWS = 3, TOTAL = COLS * ROWS;
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function extractFrames(img) {
    const sw = img.naturalWidth, sh = img.naturalHeight;
    const raw = document.createElement('canvas');
    raw.width = sw;
    raw.height = sh;
    const rCtx = raw.getContext('2d', { willReadFrequently: true });
    rCtx.drawImage(img, 0, 0);

    const imgData = rCtx.getImageData(0, 0, sw, sh);
    const d = imgData.data;

    // Remove solid white/near-white background cleanly if corners are opaque
    const cornerAlpha = d[3];
    const cornerBright = d[0] > 230 && d[1] > 230 && d[2] > 230;
    if (cornerAlpha > 20 && cornerBright) {
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i], g = d[i + 1], b = d[i + 2], a = d[i + 3];
        if (a === 0) continue;
        const minC = Math.min(r, g, b);
        const maxC = Math.max(r, g, b);
        const sat = maxC - minC;
        if (minC > 240 && sat < 18) {
          d[i + 3] = 0;
        } else if (minC > 210 && sat < 28) {
          const factor = (240 - minC) / 30;
          d[i + 3] = Math.round(a * Math.max(0, Math.min(1, factor)));
        }
      }
      rCtx.putImageData(imgData, 0, 0);
    }

    const cellW = sw / COLS;
    const cellH = sh / ROWS;
    const boxes = [];
    let maxBW = 1, maxBH = 1;

    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        const x0 = Math.floor(col * cellW);
        const y0 = Math.floor(row * cellH);
        const cw = Math.floor((col + 1) * cellW) - x0;
        const ch = Math.floor((row + 1) * cellH) - y0;
        const cellData = rCtx.getImageData(x0, y0, cw, ch).data;

        let minX = cw, minY = ch, maxX = -1, maxY = -1;
        for (let y = 0; y < ch; y++) {
          for (let x = 0; x < cw; x++) {
            if (cellData[(y * cw + x) * 4 + 3] > 14) {
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }
        if (maxX < minX) {
          boxes.push({ sx: x0, sy: y0, sw: cw, sh: ch });
        } else {
          const bw = maxX - minX + 1;
          const bh = maxY - minY + 1;
          if (bw > maxBW) maxBW = bw;
          if (bh > maxBH) maxBH = bh;
          boxes.push({ sx: x0 + minX, sy: y0 + minY, sw: bw, sh: bh });
        }
      }
    }

    const pad = 8;
    const size = Math.max(maxBW, maxBH) + pad * 2;
    return boxes.map(b => {
      const f = document.createElement('canvas');
      f.width = size;
      f.height = size;
      const fc = f.getContext('2d');
      fc.drawImage(raw, b.sx, b.sy, b.sw, b.sh, (size - b.sw) / 2, (size - b.sh) / 2, b.sw, b.sh);
      return f;
    });
  }

  function initStage(stage, frames, idx) {
    const backCanvas = stage.querySelector('.bf-back');
    const frontCanvas = stage.querySelector('.bf-front');
    if (!backCanvas || !frontCanvas) return;

    const bCtx = backCanvas.getContext('2d');
    const fCtx = frontCanvas.getContext('2d');
    let CW = 210, CH = 90;

    function measure() {
      const r = backCanvas.getBoundingClientRect();
      CW = Math.max(120, Math.round(r.width) || 210);
      CH = Math.max(60, Math.round(r.height) || 90);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      for (const [c, ctx] of [[backCanvas, bCtx], [frontCanvas, fCtx]]) {
        c.width = CW * dpr;
        c.height = CH * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    }

    measure();
    window.addEventListener('resize', () => {
      measure();
      if (reduceMotion) drawStatic();
    });

    function butterflySize() {
      return Math.max(26, Math.min(62, CH * 0.29));
    }

    function drawStatic() {
      bCtx.clearRect(0, 0, CW, CH);
      fCtx.clearRect(0, 0, CW, CH);
      const frame = frames[4];
      if (!frame) return;
      const sz = butterflySize();
      fCtx.save();
      fCtx.translate(CW * 0.78, CH * 0.36);
      fCtx.rotate(-0.22);
      fCtx.drawImage(frame, -sz / 2, -sz / 2, sz, sz);
      fCtx.restore();
    }

    if (reduceMotion) {
      drawStatic();
      return;
    }

    let pointer = null;
    let boost = 0;
    stage.addEventListener('pointermove', e => {
      const r = backCanvas.getBoundingClientRect();
      pointer = { x: e.clientX - r.left, y: e.clientY - r.top };
    });
    stage.addEventListener('pointerleave', () => { pointer = null; });

    let prevX = CW * 0.65, prevY = CH * 0.4;
    let faceFlip = 1;
    let frameCursor = idx * 5;
    let lastT = performance.now();
    const phase = idx * 2.1;

    function flightPos(sec) {
      const hoverWave = 0.5 + 0.5 * Math.sin(sec * 0.45 + 0.7 + phase);
      const speedMod = 1 - 0.38 * Math.pow(hoverWave, 3);
      const w = sec * (0.72 + boost * 0.35) + phase;
      const cx = CW * 0.5, cy = CH * 0.5;
      const rx = CW * 0.31, ry = CH * 0.22;

      const x = cx + Math.sin(w * 0.75) * rx + Math.sin(w * 1.65 + 0.9) * (rx * 0.28);
      const y = cy + Math.sin(w * 1.12 + 0.5) * ry + Math.cos(w * 2.15) * (ry * 0.35);
      const z = Math.sin(w * 0.52 + 1.2) + 0.25 * Math.sin(w * 1.18);
      return { x, y, z, speedMod };
    }

    function tick(now) {
      const dt = Math.min(0.05, (now - lastT) / 1000);
      lastT = now;
      const sec = now / 1000;

      let targetBoost = 0, repelX = 0, repelY = 0;
      if (pointer) {
        const reach = Math.max(110, CW * 0.35);
        const dist = Math.hypot(pointer.x - prevX, pointer.y - prevY);
        if (dist < reach) {
          const s = 1 - dist / reach;
          targetBoost = 0.7 * s;
          if (dist > 1) {
            repelX = ((prevX - pointer.x) / dist) * 18 * s;
            repelY = ((prevY - pointer.y) / dist) * 12 * s;
          }
        }
      }
      boost += (targetBoost - boost) * 0.08;

      const pos = flightPos(sec);
      const margin = butterflySize() * 0.55;
      const tx = Math.max(margin, Math.min(CW - margin, pos.x + repelX));
      const ty = Math.max(margin, Math.min(CH - margin, pos.y + repelY));

      const vx = tx - prevX;
      const vy = ty - prevY;
      prevX = tx;
      prevY = ty;

      const desiredFlip = vx >= -0.08 ? (vx > 0.08 ? 1 : faceFlip) : -1;
      faceFlip += (desiredFlip - faceFlip) * 0.14;
      const tilt = Math.max(-0.42, Math.min(0.42, (vy / Math.max(0.25, Math.abs(vx) + 0.5)) * 0.28));

      const flapRate = (18 + boost * 10) * (0.85 + 0.25 * pos.speedMod);
      frameCursor = (frameCursor + dt * flapRate) % TOTAL;
      const frame = frames[Math.floor(frameCursor)];

      bCtx.clearRect(0, 0, CW, CH);
      fCtx.clearRect(0, 0, CW, CH);

      if (frame) {
        const depthNorm = Math.max(-1, Math.min(1, pos.z));
        const scale = 0.94 + depthNorm * 0.14;
        const baseSize = butterflySize() * scale;
        const isFront = depthNorm >= 0;
        const targetCtx = isFront ? fCtx : bCtx;

        targetCtx.save();
        targetCtx.globalAlpha = isFront ? 1 : 0.88;
        targetCtx.translate(tx, ty);
        targetCtx.rotate(tilt);
        targetCtx.scale(Math.abs(faceFlip) < 0.15 ? 0.15 * Math.sign(faceFlip || 1) : faceFlip, 1);
        targetCtx.drawImage(frame, -baseSize / 2, -baseSize / 2, baseSize, baseSize);
        targetCtx.restore();
      }

      requestAnimationFrame(tick);
    }

    requestAnimationFrame(tick);
  }

  const img = new Image();
  img.src = '/images/butterfly-sprite.png';
  img.onload = () => {
    const frames = extractFrames(img);
    stages.forEach((stage, idx) => initStage(stage, frames, idx));
  };
})();
