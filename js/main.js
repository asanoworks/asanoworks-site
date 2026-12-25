// Use the same device-local time as the DAYT clock.
(() => {
  const root = document.documentElement;
  let nextUpdate, nextMinuteAt;

  function updateHero() {
    const now = new Date();
    const hour = now.getHours();
    const minute = now.getMinutes();
    const owVisible = hour < 5;

    root.dataset.heroTheme = owVisible || hour >= 18 ? 'night' : 'day';
    root.dataset.heroOw = owVisible ? 'visible' : 'hidden';
    root.dataset.heroEyes = hour === 4 && minute >= 20 && minute < 30
      ? 'visible' : 'hidden';

    // Re-evaluate on minute boundaries and when the page resumes.
    clearTimeout(nextUpdate);
    const untilNextMinute = 60000 - now.getSeconds() * 1000 - now.getMilliseconds();
    nextMinuteAt = now.getTime() + untilNextMinute;
    nextUpdate = setTimeout(updateHero, untilNextMinute);
  }

  updateHero();
  // Match hero-heritage.css without fetching the inactive theme or breakpoint.
  const preload = document.createElement('link');
  preload.rel = 'preload';
  preload.as = 'image';
  preload.fetchPriority = 'high';
  const size = matchMedia('(max-width: 768px)').matches ? 'sp' : 'pc';
  preload.href = 'images/hero-heritage-' + root.dataset.heroTheme + '-' + size + '.webp';
  document.head.append(preload);
  window.addEventListener('pageshow', updateHero);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) updateHero();
  });

  // The existing HERO state drives visibility; never infer it from a second clock.
  document.addEventListener('DOMContentLoaded', () => {
    if (!('IntersectionObserver' in window)) return;

    function trackView(eventName, state, targets) {
      const visible = new Set();
      let timer;
      let started;

      function reset() {
        clearTimeout(timer);
        started = undefined;
      }

      function refresh() {
        observer.disconnect();
        observer.takeRecords();
        visible.clear();
        if (!document.hidden) targets.forEach(target => observer.observe(target));
      }

      function check(entries) {
        if (Date.now() >= nextMinuteAt) updateHero();
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.5) {
            visible.add(entry.target);
          } else {
            visible.delete(entry.target);
            reset();
          }
        }
        if (document.hidden || root.dataset[state] !== 'visible' ||
            visible.size !== targets.length) {
          reset();
          return;
        }

        // Re-sample after one second, including any clipping or recent scroll.
        const now = performance.now();
        if (started === undefined) started = now;
        const remaining = 1000 - (now - started);
        if (remaining > 0) {
          clearTimeout(timer);
          timer = setTimeout(() => {
            const pending = observer.takeRecords();
            if (pending.length) check(pending);
            else refresh();
          }, Math.ceil(remaining));
          return;
        }

        reset();
        observer.disconnect();
        document.removeEventListener('visibilitychange', restart);
        try {
          window.gtag?.('event', eventName, { character_name: 'ow', display_theme: document.documentElement.dataset.heroTheme });
        } catch {
          // Analytics must not interrupt the HERO.
        }
      }

      function restart() {
        reset();
        refresh();
      }

      const observer = new IntersectionObserver(check, { threshold: 0.5 });
      document.addEventListener('visibilitychange', restart);
      refresh();
    }

    trackView('ow_view', 'heroOw', [document.getElementById('ow-night')]);
    trackView('ow_red_eye_view', 'heroEyes', [
      document.getElementById('red-eye-left'),
      document.getElementById('red-eye-right')
    ]);
  });
})();

document.addEventListener('DOMContentLoaded', () => {
  const instagram = document.querySelector('.footer-instagram');
  instagram?.addEventListener('click', () => {
    if (typeof window.gtag === 'function') {
      window.gtag('event', 'instagram_click', { link_url: instagram.href });
    }
  });
});
