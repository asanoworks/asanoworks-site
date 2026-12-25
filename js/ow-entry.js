(() => {
  const entry_source = document.currentScript.dataset.source;
  document.querySelectorAll('a[href="dr-ow/"], a[href="dr-ow/#plans"]').forEach(link => {
    link.addEventListener('click', () => {
      try {
        window.gtag?.('event', 'dr_ow_entry_click', { entry_source });
      } catch { /* Keep navigation available. */ }
    });
  });
})();
