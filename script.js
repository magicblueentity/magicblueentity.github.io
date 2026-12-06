(() => {
  'use strict';

  const root = document.documentElement;
  const themeToggles = [...document.querySelectorAll('.theme-toggle')];
  const themeColor = document.querySelector('meta[name="theme-color"]');
  const KEY = 'theme';
  const PAPER = { light: '#ffffff', dark: '#0a0a0b' };

  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'light' || saved === 'dark') {
      root.dataset.theme = saved;
    }
  } catch {
    /* storage unavailable */
  }

  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)');

  const isDark = () =>
    root.dataset.theme ? root.dataset.theme === 'dark' : prefersDark.matches;

  /* hCaptcha bakes its theme into the rendered iframe, so a theme change means
     rendering the widget again. Web3Forms renders it once on load; we take it
     over afterwards. If the API is not there yet, the next attempt retries. */
  let captchaWidget = null;

  const themeCaptcha = (dark) => {
    const host = document.querySelector('.h-captcha');
    const api = window.hcaptcha;

    if (!host || !api || typeof api.render !== 'function') return;

    /* Already showing the right theme: nothing to do */
    if (captchaWidget !== null && captchaWidget !== undefined) {
      const iframe = host.querySelector('iframe');
      const shown = iframe && /[?&#]theme=([^&]*)/.exec(iframe.src);
      if (shown && shown[1] === (dark ? 'dark' : 'light')) return;

      try {
        api.remove(captchaWidget);
      } catch {
        /* the widget is gone already */
      }
      host.replaceChildren();
    } else {
      /* First run: clear whatever Web3Forms rendered implicitly */
      const implicit = host.querySelector('iframe');
      if (implicit) {
        try {
          api.remove(0);
        } catch {
          /* nothing to remove */
        }
        host.replaceChildren();
      }
    }

    const sitekey = host.dataset.sitekey;
    if (!sitekey) return;

    const response = document.querySelector('textarea[name="h-captcha-response"]');
    if (response) response.value = '';

    try {
      captchaWidget = api.render(host, {
        sitekey,
        size: window.matchMedia('(max-width: 24rem)').matches ? 'compact' : 'normal',
        theme: dark ? 'dark' : 'light',
        callback: (token) => {
          const field = document.querySelector('textarea[name="h-captcha-response"]');
          if (field) field.value = token;
        },
      });
    } catch {
      captchaWidget = null;
    }
  };

  const syncTheme = () => {
    const dark = isDark();
    if (themeColor) themeColor.content = dark ? PAPER.dark : PAPER.light;
    themeToggles.forEach((toggle) => {
      toggle.setAttribute('aria-pressed', String(dark));
      toggle.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
    });
    themeCaptcha(dark);
  };

  themeToggles.forEach((toggle) => {
    toggle.addEventListener('click', () => {
      root.dataset.theme = isDark() ? 'light' : 'dark';
      try {
        localStorage.setItem(KEY, root.dataset.theme);
      } catch {
        /* storage unavailable */
      }
      syncTheme();
    });
  });

  syncTheme();

  /* The hCaptcha API arrives with Web3Forms' async script, after this runs */
  const retryCaptcha = () => {
    if (!document.querySelector('.h-captcha')) return;
    if (window.hcaptcha && typeof window.hcaptcha.render === 'function') {
      themeCaptcha(isDark());
    } else {
      setTimeout(retryCaptcha, 200);
    }
  };

  retryCaptcha();

  /* Follow the OS while no explicit choice has been made */
  const onSchemeChange = () => {
    if (!root.dataset.theme) syncTheme();
  };

  if (typeof prefersDark.addEventListener === 'function') {
    prefersDark.addEventListener('change', onSchemeChange);
  } else if (typeof prefersDark.addListener === 'function') {
    prefersDark.addListener(onSchemeChange);
  }

  /* Compact navigation: the native popover handles open/close/outside-tap/Escape;
     this only mirrors the state onto the button, then closes it after a link tap */
  const navToggle = document.querySelector('.nav-toggle');
  const nav = document.querySelector('.site-nav');
  const navClose = nav && nav.querySelector('.site-nav-close');

  const alignNavClose = () => {
    if (
      !navToggle ||
      !nav ||
      !navClose ||
      !nav.matches(':popover-open') ||
      !window.matchMedia('(max-width: 34rem)').matches
    ) return;

    const navBounds = nav.getBoundingClientRect();
    const toggleBounds = navToggle.getBoundingClientRect();
    navClose.style.left = `${toggleBounds.left - navBounds.left}px`;
    navClose.style.top = `${toggleBounds.top - navBounds.top}px`;
    navClose.style.right = 'auto';
    navClose.style.width = `${toggleBounds.width}px`;
    navClose.style.height = `${toggleBounds.height}px`;
  };

  const syncNav = (open) => {
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    if (open) requestAnimationFrame(alignNavClose);
  };

  if (navToggle && nav) {
    syncNav(false);
    nav.addEventListener('toggle', (event) => syncNav(event.newState === 'open'));
    nav.addEventListener('click', (event) => {
      if (event.target.closest('a')) nav.hidePopover();
    });
    window.addEventListener('resize', alignNavClose, { passive: true });
  }

  /* Header: invisible over the image, soft bar from 10px down */
  const header = document.querySelector('.site-header');

  if (header) {
    let ticking = false;

    const syncHeader = () => {
      ticking = false;
      header.classList.toggle('is-solid', window.scrollY > 10);
    };

    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(syncHeader);
    };

    syncHeader();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', syncHeader, { passive: true });
  }

  const links = new Map();
  document.querySelectorAll('.site-nav a[href^="#"]').forEach((link) => {
    links.set(link.getAttribute('href').slice(1), link);
  });

  const sections = [...links.keys()]
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  if (sections.length && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          links.forEach((link, id) => {
            const active = id === entry.target.id;
            link.classList.toggle('is-active', active);
            if (active) link.setAttribute('aria-current', 'true');
            else link.removeAttribute('aria-current');
          });
        });
      },
      { rootMargin: '-15% 0px -70% 0px' }
    );
    sections.forEach((section) => observer.observe(section));
  }

  /* Languages: one tablist; click or arrow keys swap the visible panel */
  const langList = document.querySelector('.lang-list');

  if (langList) {
    const tabs = [...langList.querySelectorAll('[role="tab"]')];
    const panels = tabs
      .map((tab) => document.getElementById(tab.getAttribute('aria-controls')))
      .filter(Boolean);
    const transitionClasses = [
      'is-entering-forward',
      'is-entering-backward',
      'is-leaving-forward',
      'is-leaving-backward',
    ];
    let transitionTimer = 0;
    let transitionFrame = 0;

    const select = (tab, focus) => {
      const currentTab = tabs.find((other) => other.getAttribute('aria-selected') === 'true');
      if (currentTab === tab) {
        if (focus) tab.focus();
        return;
      }

      const currentPanel = currentTab
        ? document.getElementById(currentTab.getAttribute('aria-controls'))
        : null;
      const nextPanel = document.getElementById(tab.getAttribute('aria-controls'));
      const movingForward = tabs.indexOf(tab) > tabs.indexOf(currentTab);

      window.clearTimeout(transitionTimer);
      if (transitionFrame) window.cancelAnimationFrame(transitionFrame);
      panels.forEach((panel) => {
        panel.classList.remove(...transitionClasses);
        panel.hidden = panel !== currentPanel;
        panel.removeAttribute('aria-hidden');
      });

      tabs.forEach((other) => {
        const on = other === tab;
        other.setAttribute('aria-selected', String(on));
        other.tabIndex = on ? 0 : -1;
      });

      if (
        !currentPanel ||
        !nextPanel ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ) {
        panels.forEach((panel) => {
          panel.hidden = panel !== nextPanel;
        });
        if (focus) tab.focus();
        return;
      }

      const enteringClass = movingForward ? 'is-entering-forward' : 'is-entering-backward';
      const leavingClass = movingForward ? 'is-leaving-forward' : 'is-leaving-backward';
      nextPanel.hidden = false;
      currentPanel.setAttribute('aria-hidden', 'true');
      nextPanel.classList.add(enteringClass);
      currentPanel.classList.add(leavingClass);

      transitionFrame = window.requestAnimationFrame(() => {
        transitionFrame = window.requestAnimationFrame(() => {
          nextPanel.classList.remove(enteringClass);
          transitionFrame = 0;
        });
      });

      transitionTimer = window.setTimeout(() => {
        currentPanel.hidden = true;
        currentPanel.removeAttribute('aria-hidden');
        currentPanel.classList.remove(leavingClass);
        nextPanel.classList.remove(enteringClass);
        transitionTimer = 0;
      }, 460);

      if (focus) tab.focus();
    };

    tabs.forEach((tab) => {
      tab.addEventListener('click', () => select(tab, false));
      tab.addEventListener('keydown', (event) => {
        const at = tabs.indexOf(tab);
        let next;
        if (event.key === 'ArrowDown') next = (at + 1) % tabs.length;
        else if (event.key === 'ArrowUp') next = (at - 1 + tabs.length) % tabs.length;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = tabs.length - 1;
        else return;
        event.preventDefault();
        select(tabs[next], true);
      });
    });
  }

  /* Contact: post to Web3Forms without leaving the page, and say what happened.
     If anything fails the form still submits normally, so a message is never
     silently lost. */
  const form = document.querySelector('.contact-form');

  if (form) {
    const status = form.querySelector('.form-status');
    const button = form.querySelector('button[type="submit"]');
    const label = button.textContent;

    const say = (text, isError) => {
      status.textContent = text;
      status.classList.toggle('is-error', Boolean(isError));
    };

    /* hCaptcha injects its token field after load, so look it up each submit */
    const captchaField = () => form.querySelector('textarea[name="h-captcha-response"]');

    form.addEventListener('submit', async (event) => {
      event.preventDefault();

      /* Never send without a solved captcha */
      const captcha = captchaField();
      if (!captcha || !captcha.value) {
        say('Please complete the captcha first.', true);
        return;
      }

      button.disabled = true;
      say('Sending…', false);

      try {
        const response = await fetch(form.action, {
          method: 'POST',
          headers: { Accept: 'application/json' },
          body: new FormData(form),
        });
        const result = await response.json();

        if (response.ok && result.success) {
          form.reset();
          const solved = captchaField();
          if (solved) solved.value = '';
          if (window.hcaptcha) window.hcaptcha.reset();
          say('Thanks — your message is on its way.', false);
        } else {
          say(result.message || 'That did not go through. Please try again.', true);
        }
      } catch {
        say('Could not reach the server. Please try again.', true);
      } finally {
        button.disabled = false;
        button.textContent = label;
      }
    });
  }

  const pixelWordmark = document.getElementById('pixel-wordmark');

  if (pixelWordmark) {
    const pixelContext = pixelWordmark.getContext('2d');
    if (pixelContext) {
      const name = 'MagicBlueEntity';
      const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
      const glyphs = {
        M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
        a: ['00000', '01110', '00001', '01111', '10001', '10001', '01111'],
        g: ['00000', '01111', '10001', '10001', '01111', '00001', '01110'],
        i: ['00100', '00000', '01100', '00100', '00100', '00100', '01110'],
        c: ['00000', '00111', '01000', '10000', '10000', '01000', '00111'],
        B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
        l: ['01100', '00100', '00100', '00100', '00100', '00100', '01110'],
        u: ['00000', '10001', '10001', '10001', '10001', '10011', '01101'],
        e: ['00000', '01110', '10001', '11111', '10000', '10001', '01110'],
        E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
        n: ['00000', '11110', '10001', '10001', '10001', '10001', '10001'],
        t: ['00100', '00100', '01110', '00100', '00100', '00100', '00110'],
        y: ['00000', '10001', '10001', '01111', '00001', '00001', '01110'],
      };
      const letterGap = 0.55;
      const glyphsInName = name.split('').map((character) => {
        const rows = glyphs[character];
        let left = 4;
        let right = 0;
        rows.forEach((row) => {
          for (let column = 0; column < row.length; column += 1) {
            if (row[column] === '1') {
              left = Math.min(left, column);
              right = Math.max(right, column);
            }
          }
        });
        return { rows, left, right, width: right - left + 1 };
      });
      const columns =
        glyphsInName.reduce((total, glyph) => total + glyph.width, 0) +
        letterGap * (glyphsInName.length - 1);
      let width = 0;
      let height = 0;
      let pixels = [];
      let cellWidth = 0;
      let cellHeight = 0;
      let pointerX = -1000;
      let pointerY = -1000;
      let pointerActive = false;
      let dragging = false;
      let dragMoved = false;
      let longPressActive = false;
      let pressStartedAt = 0;
      let dragStartX = 0;
      let dragStartY = 0;
      let grabbedPixels = new Map();
      let bursts = [];
      let frame = 0;
      const burstDuration = 1050;
      const gravityDelay = 260;

      const polygon = (points, color) => {
        pixelContext.beginPath();
        pixelContext.moveTo(points[0][0], points[0][1]);
        for (let i = 1; i < points.length; i += 1) {
          pixelContext.lineTo(points[i][0], points[i][1]);
        }
        pixelContext.closePath();
        pixelContext.fillStyle = color;
        pixelContext.fill();
      };

      const scheduleDraw = () => {
        if (frame) return;
        frame = window.requestAnimationFrame(() => {
          frame = 0;
          drawWordmark(true);
        });
      };

      const drawWordmark = (animate) => {
        pixelContext.clearRect(0, 0, width, height);
        if (!width || !height || !pixels.length) return;

        const now = performance.now();
        bursts = bursts.filter((activeBurst) => now - activeBurst.startedAt < burstDuration);
        const burstReach = Math.max(width * 0.82, cellWidth * 36);

        const glow = pixelContext.createRadialGradient(
          width / 2,
          height / 2,
          0,
          width / 2,
          height / 2,
          width * 0.48
        );
        glow.addColorStop(0, 'rgba(63, 117, 230, 0.22)');
        glow.addColorStop(1, 'rgba(63, 117, 230, 0)');
        pixelContext.fillStyle = glow;
        pixelContext.fillRect(0, 0, width, height);

        const front = pixelContext.createLinearGradient(0, height * 0.35, width, height);
        front.addColorStop(0, '#c6dcff');
        front.addColorStop(0.28, '#a6c5ff');
        front.addColorStop(0.58, '#78a4ff');
        front.addColorStop(1, '#5b7cff');
        let moving = false;
        const dragOffsetX = pointerX - dragStartX;
        const dragOffsetY = pointerY - dragStartY;
        const holdTime = dragging ? now - pressStartedAt : 0;
        const gravityStrength = Math.min(1, Math.max(0, (holdTime - gravityDelay) / 650));

        pixels.forEach((pixel) => {
          const centerX = pixel.originX + cellWidth / 2;
          const centerY = pixel.originY + cellHeight / 2;
          const dx = centerX - pointerX;
          const dy = centerY - pointerY;
          const distance = Math.hypot(dx, dy);
          const influence =
            pointerActive && animate && !dragging ? Math.max(0, 1 - distance / 185) : 0;
          const dragWeight = dragging ? grabbedPixels.get(pixel) || 0 : 0;
          const gravityInfluence =
            animate && dragging && !dragWeight
              ? Math.max(0, 1 - distance / 360) * gravityStrength
              : 0;
          const direction = distance || 1;
          const ripple = Math.sin(distance * 0.06 + pixel.phase) * influence;
          let burstInfluence = 0;
          let burstDirectionX = 0;
          let burstDirectionY = 0;

          if (animate) {
            bursts.forEach((activeBurst) => {
              const burstAge = Math.min(1, (now - activeBurst.startedAt) / burstDuration);
              const burstDx = centerX - activeBurst.x;
              const burstDy = centerY - activeBurst.y;
              const burstDistance = Math.hypot(burstDx, burstDy);
              const attack = Math.min(1, burstAge / 0.075);
              const release = Math.max(
                0,
                1 - Math.max(0, burstAge - 0.075) / (1 - 0.075)
              );
              const strength = Math.max(0, 1 - burstDistance / burstReach) * attack * release;

              if (strength > burstInfluence) {
                burstInfluence = strength;
                const angle =
                  Math.atan2(burstDy, burstDx) + Math.sin(pixel.phase * 1.3) * 0.45;
                burstDirectionX = Math.cos(angle);
                burstDirectionY = Math.sin(angle);
              }
            });
          }

          const targetOffsetX =
            (dx / direction) * influence * 23 +
            ripple * 4 +
            burstDirectionX * burstInfluence * 250 +
            (-dx / direction) * gravityInfluence * 90 +
            dragOffsetX * dragWeight;
          const targetOffsetY =
            (dy / direction) * influence * 17 +
            ripple * 3 +
            burstDirectionY * burstInfluence * 200 +
            (-dy / direction) * gravityInfluence * 70 +
            dragOffsetY * dragWeight;
          const targetDepth =
            influence * (cellWidth * 3) +
            burstInfluence * (cellWidth * 7) +
            gravityInfluence * (cellWidth * 1.5) +
            Math.max(0, ripple) * cellWidth;
          const response = dragWeight > 0 ? 0.58 : burstInfluence > 0.05 ? 0.5 : 0.27;
          pixel.offsetX += (targetOffsetX - pixel.offsetX) * response;
          pixel.offsetY += (targetOffsetY - pixel.offsetY) * response;
          pixel.depth += (targetDepth - pixel.depth) * response;

          if (
            Math.abs(targetOffsetX - pixel.offsetX) > 0.15 ||
            Math.abs(targetOffsetY - pixel.offsetY) > 0.15 ||
            Math.abs(targetDepth - pixel.depth) > 0.15
          ) {
            moving = true;
          }

          const x = pixel.originX + pixel.offsetX;
          const y = pixel.originY + pixel.offsetY;
          const blockWidth = cellWidth * 0.82;
          const blockHeight = cellHeight * 0.82;
          const extrusion = cellWidth * 0.48 + pixel.depth * 0.42;
          const frontColor = Math.max(influence, burstInfluence) > 0.16 ? '#ffffff' : front;

          polygon([
            [x, y],
            [x + extrusion, y - extrusion * 0.55],
            [x + blockWidth + extrusion, y - extrusion * 0.55],
            [x + blockWidth, y],
          ], '#a9c7ff');
          polygon([
            [x + blockWidth, y],
            [x + blockWidth + extrusion, y - extrusion * 0.55],
            [x + blockWidth + extrusion, y + blockHeight - extrusion * 0.55],
            [x + blockWidth, y + blockHeight],
          ], '#31549b');
          pixelContext.fillStyle = frontColor;
          pixelContext.fillRect(x, y, blockWidth, blockHeight);
        });

        if ((bursts.length || dragging) && animate) moving = true;
        if (moving) scheduleDraw();
      };

      const resizeWordmark = () => {
        const bounds = pixelWordmark.getBoundingClientRect();
        if (!bounds.width || !bounds.height) return;

        width = bounds.width;
        height = bounds.height;
        const scale = Math.min(window.devicePixelRatio || 1, 2);
        pixelWordmark.width = Math.round(width * scale);
        pixelWordmark.height = Math.round(height * scale);
        pixelContext.setTransform(scale, 0, 0, scale, 0, 0);

        cellWidth = Math.min(12.2, (width - 32) / columns);
        cellHeight = cellWidth * 1.45;
        const textWidth = columns * cellWidth;
        const textHeight = 7 * cellHeight;
        const left = (width - textWidth) / 2;
        const top = (height - textHeight) / 2;
        pixels = [];
        let columnOffset = 0;
        glyphsInName.forEach((glyph, characterIndex) => {
          glyph.rows.forEach((row, rowIndex) => {
            for (let column = glyph.left; column <= glyph.right; column += 1) {
              if (row[column] === '1') {
                pixels.push({
                  originX: left + (columnOffset + column - glyph.left) * cellWidth,
                  originY: top + rowIndex * cellHeight,
                  offsetX: 0,
                  offsetY: 0,
                  depth: 0,
                  phase: (characterIndex * 5 + rowIndex * 3 + column) * 0.7,
                });
              }
            }
          });
          columnOffset += glyph.width + letterGap;
        });
        pointerActive = false;
        bursts = [];
        drawWordmark(false);
      };

      const triggerBurst = (x, y) => {
        if (motionPreference.matches) return;
        bursts.push({ x, y, startedAt: performance.now() });
        scheduleDraw();
      };

      pixelWordmark.addEventListener('pointermove', (event) => {
        if (motionPreference.matches || event.pointerType === 'touch') return;
        const bounds = pixelWordmark.getBoundingClientRect();
        pointerX = event.clientX - bounds.left;
        pointerY = event.clientY - bounds.top;
        pointerActive = true;
        if (
          dragging &&
          event.pointerType === 'mouse' &&
          Math.hypot(pointerX - dragStartX, pointerY - dragStartY) > 5
        ) {
          dragMoved = true;
        }
        scheduleDraw();
      });

      pixelWordmark.addEventListener('pointerdown', (event) => {
        if (motionPreference.matches || event.pointerType !== 'mouse' || event.button !== 0) return;
        const bounds = pixelWordmark.getBoundingClientRect();
        pointerX = event.clientX - bounds.left;
        pointerY = event.clientY - bounds.top;
        pointerActive = true;
        dragging = true;
        dragMoved = false;
        longPressActive = false;
        pressStartedAt = performance.now();
        dragStartX = pointerX;
        dragStartY = pointerY;
        grabbedPixels = new Map();
        let nearestPixel = null;
        let nearestDistance = Infinity;
        const grabRadius = cellWidth * 5.5;
        pixels.forEach((pixel) => {
          const centerX = pixel.originX + pixel.offsetX + cellWidth / 2;
          const centerY = pixel.originY + pixel.offsetY + cellHeight / 2;
          const distance = Math.hypot(centerX - pointerX, centerY - pointerY);
          if (distance < nearestDistance) {
            nearestPixel = pixel;
            nearestDistance = distance;
          }
          if (distance <= grabRadius) {
            grabbedPixels.set(pixel, Math.max(0.35, 1 - distance / grabRadius));
          }
        });
        if (!grabbedPixels.size && nearestPixel) grabbedPixels.set(nearestPixel, 1);
        pixelWordmark.setPointerCapture(event.pointerId);
        scheduleDraw();
      });

      const endDrag = (event) => {
        longPressActive = performance.now() - pressStartedAt >= gravityDelay;
        dragging = false;
        pointerActive = false;
        grabbedPixels.clear();
        if (pixelWordmark.hasPointerCapture(event.pointerId)) {
          pixelWordmark.releasePointerCapture(event.pointerId);
        }
        scheduleDraw();
      };

      pixelWordmark.addEventListener('pointerup', endDrag);
      pixelWordmark.addEventListener('pointercancel', (event) => {
        endDrag(event);
        dragMoved = false;
        longPressActive = false;
      });

      pixelWordmark.addEventListener('pointerleave', () => {
        pointerActive = false;
        scheduleDraw();
      });

      pixelWordmark.addEventListener('click', (event) => {
        const bounds = pixelWordmark.getBoundingClientRect();
        const isKeyboard = event.detail === 0;
        if (!isKeyboard && (dragMoved || longPressActive)) {
          dragMoved = false;
          longPressActive = false;
          return;
        }
        triggerBurst(
          isKeyboard ? width / 2 : event.clientX - bounds.left,
          isKeyboard ? height / 2 : event.clientY - bounds.top
        );
      });

      pixelWordmark.addEventListener('keydown', (event) => {
        if ((event.key !== 'Enter' && event.key !== ' ') || event.repeat) return;
        event.preventDefault();
        triggerBurst(width / 2, height / 2);
      });

      window.addEventListener('resize', resizeWordmark);
      resizeWordmark();
    }
  }

  const year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());

  const indexLoader = document.getElementById('index-loader');
  if (indexLoader && document.documentElement.classList.contains('show-index-loader')) {
    const root = document.documentElement;
    const ring = indexLoader.querySelector('.index-loader-ring-fill');
    const heroIntro = document.getElementById('hero-intro');
    let pageLoaded = document.readyState === 'complete';
    let ringFilled = !ring || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (ring && !ringFilled && Number.parseFloat(getComputedStyle(ring).strokeDashoffset) === 0) {
      ringFilled = true;
    }
    let finished = false;
    const startHeroIntro = () => {
      if (!heroIntro || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      const banner = document.querySelector('.banner');
      const quote = heroIntro.querySelector('.hero-intro-quote');
      const quoteTextElement = heroIntro.querySelector('.hero-intro-quote-text');
      const attributionElement = heroIntro.querySelector('.hero-intro-attribution');
      const quoteText = heroIntro.dataset.quote.trim();
      const attribution = heroIntro.dataset.attribution.trim();
      if (!banner) return;

      if (quote && quoteTextElement && quoteText) {
        quoteTextElement.textContent = quoteText;
        if (attributionElement && attribution) {
          attributionElement.textContent = attribution;
        }
        quote.hidden = false;
      }

      root.classList.add('hero-intro-active');

      const finishZoom = () => {
        if (!heroIntro.classList.contains('is-zooming')) return;
        heroIntro.classList.add('is-ending');
        window.setTimeout(() => {
          root.classList.remove('hero-intro-active');
          heroIntro.classList.remove('is-quote-visible', 'is-zooming', 'is-ending');
          heroIntro.style.removeProperty('left');
          heroIntro.style.removeProperty('top');
          heroIntro.style.removeProperty('width');
          heroIntro.style.removeProperty('height');
        }, 260);
      };

      const zoomToBanner = () => {
        const bannerBounds = banner.getBoundingClientRect();
        heroIntro.classList.add('is-zooming');
        heroIntro.style.left = `${bannerBounds.left}px`;
        heroIntro.style.top = `${bannerBounds.top}px`;
        heroIntro.style.width = `${bannerBounds.width}px`;
        heroIntro.style.height = `${bannerBounds.height}px`;
        window.setTimeout(finishZoom, 1200);
      };

      if (quote && quoteText) {
        window.setTimeout(() => heroIntro.classList.add('is-quote-visible'), 380);
        window.setTimeout(zoomToBanner, 3300);
      } else {
        window.setTimeout(zoomToBanner, 900);
      }
    };

    const hideLoader = () => {
      if (finished || !pageLoaded || !ringFilled) return;
      finished = true;
      root.classList.add('index-loader-done');
      startHeroIntro();
    };

    if (!pageLoaded) {
      window.addEventListener('load', () => {
        pageLoaded = true;
        hideLoader();
      }, { once: true });
    }

    if (!ringFilled) {
      ring.addEventListener('animationend', () => {
        ringFilled = true;
        hideLoader();
      }, { once: true });
    }

    window.setTimeout(() => {
      pageLoaded = true;
      ringFilled = true;
      hideLoader();
    }, 4000);
    hideLoader();
  }
})();
