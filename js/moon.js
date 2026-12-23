(() => {
  const root = document.documentElement;
  const hero = document.querySelector('.hero');
  const logo = hero.querySelector('#hero-logo-img');
  const clock = hero.querySelector('.dayt-clock');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const moon = document.createElement('canvas');
  moon.className = 'hero-moon';
  moon.setAttribute('aria-hidden', 'true');
  moon.hidden = true;
  moon.width = moon.height = 320;
  hero.append(moon);
  const ctx = moon.getContext('2d');
  if (!ctx) return;

  const day = 86400000;
  const period = 29.53058886;
  const radians = Math.PI / 180;
  const sin = deg => Math.sin(deg * radians);
  const wrap = deg => ((deg % 360) + 360) % 360;

  // Geocentric longitude difference. Meeus, Astronomical Algorithms,
  // chapters 25 and 47: low-precision Sun and leading lunar terms.
  function elongation(ms) {
    const t = (ms + 69000 - Date.UTC(2000, 0, 1, 12)) / (36525 * day);
    const l = 218.3164477 + 481267.88123421*t - 0.0015786*t*t;
    const d = 297.8501921 + 445267.1114034*t - 0.0018819*t*t;
    const m = 357.5291092 + 35999.0502909*t - 0.0001536*t*t;
    const p = 134.9633964 + 477198.8675055*t + 0.0087414*t*t;
    const f = 93.272095 + 483202.0175233*t - 0.0036539*t*t;
    const e = 1 - 0.002516*t - 0.0000074*t*t;
    const sun = 280.46646 + 36000.76983*t + 0.0003032*t*t
      + (1.914602 - 0.004817*t)*sin(m) + 0.019993*sin(2*m) + 0.000289*sin(3*m);
    const lunar = l + 6.288774*sin(p) + 1.274027*sin(2*d-p) + 0.658314*sin(2*d)
      + 0.213618*sin(2*p) - 0.185116*e*sin(m) - 0.114332*sin(2*f)
      + 0.058793*sin(2*d-2*p) + 0.057066*e*sin(2*d-m-p) + 0.053322*sin(2*d+p)
      + 0.045758*e*sin(2*d-m) - 0.040923*e*sin(m-p) - 0.034720*sin(d)
      - 0.030383*e*sin(m+p) + 0.015327*sin(2*d-2*f) - 0.012528*sin(p+2*f)
      + 0.010980*sin(p-2*f) + 0.010675*sin(4*d-p) + 0.010034*sin(3*p)
      + 0.008548*sin(4*d-2*p) - 0.007888*e*sin(2*d+m-p);
    return wrap(lunar - sun);
  }

  function phaseAt(ms) {
    const angle = elongation(ms);
    // Refine elapsed days since conjunction, rather than assuming uniform motion.
    let age = angle * period / 360;
    for (let i = 0; i < 5; i++) {
      const residual = wrap(elongation(ms - age * day) + 180) - 180;
      age += residual * period / 360;
    }
    return { angle, age, dark: age < .23 || angle > 357 };
  }

  // Prepare the unmasked surface once. Never show a partial or failed image.
  let texture, requested = false;
  function loadSurface() {
    if (requested) return;
    requested = true;
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => {
      const size = 560;
      const sheet = document.createElement('canvas');
      sheet.width = sheet.height = size;
      const g = sheet.getContext('2d');
      if (!g) return;
      g.fillStyle = '#ffeac1';
      g.fillRect(0, 0, size, size);
      const inset = -size * .01;
      g.imageSmoothingQuality = 'high';
      g.drawImage(image, inset, inset, size * 1.02, size * 1.02);
      g.globalCompositeOperation = 'screen';
      g.fillStyle = 'rgba(255,249,228,0.23)';
      g.fillRect(0, 0, size, size);
      texture = sheet;
      lastMinute = undefined;
      update();
    };
    image.onerror = () => { moon.hidden = true; };
    image.src = 'images/moon-vintage.webp';
  }

  function paint(angle) {
    const radius = moon.width / 2;
    const c = Math.cos(angle * radians);
    ctx.clearRect(0,0,moon.width,moon.height);
    ctx.save();
    ctx.translate(radius,radius);
    if (angle > 180) ctx.scale(-1,1);
    ctx.beginPath();
    ctx.arc(0,0,radius,-Math.PI/2,Math.PI/2);
    ctx.ellipse(0,0,Math.abs(c)*radius,radius,0,Math.PI/2,-Math.PI/2,c>0);
    ctx.clip();
    // Mirror the terminator only; keep the original lunar features oriented.
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(texture, 0, 0, moon.width, moon.height);
    ctx.restore();
  }

  // Keep the path above the visible tip of Ow even before it appears.
  function place(progress) {
    const frame = hero.getBoundingClientRect();
    const mark = logo.getBoundingClientRect();
    const dial = clock.getBoundingClientRect();
    const w = frame.width;
    const small = w <= 768;
    const ceiling = small ? dial.bottom - frame.top + 7 : 16;
    // Ow square: 327/420, bottom -197/420, first opaque row 259/2000.
    const floor = mark.bottom - frame.top - mark.width * (327*(1-259/2000)-197)/420 - 9;
    const size = Math.min(small ? 34 : 140, w * (small ? .096 : 130/1762),
      (floor-ceiling) * (small ? .76 : .70));
    if (size < 12) { moon.hidden = true; return; }
    const left = w * .14;
    const right = small ? w*.86 : Math.min(w*.86, dial.left-frame.left-size/2-18);
    const u = 2*progress-1;
    const x = w/2 + u*(u < 0 ? w/2-left : right-w/2);
    const top = Math.max(ceiling + size/2, small ? 0 : innerHeight*.094);
    const bottom = Math.min(floor-size/2, small ? floor : innerHeight*.22);
    const y = Math.min(top,bottom) + Math.max(0,bottom-top)*u*u;
    moon.style.width = size + 'px';
    moon.style.transform = 'translate3d(' + (x-size/2) + 'px,' + (y-size/2) + 'px,0)';
    moon.hidden = false;
  }

  let timer, lastMinute, phase, fixedProgress;
  function update() {
    clearTimeout(timer);
    if (document.hidden || root.dataset.heroTheme !== 'night') {
      moon.hidden = true;
      fixedProgress = undefined;
      return;
    }
    const now = new Date();
    const elapsed = ((now.getHours()+6)%24)*3600 + now.getMinutes()*60 + now.getSeconds();
    if (elapsed >= 39600) { moon.hidden = true; return; }
    const minute = Math.floor(now.getTime()/60000);
    const phaseChanged = minute !== lastMinute;
    if (phaseChanged) {
      phase = phaseAt(now.getTime());
      lastMinute = minute;
    }
    const progress = elapsed / 39600;
    if (reduced.matches) fixedProgress ??= progress;
    else fixedProgress = undefined;
    if (!phase.dark && !texture) loadSurface();
    if (phase.dark || !texture) moon.hidden = true;
    else {
      place(fixedProgress ?? progress);
      if (!moon.hidden) {
        // Match the raster to the rendered diameter, including after a resize.
        const pixels = Math.min(texture.width,
          Math.ceil(parseFloat(moon.style.width) * (window.devicePixelRatio || 1)));
        const resized = moon.width !== pixels;
        if (resized) moon.width = moon.height = pixels;
        if (resized || phaseChanged) paint(phase.angle);
      }
    }
    const interval = reduced.matches || moon.hidden ? 60000 : 10000;
    timer = setTimeout(update, interval - now.getTime()%interval);
  }

  new MutationObserver(update).observe(root, {attributes:true,attributeFilter:['data-hero-theme']});
  const resize = new ResizeObserver(update);
  resize.observe(hero);
  resize.observe(clock);
  resize.observe(logo);
  window.addEventListener('resize', update);
  reduced.addEventListener('change',update);
  window.addEventListener('pageshow',update);
  document.addEventListener('visibilitychange',update);
  update();
})();
