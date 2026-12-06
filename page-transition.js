(() => {
  'use strict';

  const key = 'page-transition-target';
  const indexLoaderKey = 'index-loading-skip';
  const root = document.documentElement;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const nativeTransitions = 'CSSViewTransitionRule' in window;
  let navigationInProgress = false;
  let resumedLink = null;

  if (!nativeTransitions) {
    window.addEventListener('pageshow', (event) => {
      if (event.persisted) root.classList.remove('page-transitioning');
    });

    if (root.classList.contains('page-transitioning')) {
      if (reducedMotion.matches) {
        root.classList.remove('page-transitioning');
      } else {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => root.classList.remove('page-transitioning'));
        });
      }
    }
  }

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

    if (navigationInProgress) {
      const target = event.target instanceof Element ? event.target : null;
      if (!event.isTrusted && target?.closest('a[href]') === resumedLink) {
        resumedLink = null;
        return;
      }
      event.preventDefault();
      return;
    }

    const target = event.target instanceof Element ? event.target : null;
    const link = target?.closest('a[href]');
    if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;

    const destination = new URL(link.href, location.href);
    if (destination.origin !== location.origin) return;
    if (
      destination.pathname === location.pathname &&
      destination.search === location.search &&
      destination.hash !== location.hash
    ) {
      return;
    }
    if (destination.href === location.href || root.classList.contains('page-transitioning')) return;

    const homeLink = document.querySelector('.site-header .wordmark');
    const indexPath = homeLink ? new URL(homeLink.href, location.href).pathname : '/';
    if (
      destination.pathname === indexPath ||
      destination.pathname === '/' ||
      destination.pathname === '/index.html'
    ) {
      try {
        sessionStorage.setItem(indexLoaderKey, destination.href);
      } catch {}
    }

    if (typeof window.fadeWorkMusicForNavigation === 'function') {
      event.preventDefault();
      if (navigationInProgress) return;
      navigationInProgress = true;

      const useFallbackTransition = !nativeTransitions && !reducedMotion.matches;
      if (useFallbackTransition) {
        try {
          sessionStorage.setItem(key, destination.href);
        } catch {}
        root.classList.add('page-transitioning');
      }

      const navigate = () => {
        if (useFallbackTransition) {
          window.setTimeout(() => location.assign(destination.href), 220);
          return;
        }

        resumedLink = link;
        link.click();
      };

      Promise.resolve()
        .then(window.fadeWorkMusicForNavigation)
        .then(navigate)
        .catch((error) => {
          console.error('Unable to fade background music before navigation.', error);
          navigate();
        });
      return;
    }

    if (nativeTransitions || reducedMotion.matches) return;

    event.preventDefault();
    try {
      sessionStorage.setItem(key, destination.href);
    } catch {}
    root.classList.add('page-transitioning');
    window.setTimeout(() => location.assign(destination.href), 220);
  });
})();
