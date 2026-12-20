(() => {
  const root = document.documentElement;
  const button = document.querySelector('.jerk-talk');
  const image = button.querySelector('img');
  const bubble = document.querySelector('.jerk-bubble');
  const text = bubble.querySelector('span');
  const night = () => root.dataset.heroTheme === 'night';
  let viewed = false;
  let step = 0;
  let lastClick = 0;
  let hideTimer;

  function track(event, step, dialogue) {
    window.gtag?.('event', event, { step, dialogue });
  }

  function checkView() {
    if (viewed || !night() || document.hidden || !image.naturalWidth) return;
    const rect = image.getBoundingClientRect();
    if (!rect.width || rect.bottom <= 0 || rect.top >= innerHeight ||
        rect.right <= 0 || rect.left >= innerWidth) return;
    viewed = true;
    observer.disconnect();
    track('jerkman_view', 0, '');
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
    step = now - lastClick >= 30000 ? 1 : step % 3 + 1;
    lastClick = now;
    const dialogue = step === 1 ? 'Yuh waan chicken?' :
      step === 2 ? 'Leg or thigh?' :
      Math.random() < 0.5 ? 'Soon come!' : "Hol\x27 on nuh!";
    clearTimeout(hideTimer);
    dismiss();
    // Restart the pop even when a second activation arrives mid-animation.
    void bubble.offsetWidth;
    text.textContent = dialogue;
    bubble.classList.add('speaking');
    hideTimer = setTimeout(dismiss, 3300);
    track('jerkman_click', step, dialogue);
  });
})();
