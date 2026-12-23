// Use the same device-local time as the DAYT clock.
(() => {
  const root = document.documentElement;
  let nextUpdate;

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
    nextUpdate = setTimeout(updateHero, untilNextMinute);
  }

  updateHero();
  window.addEventListener('pageshow', updateHero);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) updateHero();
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
