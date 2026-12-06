(() => {
  'use strict';

  /* --------------------------------------------------------------------------
     Edit this list — the gallery builds itself from it.
     `art` picks the generated artwork style: flow | orbit | grid | wave | prism
     -------------------------------------------------------------------------- */
  const PROJECTS = [
    {
      title: 'AOS',
      category: 'Operating system',
      description:
        'A Unix-like operating system built from scratch: custom kernel, GUI, networking, virtual filesystem, running on ARM64 and x86.',
      tags: ['C', 'ARM64 / x86', 'kernel'],
      year: '2026',
      art: 'orbit',
      repo: null,
    },
    {
      title: 'EncryptHome',
      category: 'Cryptography',
      description:
        'A local-first encrypted vault: AES-256-GCM, Argon2id, device binding, secure deletion and its own .salt container format.',
      tags: ['AES-256-GCM', 'Argon2id', 'desktop'],
      year: '2026',
      art: 'prism',
      repo: 'https://github.com/ANCORATE/EncryptHome',
    },
    {
      title: 'RACE',
      category: 'Developer tooling',
      description:
        'A token-efficient coding agent that indexes repositories, builds context within strict budgets, keeps project memory and verifies its own work.',
      tags: ['agents', 'retrieval', 'CLI'],
      year: '2026',
      art: 'flow',
      repo: 'https://github.com/magicblueentity/race',
    },
    {
      title: 'OpenDrop',
      category: 'Networking',
      description:
        'An AirDrop-style system for Windows: nearby end-to-end encrypted transfers, resumable chunks, with WinUI 3 and Python front ends.',
      tags: ['C#', 'WinUI 3', 'Python'],
      year: '2025',
      art: 'wave',
      repo: 'https://github.com/magicblueentity/OpenDrop',
    },
    {
      title: 'Backend-roadmap',
      category: 'Curriculum',
      description:
        'An open, practical curriculum for backend development, system design, cloud infrastructure, DevOps and generative AI.',
      tags: ['system design', 'DevOps', 'open source'],
      year: '2025',
      art: 'grid',
      repo: 'https://github.com/magicblueentity/Backend-roadmap',
    },
    {
      title: 'instrux',
      category: 'Programming language',
      description:
        'A low-level language pairing assembler-style opcodes with Python-like syntax: compiler, bytecode, debugger and REPL.',
      tags: ['compilers', 'bytecode', 'REPL'],
      year: '2025',
      art: 'flow',
      repo: 'https://github.com/magicblueentity/instrux',
    },
    {
      title: 'OffNet',
      category: 'Middleware',
      description:
        'Offline-first middleware that caches aggressively, queues and syncs operations, watches connectivity, with a web dashboard and Electron manager.',
      tags: ['offline-first', 'sync', 'Electron'],
      year: '2024',
      art: 'wave',
      repo: 'https://github.com/magicblueentity/OffNet',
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

    const plane = document.createElement(project.repo ? 'a' : 'article');
    plane.className = 'card-plane';
    if (project.repo) {
      plane.href = project.repo;
      plane.target = '_blank';
      plane.rel = 'noopener noreferrer';
      plane.setAttribute('aria-label', `View ${project.title} on GitHub`);
      plane.addEventListener('click', (event) => {
        if (suppressCardClick) {
          event.preventDefault();
        }
      });
    }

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
    if (project.repo) {
      const arrow = document.createElement('span');
      arrow.className = 'card-arrow';
      arrow.setAttribute('aria-hidden', 'true');
      foot.append(tags, arrow);
    } else {
      foot.append(tags);
    }

    inner.append(top, main, foot);
    plane.append(art, inner);
    card.append(plane);
    track.append(card);

    return { card, plane, canvas, seed: 1000 + index * 173 };
  });

  const paintAll = () => cards.forEach((c, i) => paintArt(c.canvas, PROJECTS[i].art, c.seed));

  /* State ------------------------------------------------------------------- */

  const N = cards.length;
  let spacing = 0;
  let maxOffset = 0;
  let offset = 0;
  let target = 0;
  let springVelocity = 0;
  let pointerX = 0;
  let pointerY = 0;
  let currentIndex = 0;
  let wheelSettleTimer = 0;

  const SPRING_RESPONSE = 0.52;
  const SPRING_DAMPING = 0.92;
  const MOMENTUM_DECELERATION = 6.5;
  const MAX_VELOCITY = 3600;

  const measure = () => {
    const previousMaxOffset = maxOffset;
    spacing = N > 1 ? cards[1].card.offsetLeft - cards[0].card.offsetLeft : cards[0].card.offsetWidth;
    const firstCentre = cards[0].card.offsetLeft + cards[0].card.offsetWidth / 2;
    const lastCentre = cards[N - 1].card.offsetLeft + cards[N - 1].card.offsetWidth / 2;
    maxOffset = Math.max(0, lastCentre - firstCentre);
    target = clamp(target, 0, maxOffset);
    if (maxOffset !== previousMaxOffset) {
      offset = clamp(offset, 0, maxOffset);
      springVelocity = 0;
    }
  };

  const snap = () => (spacing ? clamp(Math.round(target / spacing) * spacing, 0, maxOffset) : 0);

  const snapToVelocity = (velocity) => {
    const projected = clamp(
      clamp(offset, 0, maxOffset) + velocity / MOMENTUM_DECELERATION,
      0,
      maxOffset
    );
    return spacing ? clamp(Math.round(projected / spacing) * spacing, 0, maxOffset) : 0;
  };

  const rubberBand = (value) => {
    const dimension = Math.max(window.innerWidth, 1);
    const coefficient = 0.55;
    if (value < 0) {
      const distance = -value;
      return -((distance * coefficient * dimension) / (dimension + coefficient * distance));
    }
    if (value > maxOffset) {
      const distance = value - maxOffset;
      return maxOffset + (distance * coefficient * dimension) / (dimension + coefficient * distance);
    }
    return value;
  };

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
    const velocity = springVelocity;

    const skew = flat ? 0 : clamp(velocity * 0.003, -5, 5);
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

    railFill.style.transform = `scaleX(${maxOffset ? clamp(offset / maxOffset, 0, 1) : 0})`;
    prevBtn.disabled = target <= 0.5;
    nextBtn.disabled = target >= maxOffset - 0.5;
  };

  /* Animation --------------------------------------------------------------- */

  let frame = 0;
  let lastFrameTime = 0;

  const tick = (now) => {
    frame = 0;
    if (dragging) return;

    let remaining = Math.min((now - lastFrameTime) / 1000, 0.05);
    lastFrameTime = now;
    if (remaining <= 0) remaining = 1 / 60;

    const omega = (2 * Math.PI) / SPRING_RESPONSE;
    while (remaining > 0) {
      const dt = Math.min(remaining, 1 / 120);
      const acceleration =
        omega * omega * (target - offset) -
        2 * SPRING_DAMPING * omega * springVelocity;
      springVelocity += acceleration * dt;
      offset += springVelocity * dt;
      remaining -= dt;
    }

    if (Math.abs(target - offset) < 0.15 && Math.abs(springVelocity) < 4) {
      offset = target;
      springVelocity = 0;
    }

    render();
    if (offset !== target || springVelocity !== 0) frame = requestAnimationFrame(tick);
  };

  const start = () => {
    if (document.hidden || reduced.matches) {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      offset = target;
      springVelocity = 0;
      render();
      return;
    }
    if (!frame) {
      lastFrameTime = performance.now();
      frame = requestAnimationFrame(tick);
    }
  };

  const goTo = (value) => {
    window.clearTimeout(wheelSettleTimer);
    wheelSettleTimer = 0;
    target = clamp(value, 0, maxOffset);
    if (reduced.matches && !dragging) {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      offset = target;
      springVelocity = 0;
      render();
      return;
    }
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
      if (dragging) return;
      const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      if (!delta) return;
      event.preventDefault();
      measure();
      const requested = target + delta * (event.deltaMode === 1 ? 18 : 1);
      if (requested < 0 || requested > maxOffset) {
        target = clamp(requested, 0, maxOffset);
        offset = rubberBand(requested);
        springVelocity = 0;
        render();
        start();
      } else {
        goTo(requested);
      }
      window.clearTimeout(wheelSettleTimer);
      wheelSettleTimer = window.setTimeout(() => {
        wheelSettleTimer = 0;
        const velocity = clamp(springVelocity, -MAX_VELOCITY, MAX_VELOCITY);
        goTo(snapToVelocity(velocity));
      }, 110);
    },
    { passive: false }
  );

  let dragging = false;
  let dragX = 0;
  let dragStart = 0;
  let dragStartTarget = 0;
  let dragStartVelocity = 0;
  let lastPointerX = 0;
  let lastPointerTime = 0;
  let dragVelocity = 0;
  let moved = 0;
  let suppressCardClick = false;

  viewport.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || dragging) return;
    dragging = true;
    moved = 0;
    suppressCardClick = false;
    dragX = event.clientX;
    dragStart = offset;
    dragStartTarget = target;
    dragStartVelocity = springVelocity;
    lastPointerX = event.clientX;
    lastPointerTime = performance.now();
    dragVelocity = 0;
    target = offset;
    springVelocity = 0;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    window.clearTimeout(wheelSettleTimer);
    wheelSettleTimer = 0;
    viewport.classList.add('is-dragging');
    if (!event.target.closest?.('a.card-plane')) {
      viewport.setPointerCapture(event.pointerId);
    }
  });

  const updateDrag = (event) => {
    const now = performance.now();
    const elapsed = Math.max((now - lastPointerTime) / 1000, 0.001);
    const deltaX = event.clientX - dragX;
    moved = Math.max(moved, Math.abs(deltaX));
    if (moved > 4) suppressCardClick = true;

    const instantVelocity = -(event.clientX - lastPointerX) / elapsed;
    dragVelocity = clamp(
      dragVelocity * 0.65 + instantVelocity * 0.35,
      -MAX_VELOCITY,
      MAX_VELOCITY
    );
    lastPointerX = event.clientX;
    lastPointerTime = now;

    target = rubberBand(dragStart - deltaX);
    offset = target;
    springVelocity = dragVelocity;
    render();
  };

  document.addEventListener('pointermove', (event) => {
    pointerX = (event.clientX / window.innerWidth) * 2 - 1;
    pointerY = (event.clientY / window.innerHeight) * 2 - 1;

    if (dragging) {
      updateDrag(event);
    } else if (document.hidden === false) {
      start();
    }
  });

  const endDrag = (event) => {
    if (!dragging) return;
    if (event.type === 'pointerup' && event.clientX !== lastPointerX) updateDrag(event);
    dragging = false;
    viewport.classList.remove('is-dragging');

    if (moved <= 4) {
      springVelocity = dragStartVelocity;
      goTo(dragStartTarget);
      return;
    }

    const idleTime = performance.now() - lastPointerTime;
    let velocity = idleTime > 100 ? 0 : dragVelocity * Math.exp(-idleTime / 100);
    if (event.type === 'pointercancel') velocity = 0;
    if ((offset < 0 && velocity < 0) || (offset > maxOffset && velocity > 0)) velocity = 0;

    springVelocity = clamp(velocity, -MAX_VELOCITY, MAX_VELOCITY);
    goTo(snapToVelocity(springVelocity));
  };

  document.addEventListener('pointerup', endDrag);
  document.addEventListener('pointercancel', endDrag);
  viewport.addEventListener('pointerleave', () => {
    pointerX = 0;
    pointerY = 0;
    if (!dragging) start();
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

  const workMusic = document.getElementById('work-music');
  const musicToggle = document.getElementById('music-toggle');

  if (workMusic && musicToggle) {
    let waitingForInteraction = false;

    const removeInteractionListeners = () => {
      document.removeEventListener('pointerdown', startAfterInteraction);
      document.removeEventListener('keydown', startAfterInteraction);
      waitingForInteraction = false;
    };

    const updateMusicToggle = () => {
      musicToggle.setAttribute('aria-pressed', String(!workMusic.paused));
    };

    function startAfterInteraction(event) {
      const target = event.target instanceof Element ? event.target : null;
      if (target && (musicToggle.contains(target) || target.closest('a[href]'))) return;
      removeInteractionListeners();
      startMusic();
    }

    function startMusic() {
      const playAttempt = workMusic.play();
      if (!playAttempt) return;

      playAttempt
        .then(() => {
          removeInteractionListeners();
          updateMusicToggle();
        })
        .catch((error) => {
          updateMusicToggle();
          if (error.name === 'NotAllowedError') {
            if (!waitingForInteraction) {
              waitingForInteraction = true;
              document.addEventListener('pointerdown', startAfterInteraction);
              document.addEventListener('keydown', startAfterInteraction);
            }
          } else {
            console.error('Background music playback failed.', error);
          }
        });
    }

    musicToggle.addEventListener('click', () => {
      if (workMusic.paused) {
        startMusic();
      } else {
        workMusic.pause();
      }
      updateMusicToggle();
    });
    workMusic.addEventListener('play', updateMusicToggle);
    workMusic.addEventListener('pause', updateMusicToggle);
    workMusic.addEventListener('error', () => {
      console.error('Background music could not be loaded.', workMusic.error);
    });

    let fadeOutPromise = null;
    window.fadeWorkMusicForNavigation = () => {
      if (fadeOutPromise) return fadeOutPromise;
      if (workMusic.paused || workMusic.volume === 0) {
        workMusic.pause();
        return Promise.resolve();
      }

      const startVolume = workMusic.volume;
      fadeOutPromise = new Promise((resolve) => {
        const startedAt = performance.now();
        const fadeFrame = (now) => {
          const progress = Math.min((now - startedAt) / 450, 1);
          workMusic.volume = startVolume * (1 - progress);
          if (progress < 1 && !workMusic.paused) {
            requestAnimationFrame(fadeFrame);
            return;
          }

          workMusic.pause();
          workMusic.volume = startVolume;
          fadeOutPromise = null;
          resolve();
        };
        requestAnimationFrame(fadeFrame);
      });
      return fadeOutPromise;
    };

    let externalNavigationPending = false;
    document.addEventListener('click', (event) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target instanceof Element ? event.target : null;
      const link = target?.closest('a[href]');
      if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;

      const destination = new URL(link.href, location.href);
      if (!['http:', 'https:'].includes(destination.protocol) || destination.origin === location.origin) return;

      event.preventDefault();
      if (externalNavigationPending) return;
      externalNavigationPending = true;
      window.fadeWorkMusicForNavigation().then(() => location.assign(destination.href));
    });

    workMusic.volume = 0.18;
    updateMusicToggle();
    startMusic();
  }

  /* Go ---------------------------------------------------------------------- */

  setActive(0);
  syncTheme();
  measure();
  paintAll();
  render();

  // Fonts can change card heights, so re-measure once they land
  if (document.fonts?.ready) document.fonts.ready.then(() => { measure(); render(); });
})();
