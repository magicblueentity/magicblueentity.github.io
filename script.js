(() => {
  'use strict';

  const root = document.documentElement;
  const toggle = document.querySelector('.theme-toggle');
  const KEY = 'theme';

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

  if (toggle) {
    toggle.addEventListener('click', () => {
      root.dataset.theme = isDark() ? 'light' : 'dark';
      try {
        localStorage.setItem(KEY, root.dataset.theme);
      } catch {
        /* storage unavailable */
      }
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
            link.classList.toggle('is-active', id === entry.target.id);
          });
        });
      },
      { rootMargin: '-15% 0px -70% 0px' }
    );
    sections.forEach((section) => observer.observe(section));
  }

  const year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());
})();
