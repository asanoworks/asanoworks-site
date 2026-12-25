(() => {
  const root = document.documentElement;
  const cast = [
    ['perfect','day','果物売り',['Fresh fruit! Sweet like sugar!', 'Mango nice today, boss!', 'Mi nah sell no sour ting!', 'Buy two, get a smile free!']],
    ['girls','night','立ち話中の3人',['Look pon him deh!', 'A who dat?!', 'Gyal, yuh serious?']],
    ['rasta','night','ラスタマン',['Every mikkle mek a mukkle.', 'One-one coco full basket.', 'Tek bad tings mek laugh.', 'Donkey seh di world nuh level.']]
  ];
  // Keep the spoken line intact for analytics. Break only the displayed text.
  const breaks = { perfect: [2, 2, 3, 2], rasta: [2, 2, 3, 2] };
  const outlines = {
    perfect: 'M13 16 Q25 5 62 6 C105 2 167 3 185 14 Q202 24 195 42 Q202 54 220 58 Q202 61 189 56 Q179 74 151 74 C115 80 47 79 23 70 Q2 62 5 36 Q5 23 13 16Z',
    rasta: 'M4 36 Q22 30 32 21 Q39 5 75 6 C119 2 195 3 229 7 Q259 10 259 38 C261 67 237 74 215 74 Q130 79 64 74 Q34 72 30 45 Q17 44 4 36Z'
  };
  // Three continuous contours, with the tail leaving the lower edge at each speaker.
  const tails = [
    'Q186 60 140 62 Q130 75 112 82 Q121 72 120 63',
    'Q188 60 154 61 Q153 72 148 83 Q146 72 136 62',
    'Q203 62 199 61 Q195 73 181 82 Q186 70 180 62'
  ];
  const mobileTails = [
    'Q186 60 129 62 Q130 72 135 82 Q121 75 111 63',
    'Q188 60 163 61 Q158 73 157 82 Q151 70 144 62',
    'Q203 62 198 61 Q196 73 183 82 Q186 70 179 62'
  ];
  const mobile = matchMedia('(max-width: 768px)');
  function girlsOutline(step) {
    return 'M13 16 Q25 5 62 6 C105 2 181 3 199 14 Q226 30 210 51 ' +
      (mobile.matches ? mobileTails : tails)[step] + ' C103 67 47 69 23 61 Q2 54 5 34 Q5 23 13 16Z';
  }
  for (const [name, theme, label, lines] of cast) {
    const host = document.querySelector(name === 'rasta' ? '.contact-copy' : '.about');
    if (!host || host.querySelector('.street-' + name)) continue;
    const scene = document.createElement('div');
    scene.className = 'street street-' + name;
    scene.innerHTML = '<button type="button"><img loading="lazy" decoding="async" alt=""></button><div class="speech" role="status" aria-atomic="true" lang="jam"></div>';
    const button = scene.querySelector('button');
    const img = button.firstChild;
    img.width = name === 'perfect' ? 795 : 353;
    img.height = 530;
    button.setAttribute('aria-label', label + 'と話す');
    const bubble = scene.lastChild;
    const width = name === 'rasta' ? 264 : 224;
    bubble.innerHTML = `<svg viewBox="0 0 ${width} ${name === 'girls' ? 86 : 82}" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path/></svg><span></span>`;
    const path = bubble.querySelector('path');
    const text = bubble.querySelector('span');
    let timer, last = -1, clicked = 0, viewed = false;
    function track(type, step, dialogue) {
      try {
        window.gtag?.('event', name + '_' + type, {
          character_name: name, display_theme: theme, step, dialogue
        });
      } catch { /* Keep the character interactive. */ }
    }
    if (name === 'girls') {
      mobile.addEventListener('change', () => {
        if (text.textContent) path.setAttribute('d', girlsOutline(last));
      });
    }
    function view() {
      if (viewed || scene.hidden || document.hidden || !img.naturalWidth) return;
      const r = img.getBoundingClientRect();
      if (!r.width || r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth) return;
      viewed = true;
      observer?.disconnect();
      track('view', 0, '');
    }
    const observer = window.IntersectionObserver ? new IntersectionObserver(view) : null;
    function clear() {
      clearTimeout(timer);
      bubble.classList.remove('speaking');
      text.textContent = '';
    }
    function sync() {
      scene.hidden = root.dataset.heroTheme !== theme;
      if (scene.hidden) { clear(); last = -1; return; }
      if (!img.hasAttribute('src')) img.src = 'images/street-' + name + '.webp';
      view();
    }
    img.addEventListener('load', view);
    document.addEventListener('visibilitychange', view);
    window.addEventListener('pageshow', view);
    button.addEventListener('keydown', e => { if (e.key === 'Escape') clear(); });
    button.addEventListener('click', () => {
      if (scene.hidden) return;
      view();
      const now = Date.now();
      if (name === 'girls') {
        last = now - clicked >= 30000 ? 0 : (last + 1) % lines.length;
      } else {
        const pick = Math.floor(Math.random() * (lines.length - (last >= 0 ? 1 : 0)));
        last = last >= 0 && pick >= last ? pick + 1 : pick;
      }
      clicked = now;
      clear();
      void bubble.offsetWidth;
      path.setAttribute('d', name === 'girls' ? girlsOutline(last) : outlines[name]);
      const words = lines[last].split(' ');
      const split = breaks[name]?.[last];
      text.textContent = split
        ? words.slice(0, split).join(' ') + '\n' + words.slice(split).join(' ')
        : lines[last];
      bubble.classList.add('speaking');
      timer = setTimeout(clear, 3300);
      track('click', last + 1, lines[last]);
    });
    if (name === 'rasta') host.append(scene); else host.prepend(scene);
    sync();
    observer?.observe(img);
    new MutationObserver(sync).observe(root, {attributes:true, attributeFilter:['data-hero-theme']});
  }
})();
