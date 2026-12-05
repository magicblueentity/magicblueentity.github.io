(() => {
  'use strict';

  /* --------------------------------------------------------------------------
     Edit this list — the gallery builds itself from it.
     `art` picks the generated artwork style: flow | orbit | grid | wave | prism
     -------------------------------------------------------------------------- */
  const PROJECTS = [
    {
      title: 'GC-AOS',
      category: 'Operating system',
      description:
        'A Unix-like operating system built from scratch: custom kernel, GUI, networking, virtual filesystem, running on ARM64 and x86.',
      tags: ['C', 'ARM64 / x86', 'kernel'],
      year: '2026',
      art: 'orbit',
    },
    {
      title: 'EncryptHome',
      category: 'Cryptography',
      description:
        'A local-first encrypted vault: AES-256-GCM, Argon2id, device binding, secure deletion and its own .salt container format.',
      tags: ['AES-256-GCM', 'Argon2id', 'desktop'],
      year: '2026',
      art: 'prism',
    },
    {
      title: 'RACE',
      category: 'Developer tooling',
      description:
        'A token-efficient coding agent that indexes repositories, builds context within strict budgets, keeps project memory and verifies its own work.',
      tags: ['agents', 'retrieval', 'CLI'],
      year: '2026',
      art: 'flow',
    },
    {
      title: 'OpenDrop',
      category: 'Networking',
      description:
        'An AirDrop-style system for Windows: nearby end-to-end encrypted transfers, resumable chunks, with WinUI 3 and Python front ends.',
      tags: ['C#', 'WinUI 3', 'Python'],
      year: '2025',
      art: 'wave',
    },
    {
      title: 'Backend-roadmap',
      category: 'Curriculum',
      description:
        'An open, practical curriculum for backend development, system design, cloud infrastructure, DevOps and generative AI.',
      tags: ['system design', 'DevOps', 'open source'],
      year: '2025',
      art: 'grid',
    },
    {
      title: 'instrux',
      category: 'Programming language',
      description:
        'A low-level language pairing assembler-style opcodes with Python-like syntax: compiler, bytecode, debugger and REPL.',
      tags: ['compilers', 'bytecode', 'REPL'],
      year: '2025',
      art: 'flow',
    },
    {
      title: 'OffNet',
      category: 'Middleware',
      description:
        'Offline-first middleware that caches aggressively, queues and syncs operations, watches connectivity, with a web dashboard and Electron manager.',
      tags: ['offline-first', 'sync', 'Electron'],
      year: '2024',
      art: 'wave',
    },
  ];
  /* ------------------------------------------------------------------------ */

  const track = document.getElementById('track');
  const viewport = document.getElementById('viewport');
  const countEl = document.getElementById('count');
  const totalEl = document.getElementById('total');
  const railFill = document.getElementById('railFill');
  const prevBtn = document.getElementById('prev');
  const nextBtn = document.getElementById('next');
  const aura = document.getElementById('aura');
  const floor = document.querySelector('.floor');
  const dustCanvas = document.getElementById('dust');

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const pad = (n) => String(n).padStart(2, '0');
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const TAU = Math.PI * 2;

  /* Artwork -----------------------------------------------------------------
     Each card gets its own generated piece, drawn once at its size. The
     palette is shared, the composition is seeded per project so it reads as a
     system rather than seven unrelated images.
  ------------------------------------------------------------------------- */

  const PALETTE = ['#5b7cff', '#9db2ff', '#3f5ce0', '#c9d3ff', '#7b6cff'];

  const inkForTheme = () =>
    document.documentElement.dataset.theme === 'light' ? '#f7f6f3' : '#08070e';

  const rng = (seed) => {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
  };

  const ART = {
    flow(ctx, w, h, rand) {
      const lines = 26;
      for (let i = 0; i < lines; i++) {
        const t = i / lines;
        ctx.beginPath();
        const baseX = w * 0.5 + (rand() - 0.5) * w * 0.2;
        const amp = h * (0.05 + rand() * 0.16);
        const freq = 1.5 + rand() * 2.5;
        const phase = rand() * TAU;
        for (let x = -20; x <= w + 20; x += 6) {
          const y = h * (0.18 + t * 0.7) + Math.sin((x / w) * freq * TAU + phase) * amp;
          if (x === -20) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = PALETTE[i % PALETTE.length];
        ctx.globalAlpha = 0.06 + (1 - Math.abs(t - 0.5) * 2) * 0.4;
        ctx.lineWidth = 0.8 + rand() * 1.2;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    },

    grid(ctx, w, h, rand) {
      const cols = 14;
      const rows = 18;
      const cw = w / cols;
      const ch = h / rows;
      for (let c = 0; c < cols; c++) {
        for (let r = 0; r < rows; r++) {
          const d = Math.hypot(c - cols / 2, (r - rows * 0.42) * 1.3) / (cols * 0.6);
          const a = clamp(1 - d, 0, 1);
          if (a < 0.06) continue;
          const size = Math.min(cw, ch) * (0.12 + a * 0.5) * (0.6 + rand() * 0.6);
          ctx.beginPath();
          ctx.arc(c * cw + cw / 2, r * ch + ch / 2, size / 2, 0, TAU);
          ctx.fillStyle = PALETTE[Math.floor(rand() * PALETTE.length)];
          ctx.globalAlpha = a * (0.25 + rand() * 0.5);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    },

    orbit(ctx, w, h, rand) {
      const cx = w * 0.5;
      const cy = h * 0.36;
      for (let i = 12; i >= 0; i--) {
        const rr = (Math.min(w, h) * 0.08) * i * 0.9;
        ctx.beginPath();
        ctx.arc(cx, cy, rr, 0, TAU);
        ctx.strokeStyle = PALETTE[i % PALETTE.length];
        ctx.globalAlpha = 0.42 * (1 - i / 14);
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      for (let i = 0; i < 70; i++) {
        const a = rand() * TAU;
        const rr = Math.min(w, h) * (0.1 + rand() * 0.55);
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.8, 0.6 + rand() * 1.6, 0, TAU);
        ctx.fillStyle = i % 5 === 0 ? '#c9d3ff' : PALETTE[i % PALETTE.length];
        ctx.globalAlpha = 0.3 + rand() * 0.5;
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    },

    wave(ctx, w, h, rand) {
      const bands = 54;
      for (let i = 0; i < bands; i++) {
        const t = i / bands;
        const y = h * (0.1 + t * 0.78);
        const amp = h * 0.02 * Math.sin(t * Math.PI);
        const skew = (rand() - 0.5) * 0.02;
        ctx.beginPath();
        ctx.moveTo(0, y);
        for (let x = 0; x <= w; x += 8) {
          ctx.lineTo(x, y + Math.sin((x / w) * TAU * 2 + t * 6) * amp + x * skew);
        }
        ctx.lineTo(w, y + amp * 2.5);
        ctx.lineTo(0, y + amp * 2.5);
        ctx.closePath();
        ctx.fillStyle = PALETTE[i % PALETTE.length];
        ctx.globalAlpha = 0.03 + t * 0.22;
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    },

    prism(ctx, w, h, rand) {
      for (let i = 0; i < 26; i++) {
        const x = rand() * w;
        const y = rand() * h * 0.85;
        const len = h * (0.1 + rand() * 0.5);
        const width = 1 + rand() * 3;
        const grad = ctx.createLinearGradient(x, y, x, y + len);
        grad.addColorStop(0, PALETTE[i % PALETTE.length]);
        grad.addColorStop(1, 'transparent');
        ctx.fillStyle = grad;
        ctx.globalAlpha = 0.15 + rand() * 0.45;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate((rand() - 0.5) * 0.5);
        ctx.fillRect(-width / 2, 0, width, len);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    },
  };

  const paintArt = (canvas, style, seed) => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = inkForTheme();
    ctx.fillRect(0, 0, w, h);
    (ART[style] || ART.flow)(ctx, w, h, rng(seed));
  };

  /* Build cards ------------------------------------------------------------- */

  totalEl.textContent = pad(PROJECTS.length);

  const cards = PROJECTS.map((project, index) => {
    const card = document.createElement('li');
    card.className = 'card';

    const plane = document.createElement('article');
    plane.className = 'card-plane';

    const art = document.createElement('div');
    art.className = 'card-art';
    const canvas = document.createElement('canvas');
    art.append(canvas);

    const inner = document.createElement('div');
    inner.className = 'card-inner';

    const top = document.createElement('div');
    top.className = 'card-top';
    const num = document.createElement('span');
    num.className = 'card-num';
    num.textContent = `${pad(index + 1)} — ${project.year}`;
    const cat = document.createElement('span');
    cat.className = 'card-cat';
    cat.textContent = project.category;
    top.append(num, cat);

    const main = document.createElement('div');
    main.className = 'card-main';
    const title = document.createElement('h2');
    title.textContent = project.title;
    const description = document.createElement('p');
    description.textContent = project.description;
    main.append(title, description);

    const foot = document.createElement('div');
    foot.className = 'card-foot';
    const tags = document.createElement('ul');
    tags.className = 'card-tags';
    project.tags.forEach((tag) => {
      const item = document.createElement('li');
      item.textContent = tag;
      tags.append(item);
    });
    const arrow = document.createElement('span');
    arrow.className = 'card-arrow';
    foot.append(tags, arrow);

    inner.append(top, main, foot);
    plane.append(art, inner);
    card.append(plane);
    track.append(card);

    return { card, plane, canvas, seed: 1000 + index * 173 };
  });

  const paintAll = () => cards.forEach((c, i) => paintArt(c.canvas, PROJECTS[i].art, c.seed));

  /* Dust: a slow field of motes on a canvas, cheaper than DOM nodes -------- */

  const dustCtx = dustCanvas.getContext('2d');
  let dust = [];

  const sizeDust = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    dustCanvas.width = Math.round(window.innerWidth * dpr);
    dustCanvas.height = Math.round(window.innerHeight * dpr);
    dustCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    dust = Array.from({ length: 90 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      z: 0.15 + Math.random() * 0.85,
      r: 0.4 + Math.random() * 1.3,
    }));
  };

  const drawDust = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    dustCtx.clearRect(0, 0, w, h);
    dustCtx.fillStyle = '#e7e6ff';
    for (const m of dust) {
      const x = ((m.x - offset * 0.18 * m.z) % w + w) % w;
      const y = ((m.y - offset * 0.05 * m.z) % h + h) % h;
      dustCtx.globalAlpha = 0.06 + m.z * 0.22;
      dustCtx.beginPath();
      dustCtx.arc(x, y, m.r, 0, TAU);
      dustCtx.fill();
    }
    dustCtx.globalAlpha = 1;
  };

  /* State ------------------------------------------------------------------- */

  const N = cards.length;
  let spacing = 0;
  let maxOffset = 0;
  let offset = 0;
  let target = 0;
  let pointerX = 0;
  let pointerY = 0;
  let currentIndex = 0;

  const measure = () => {
    spacing = N > 1 ? cards[1].card.offsetLeft - cards[0].card.offsetLeft : cards[0].card.offsetWidth;
    const firstCentre = cards[0].card.offsetLeft + cards[0].card.offsetWidth / 2;
    const lastCentre = cards[N - 1].card.offsetLeft + cards[N - 1].card.offsetWidth / 2;
    maxOffset = Math.max(0, lastCentre - firstCentre);
    target = clamp(target, 0, maxOffset);
    offset = clamp(offset, 0, maxOffset);
  };

  const snap = () => (spacing ? clamp(Math.round(target / spacing) * spacing, 0, maxOffset) : 0);

  /* Render ------------------------------------------------------------------ */

  const setActive = (index) => {
    if (index === currentIndex && cards[index].card.classList.contains('is-active')) return;
    cards[currentIndex]?.card.classList.remove('is-active');
    cards[index].card.classList.add('is-active');
    currentIndex = index;
    countEl.textContent = pad(index + 1);
  };

  const render = () => {
    const width = window.innerWidth;
    const centre = width / 2;
    const span = width * 0.55;
    const flat = reduced.matches;
    const velocity = target - offset;

    const skew = flat ? 0 : clamp(velocity * 0.02, -5, 5);
    track.style.transform = `translate3d(${-offset}px, 0, 0) rotateY(${skew}deg)`;

    const activeIndex = spacing ? clamp(Math.round(offset / spacing), 0, N - 1) : 0;

    cards.forEach(({ card, plane }, index) => {
      const off = index * spacing - offset;
      const d = clamp(off / span, -2.6, 2.6);
      const abs = Math.abs(d);

      if (flat) {
        plane.style.transform = '';
        plane.style.filter = '';
        card.style.opacity = abs > 1.4 ? '0.35' : '1';
        return;
      }

      const turn = clamp(-d * 26, -52, 52);
      const z = -abs * 220 + (1 - Math.min(abs, 1)) * 110;
      const scale = 1 - Math.min(abs, 2.2) * 0.08;
      const lift = -abs * 26;
      const tiltX = pointerY * -2.2 * clamp(1 - abs, 0, 1);
      const tiltY = pointerX * 3 * clamp(1 - abs, 0, 1);

      plane.style.transform =
        `translate3d(0, ${lift.toFixed(1)}px, ${z.toFixed(1)}px) ` +
        `rotateY(${turn.toFixed(2)}deg) scale(${scale.toFixed(3)}) ` +
        `rotateX(${tiltX.toFixed(2)}deg) rotateY(${tiltY.toFixed(2)}deg)`;

      const px = Math.abs(off) / Math.max(spacing, 1);
      const fog = clamp(1 - px * 0.38, 0, 1);
      plane.style.filter = px < 0.05 ? 'none' : `blur(${((1 - fog) * 1.4).toFixed(2)}px) brightness(${(0.72 + fog * 0.28).toFixed(2)})`;
      card.style.opacity = String(0.34 + fog * 0.66);
    });

    if (activeIndex !== currentIndex) setActive(activeIndex);

    if (!flat) {
      const drift = offset * 0.16;
      floor.style.transform = `translate3d(${(-drift).toFixed(1)}px, 0, 0) rotateX(64deg) scale(2.6) translateZ(-360px)`;
      aura.style.transform = `translate3d(${(-drift * 0.4).toFixed(1)}px, 0, 0)`;
      aura.style.opacity = String(0.42 + (1 - Math.min(Math.abs(velocity), 400) / 400) * 0.22);
    }

    drawDust();

    railFill.style.transform = `scaleX(${maxOffset ? clamp(target / maxOffset, 0, 1) : 0})`;
    prevBtn.disabled = target <= 0.5;
    nextBtn.disabled = target >= maxOffset - 0.5;
  };

  /* Animation --------------------------------------------------------------- */

  let frame = 0;

  const tick = () => {
    const diff = target - offset;
    offset += diff * 0.12;
    if (Math.abs(diff) < 0.15) offset = target;
    render();
    frame = offset !== target ? requestAnimationFrame(tick) : 0;
  };

  const start = () => {
    if (document.hidden) {
      offset = target;
      render();
      return;
    }
    if (!frame) frame = requestAnimationFrame(tick);
  };

  const goTo = (value) => {
    target = clamp(value, 0, maxOffset);
    start();
  };

  // Every jump re-measures first: maxOffset and spacing change with the
  // viewport (and with the reserved scrollbar gutter), so a cached value
  // can point past the end of the track.
  const jumpTo = (resolve) => {
    measure();
    goTo(typeof resolve === 'function' ? resolve() : resolve);
  };

  const step = (direction) => {
    measure();
    goTo(clamp(snap() + direction * spacing, 0, maxOffset));
  };

  /* Input ------------------------------------------------------------------- */

  viewport.addEventListener(
    'wheel',
    (event) => {
      const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      if (!delta) return;
      event.preventDefault();
      measure();
      goTo(target + delta * (event.deltaMode === 1 ? 18 : 1));
    },
    { passive: false }
  );

  let dragging = false;
  let dragX = 0;
  let dragStart = 0;
  let moved = 0;

  viewport.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    dragging = true;
    moved = 0;
    dragX = event.clientX;
    dragStart = target;
    viewport.classList.add('is-dragging');
    viewport.setPointerCapture(event.pointerId);
  });

  viewport.addEventListener('pointermove', (event) => {
    pointerX = (event.clientX / window.innerWidth) * 2 - 1;
    pointerY = (event.clientY / window.innerHeight) * 2 - 1;

    if (dragging) {
      const dx = event.clientX - dragX;
      moved += Math.abs(dx);
      goTo(dragStart - dx * 1.55);
    } else if (document.hidden === false) {
      start();
    }
  });

  const endDrag = () => {
    if (!dragging) return;
    dragging = false;
    viewport.classList.remove('is-dragging');
    if (moved > 4) goTo(snap());
  };

  viewport.addEventListener('pointerup', endDrag);
  viewport.addEventListener('pointercancel', endDrag);
  viewport.addEventListener('pointerleave', () => {
    pointerX = 0;
    pointerY = 0;
    start();
  });

  document.addEventListener('keydown', (event) => {
    const jump = (direction) => {
      measure();
      goTo(snap() + direction * spacing);
    };
    const map = {
      ArrowRight: () => step(1),
      ArrowLeft: () => step(-1),
      PageDown: () => jump(1),
      PageUp: () => jump(-1),
      Home: () => jumpTo(0),
      End: () => jumpTo(() => maxOffset),
    };
    if (map[event.key]) {
      event.preventDefault();
      map[event.key]();
    }
  });

  prevBtn.addEventListener('click', () => step(-1));
  nextBtn.addEventListener('click', () => step(1));

  window.addEventListener('resize', () => {
    measure();
    sizeDust();
    paintAll();
    goTo(target);
  });

  reduced.addEventListener?.('change', () => {
    render();
    start();
  });

  /* Chrome: theme, header, year — same conventions as index.html ----------- */

  const root = document.documentElement;
  const themeToggle = document.querySelector('.theme-toggle');
  const themeColor = document.querySelector('meta[name="theme-color"]');
  const THEME_KEY = 'theme';
  const PAPER = { light: '#f4f3f0', dark: '#08070a' };
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)');

  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') root.dataset.theme = saved;
  } catch {
    /* storage unavailable */
  }

  const isDark = () => (root.dataset.theme ? root.dataset.theme === 'dark' : prefersDark.matches);

  const syncTheme = () => {
    const dark = isDark();
    if (themeColor) themeColor.content = dark ? PAPER.dark : PAPER.light;
    if (themeToggle) {
      themeToggle.setAttribute('aria-pressed', String(dark));
      themeToggle.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
    }
    // artwork reads differently on paper
    paintAll();
  };

  themeToggle?.addEventListener('click', () => {
    root.dataset.theme = isDark() ? 'light' : 'dark';
    try {
      localStorage.setItem(THEME_KEY, root.dataset.theme);
    } catch {
      /* storage unavailable */
    }
    syncTheme();
  });

  prefersDark.addEventListener?.('change', () => {
    if (!root.dataset.theme) syncTheme();
  });

  const header = document.querySelector('.site-header');
  if (header) {
    let ticking = false;
    const syncHeader = () => {
      ticking = false;
      header.classList.toggle('is-solid', window.scrollY > 10);
    };
    window.addEventListener(
      'scroll',
      () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(syncHeader);
      },
      { passive: true }
    );
    syncHeader();
  }

  const year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());

  /* Go ---------------------------------------------------------------------- */

  setActive(0);
  syncTheme();
  measure();
  sizeDust();
  paintAll();
  render();

  // Fonts can change card heights, so re-measure once they land
  if (document.fonts?.ready) document.fonts.ready.then(() => { measure(); render(); });
})();
