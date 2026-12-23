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

  // A fixed seed keeps the paper grain and soft lunar markings still.
  function paper() {
    const sheet = document.createElement('canvas');
    sheet.width = sheet.height = moon.width;
    const g = sheet.getContext('2d');
    let seed = 1729;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const wash = g.createRadialGradient(108, 90, 8, 160, 160, 165);
    wash.addColorStop(0, '#fffaeb');
    wash.addColorStop(1, '#f7e4ae');
    g.fillStyle = wash;
    g.fillRect(0, 0, 320, 320);
    for (const [x,y,r] of [[62,127,64],[118,90,48],[88,168,42],[184,72,36],
      [210,120,55],[265,138,32],[204,182,30],[131,236,33],[251,220,23]]) {
      const haze = g.createRadialGradient(x,y,r*.28,x,y,r);
      haze.addColorStop(0, 'rgba(151,127,78,.16)');
      haze.addColorStop(1, 'rgba(151,127,78,0)');
      g.fillStyle = haze;
      g.fillRect(x-r,y-r,r*2,r*2);
    }
    for (const size of [18, 56, 160, 320]) {
      const layer = document.createElement('canvas');
      layer.width = layer.height = size;
      const ink = layer.getContext('2d');
      const dots = ink.createImageData(size,size);
      for (let i = 0; i < dots.data.length; i += 4) {
        dots.data[i] = dots.data[i+1] = dots.data[i+2] = random()*255;
        dots.data[i+3] = 255;
      }
      ink.putImageData(dots,0,0);
      g.globalAlpha = size === 320 ? .14 : .07;
      g.globalCompositeOperation = 'soft-light';
      g.drawImage(layer,0,0,320,320);
    }
    g.globalCompositeOperation = 'source-over';
    g.lineWidth = .8;
    for (let i=0; i<2600; i++) {
      const x=random()*320, y=random()*320, a=random()*Math.PI;
      g.strokeStyle = random() < .6 ? '#fffdf3' : '#bc9e64';
      g.beginPath();
      g.moveTo(x,y);
      g.lineTo(x+Math.cos(a)*10, y+Math.sin(a)*10);
      g.stroke();
    }
    return sheet;
  }

  let texture;
  function paint(angle) {
    texture ||= paper();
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
    ctx.drawImage(texture,-radius,-radius);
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
    if (minute !== lastMinute) {
      phase = phaseAt(now.getTime());
      lastMinute = minute;
      if (!phase.dark) paint(phase.angle);
    }
    const progress = elapsed / 39600;
    if (reduced.matches) fixedProgress ??= progress;
    else fixedProgress = undefined;
    if (phase.dark) moon.hidden = true;
    else place(fixedProgress ?? progress);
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

