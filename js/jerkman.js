(() => {
  const root = document.documentElement;
  const night = () => root.dataset.heroTheme === 'night';

  function setupCharacter(button, name, lines) {
    const image = button.querySelector('img');
    const bubble = button.parentElement.querySelector('[role="status"]');
    const text = bubble.querySelector('span');
    let viewed = false;
    let step = 0;
    let lastClick = 0;
    let hideTimer;

    function track(event, step, dialogue) {
      try {
        window.gtag?.('event', event, {
          character_name: name, display_theme: root.dataset.heroTheme, step, dialogue
        });
      } catch { /* Keep the character interactive. */ }
    }

    function checkView() {
      if (viewed || !night() || document.hidden || !image.naturalWidth) return;
      const rect = image.getBoundingClientRect();
      if (!rect.width || rect.bottom <= 0 || rect.top >= innerHeight ||
          rect.right <= 0 || rect.left >= innerWidth) return;
      viewed = true;
      observer.disconnect();
      track(name + '_view', 0, '');
    }

    const observer = new IntersectionObserver(checkView, { threshold: [0, 0.01] });
    observer.observe(image);
    image.addEventListener('load', checkView);
    document.addEventListener('visibilitychange', checkView);
    window.addEventListener('pageshow', checkView);

    function dismiss() {
      bubble.classList.remove('speaking');
      text.textContent = '';
    }

    new MutationObserver(() => {
      if (night()) {
        checkView();
      } else {
        clearTimeout(hideTimer);
        dismiss();
        step = 0;
      }
    }).observe(root, { attributes: true, attributeFilter: ['data-hero-theme'] });

    button.addEventListener('click', () => {
      if (!night()) return;
      checkView();
      const now = Date.now();
      step = now - lastClick >= 30000 ? 1 : step % lines.length + 1;
      lastClick = now;
      const line = lines[step - 1];
      const dialogue = typeof line === 'function' ? line() : line;
      clearTimeout(hideTimer);
      dismiss();
      // Restart the pop even when a second activation arrives mid-animation.
      void bubble.offsetWidth;
      text.textContent = dialogue;
      bubble.classList.add('speaking');
      hideTimer = setTimeout(dismiss, 3300);
      track(name + '_click', step, dialogue);
    });
  }

  setupCharacter(document.querySelector('.jerk-talk'), 'jerkman', [
    'Yuh waan chicken?',
    'Leg or thigh?',
    () => Math.random() < 0.5 ? 'Soon come!' : "Hol' on nuh!"
  ]);

  setupCharacter(document.querySelector('.demekin-talk'), 'demekin', [
    'Wah gwaan, Japanese!',
    'Mi show yuh round!',
    'Thirty dollar!',
    'US, yuh know!'
  ]);
})();
