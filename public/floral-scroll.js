// Interactive falling floral & scroll parallax canvas for Loopelle
(() => {
  const canvas = document.getElementById('floralCanvas');
  if (!canvas) return;
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduceMotion) return;

  const ctx = canvas.getContext('2d');
  let W = window.innerWidth, H = window.innerHeight;
  let isMobile = W <= 760;

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    isMobile = W <= 760;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize, { passive: true });

  // Extract individual transparent sprites from the pastel flowers asset sheet
  function extractSprites(img) {
    const sw = img.naturalWidth, sh = img.naturalHeight;
    const scale = 0.5; // downsample 2x for fast component scan & crisp 2x display sprites
    const dw = Math.floor(sw * scale), dh = Math.floor(sh * scale);
    const off = document.createElement('canvas');
    off.width = dw;
    off.height = dh;
    const octx = off.getContext('2d', { willReadFrequently: true });
    octx.drawImage(img, 0, 0, dw, dh);
    const data = octx.getImageData(0, 0, dw, dh).data;

    const visited = new Uint8Array(dw * dh);
    const sprites = [];
    const stack = new Int32Array(dw * dh);

    for (let y = 0; y < dh; y += 2) {
      for (let x = 0; x < dw; x += 2) {
        const start = y * dw + x;
        if (visited[start] || data[start * 4 + 3] <= 20) continue;

        let top = 0;
        stack[top++] = start;
        visited[start] = 1;
        let minX = x, maxX = x, minY = y, maxY = y, count = 0;

        while (top > 0) {
          const idx = stack[--top];
          const px = idx % dw, py = (idx / dw) | 0;
          count++;
          if (px < minX) minX = px;
          if (px > maxX) maxX = px;
          if (py < minY) minY = py;
          if (py > maxY) maxY = py;

          const nbs = [idx - 1, idx + 1, idx - dw, idx + dw];
          for (let k = 0; k < 4; k++) {
            const ni = nbs[k];
            if (ni < 0 || ni >= dw * dh || visited[ni]) continue;
            const nx = ni % dw;
            if (Math.abs(nx - px) > 1) continue;
            if (data[ni * 4 + 3] > 20) {
              visited[ni] = 1;
              stack[top++] = ni;
            }
          }
        }

        const bw = maxX - minX + 1;
        const bh = maxY - minY + 1;
        if (count > 120 && bw >= 16 && bh >= 16 && bw < dw * 0.45) {
          const pad = 4;
          const sx = Math.max(0, Math.floor((minX - pad) / scale));
          const sy = Math.max(0, Math.floor((minY - pad) / scale));
          const sw2 = Math.min(sw - sx, Math.ceil((bw + pad * 2) / scale));
          const sh2 = Math.min(sh - sy, Math.ceil((bh + pad * 2) / scale));
          const c = document.createElement('canvas');
          c.width = sw2;
          c.height = sh2;
          c.getContext('2d').drawImage(img, sx, sy, sw2, sh2, 0, 0, sw2, sh2);
          sprites.push({ canvas: c, w: sw2, h: sh2 });
        }
      }
    }
    return sprites;
  }

  // Bias horizontal spawn slightly toward left/right edges to keep center content uncluttered
  function pickX() {
    const r = Math.random();
    if (r < 0.36) return Math.random() * W * 0.28;
    if (r < 0.72) return W - Math.random() * W * 0.28;
    return W * (0.28 + Math.random() * 0.44);
  }

  function makeParticle(sprites, randomY) {
    const sp = sprites[(Math.random() * sprites.length) | 0];
    const depth = 0.35 + Math.random() * 0.65; // 0.35 (far) .. 1.0 (near)
    const baseMax = isMobile ? 34 : 50;
    const baseMin = isMobile ? 16 : 20;
    const size = baseMin + depth * (baseMax - baseMin);
    const aspect = sp.w / sp.h;
    const pw = aspect >= 1 ? size : size * aspect;
    const ph = aspect >= 1 ? size / aspect : size;

    return {
      sp,
      x: pickX(),
      y: randomY ? Math.random() * H : -ph - Math.random() * H * 0.35,
      pw,
      ph,
      depth,
      speedY: (16 + depth * 28) * (isMobile ? 0.78 : 1),
      swayAmp: 12 + Math.random() * 24,
      swayFreq: 0.4 + Math.random() * 0.6,
      swayPhase: Math.random() * Math.PI * 2,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * (0.5 + depth * 0.6),
      alpha: 0.14 + depth * 0.22,
    };
  }

  const footer = document.querySelector('footer');

  let particles = [];
  let lastScrollY = window.scrollY;
  let scrollVel = 0;
  let lastT = performance.now();

  window.addEventListener('scroll', () => {
    const dy = window.scrollY - lastScrollY;
    lastScrollY = window.scrollY;
    scrollVel = Math.max(-40, Math.min(40, scrollVel + dy * 0.14));
  }, { passive: true });

  const img = new Image();
  img.src = '/images/pastel-flowers.png';
  img.onload = () => {
    const sprites = extractSprites(img);
    if (!sprites.length) return;
    const count = isMobile ? 10 : 18;
    particles = Array.from({ length: count }, () => makeParticle(sprites, true));

    function frame(now) {
      const dt = Math.min(0.05, (now - lastT) / 1000);
      lastT = now;
      const sec = now / 1000;

      // Smoothly damp scroll velocity
      scrollVel *= Math.pow(0.06, dt);

      const targetCount = isMobile ? 10 : 18;
      while (particles.length < targetCount) particles.push(makeParticle(sprites, false));
      if (particles.length > targetCount) particles.length = targetCount;

      ctx.clearRect(0, 0, W, H);
      const footerTop = footer ? footer.getBoundingClientRect().top : H;
      if (footerTop <= 0) {
        requestAnimationFrame(frame);
        return;
      }
      ctx.save();
      if (footerTop < H) {
        ctx.beginPath();
        ctx.rect(0, 0, W, footerTop);
        ctx.clip();
      }

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        // Occasional gentle sway pause
        const pauseFactor = 0.72 + 0.28 * Math.sin(sec * 0.6 + p.swayPhase);
        p.y += (p.speedY * pauseFactor - scrollVel * p.depth * 3.2) * dt;
        p.rot += (p.rotSpeed + scrollVel * 0.015 * p.depth) * dt;

        const driftX = Math.sin(sec * p.swayFreq + p.swayPhase) * p.swayAmp;

        if (p.y > H + p.ph + 20) {
          particles[i] = makeParticle(sprites, false);
          continue;
        }
        if (p.y < -p.ph - 120) {
          p.y = H + p.ph;
        }

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x + driftX, p.y);
        ctx.rotate(p.rot);
        ctx.drawImage(p.sp.canvas, -p.pw / 2, -p.ph / 2, p.pw, p.ph);
        ctx.restore();
      }

      ctx.restore();
      requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);
  };
})();
