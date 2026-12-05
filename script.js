(() => {
  'use strict';

  const root = document.documentElement;
  const toggle = document.querySelector('.theme-toggle');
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

  const syncTheme = () => {
    const dark = isDark();
    if (themeColor) themeColor.content = dark ? PAPER.dark : PAPER.light;
    if (toggle) {
      toggle.setAttribute('aria-pressed', String(dark));
      toggle.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
    }
  };

  if (toggle) {
    toggle.addEventListener('click', () => {
      root.dataset.theme = isDark() ? 'light' : 'dark';
      try {
        localStorage.setItem(KEY, root.dataset.theme);
      } catch {
        /* storage unavailable */
      }
      syncTheme();
    });
  }

  syncTheme();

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

  const syncNav = (open) => {
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  };

  if (navToggle && nav) {
    syncNav(false);
    nav.addEventListener('toggle', (event) => syncNav(event.newState === 'open'));
    nav.addEventListener('click', (event) => {
      if (event.target.closest('a')) nav.hidePopover();
    });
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

    const select = (tab, focus) => {
      tabs.forEach((other) => {
        const on = other === tab;
        other.setAttribute('aria-selected', String(on));
        other.tabIndex = on ? 0 : -1;
        const panel = document.getElementById(other.getAttribute('aria-controls'));
        if (panel) panel.hidden = !on;
      });
      if (focus) tab.focus();
    };

    tabs.forEach((tab) => {
      tab.addEventListener('click', () => select(tab, false));
      tab.addEventListener('keydown', (event) => {
        const at = tabs.indexOf(tab);
        let next;
        if (event.key === 'ArrowDown' || event.key === 'ArrowRight') next = (at + 1) % tabs.length;
        else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') next = (at - 1 + tabs.length) % tabs.length;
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

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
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

  const year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());
})();
