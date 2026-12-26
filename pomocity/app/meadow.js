// A low-resolution layer behind the streets. The same gust travels through each patch.
(() => {
  const stage = document.querySelector('.city-stage');
  if (!stage) return;
  const scenery = document.createElement('div');
  scenery.className = 'meadow-depth';
  scenery.setAttribute('aria-hidden', 'true');
  stage.prepend(scenery);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText =
    'position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated;pointer-events:none';
  document.getElementById('mapScroll').prepend(canvas);
  const sky = document.createElement('canvas');
  sky.className = 'weather-layer';
  sky.setAttribute('aria-hidden', 'true');
  const air = sky.getContext('2d');
  if (!air) return;
  stage.append(sky);

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const { sin, cos, round } = Math;
  let w, h, patches, motes, drops, frame, last, visible = true, t = 0;
  function resize() {
    w = canvas.width = Math.ceil(stage.clientWidth / 2);
    h = canvas.height = Math.ceil(stage.clientHeight / 2);
    sky.width = w;
    sky.height = h;
    let seed = 751;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    patches = [];
    for (let i = 0; i < w * h / 950; i++) {
      const x = rand(), y = rand();
      if (x > .2 && x < .8 && y > .12 && y < .8 && rand() < .86) continue;
      patches.push([round(x * w), round((.11 + y * .89) * h), rand() * 7, rand()]);
    }
    motes = Array.from({ length: Math.min(32, 10 + Math.floor(w / 22)) }, () =>
      [rand(), rand(), rand() * 6.28]
    );
    drops = Array.from({ length: Math.min(260, Math.ceil(w * h / 580)) }, () =>
      [rand(), rand(), rand(), rand()]
    );
    if (visible && !document.hidden && !stage.classList.contains('editing')) draw();
  }
  function drawWeather(night, weather) {
    air.clearRect(0, 0, w, h);
    if (!w || !h) return;
    const rain = weather === 'rain';
    if (weather === 'clear') {
      if (night) {
        for (const [u, v, phase] of motes) {
          air.fillStyle = sin(t * 1.6 + phase) > .5 ? '#fff7cada' : '#fff7ca68';
          air.fillRect(round(u * w), round(v * h * .28), 1, 1);
        }
      } else {
        const light = air.createRadialGradient(w * .18, 0, 0, w * .18, 0, h * .87);
        light.addColorStop(0, '#fff0a951');
        light.addColorStop(1, '#ffdc8500');
        air.fillStyle = light;
        air.fillRect(0, 0, w, h);
      }
      return;
    }
    air.fillStyle = rain ? (night ? '#11244747' : '#35577d44') : '#50658720';
    air.fillRect(0, 0, w, h);
    // Pixel clouds skim the top edge, leaving the streets and houses visible.
    for (let i = 0; i < 3; i++) {
      const x = round(((w + 108) * (.18 + i / 3) + t * (2 + i)) % (w + 108)) - 100;
      const y = 6 + i * 9;
      air.fillStyle = night ? '#7e95b357' : rain ? '#73879c9c' : '#fffdf0ab';
      air.fillRect(x, y + 9, 76, 6);
      air.fillRect(x + 9, y + 5, 53, 4);
      air.fillRect(x + 19, y, 22, 5);
      air.fillRect(x + 46, y + 2, 11, 3);
      air.fillStyle = night ? '#38536a70' : '#879bae60';
      air.fillRect(x + 4, y + 15, 68, 2);
    }
    if (!rain) return;
    for (const [u, v, speed, phase] of drops) {
      const fall = (phase + t * (.65 + speed * .45)) % 1;
      const x = round(u * w - fall * 12);
      const y = round(v * h + (fall - .5) * 50);
      air.fillStyle = speed > .5 ? '#d6f4ff9c' : '#e8fcff63';
      if (fall < .9) {
        air.fillRect(x, y, 1, 2);
        air.fillRect(x - 1, y + 2, 1, speed > .5 ? 3 : 1);
      } else {
        air.fillRect(x - 2, y + 2, 2, 1);
        air.fillRect(x + 1, y + 2, 2, 1);
      }
    }
  }
  function pixel(x, y, color, width = 1, height = 1) {
    ctx.fillStyle = color;
    ctx.fillRect(round(x), round(y), width, height);
  }
  function draw() {
    const night = stage.classList.contains('night');
    const sakura = stage.classList.contains('japan-district');
    const weather = stage.dataset.weather || 'clear';
    drawWeather(night, weather);
    ctx.clearRect(0, 0, w, h);
    for (const [x, y, phase, size] of patches) {
      const wind = sin(t * 2.2 - x * .045 + y * .03) + .45 * sin(t * 3 + phase);
      const lean = round(wind);
      const stem = night ? '#324f50' : '#88ac53';
      const tip = night ? '#68817b' : '#e6ef98';
      pixel(x - 4, y, night ? '#21394444' : '#82a34255', 9);
      for (let j = -1; j <= 1; j++) {
        const a = x + j * 2;
        pixel(a, y - 1, stem);
        pixel(a + j + lean, y - 2, stem);
        pixel(a + j + lean, y - 3, tip);
      }
      if (size > .61) {
        const b = x + lean;
        pixel(b, y - 4, stem, 1, 2);
        const petal = night ? '#8e91a1' : sakura ? '#ffaabe' : size > .8 ? '#fffdef' : '#ffcd56';
        pixel(b - 1, y - 5, petal, 3);
        pixel(b, y - 6, petal, 1, 3);
        pixel(b, y - 5, night ? '#cbba85' : '#e59249');
        pixel(b - 1, y - 6, night ? '#aeb5b1' : '#fffce2');
        pixel(x + 5, y - 2, petal, 2);
      }
    }
    if (weather === 'rain') return;
    motes.forEach(([u, v, p], i) => {
      if (night) {
        const x = u * w + 11 * sin(t * .75 + p) + 4 * cos(t * 1.6 + p);
        const y = v * h + 7 * cos(t + p * 4) + 3 * sin(t * 1.8 + p);
        ctx.globalAlpha = .06 + .78 * (.5 + .5 * sin(t * (1.3 + u) + p)) ** 2;
        const glow = ctx.createRadialGradient(x, y, 0, x, y, 8);
        glow.addColorStop(0, '#fff872b0');
        glow.addColorStop(1, '#ffed5200');
        pixel(x - 8, y - 8, glow, 16, 16);
        pixel(x, y, '#ffffaa', 2, 2);
        ctx.globalAlpha = 1;
      } else if (i < 4) {
        const x = (i % 2 ? .85 : .15) * w + 19 * sin(t * .7 + p) + 6 * sin(t * 2);
        const y = (i < 2 ? .3 : .74) * h + 13 * cos(t + p) + 3 * sin(t * 3);
        const wing = sin(t * 13 + p) > 0 ? 3 : 1;
        for (const side of [-1, 1]) {
          const a = x + (side < 0 ? -wing : 1);
          pixel(a, y - 2, '#66506c', wing, 3);
          pixel(a, y - 1, i % 2 ? '#87dcf0' : '#ffac57', wing, 2);
          pixel(x + side, y + 1, '#fff5c4');
        }
        pixel(x, y, '#675148', 1, 2);
      } else {
        const x = (u * (w + 20) + t * (7 + p) + 6 * sin(t + p)) % (w + 20) - 10;
        const y = (v * (h + 20) + t * (4 + p) + 4 * cos(t * 2 + p)) % (h + 20) - 10;
        pixel(x, y, sakura ? '#ef99ac' : '#a1b641', 2);
        pixel(x + round(sin(t * 3 + p)), y - 1, sakura ? '#ffe2ea' : '#ffffc7', 2);
      }
    });
  }
  function animate(now) {
    const elapsed = now - last;
    if (elapsed >= 1000 / 24) {
      t += Math.min(elapsed, 100) / 1000;
      last = now;
      draw();
    }
    frame = requestAnimationFrame(animate);
  }
  function sync() {
    cancelAnimationFrame(frame);
    sky.hidden = canvas.hidden = stage.classList.contains('editing');
    if (canvas.hidden || !visible || document.hidden) return;
    draw();
    if (!reduced.matches && !stage.classList.contains('still')) {
      last = performance.now();
      frame = requestAnimationFrame(animate);
    }
  }
  resize();
  new ResizeObserver(resize).observe(stage);
  new MutationObserver(sync).observe(stage, { attributes: true, attributeFilter: ['class', 'data-weather'] });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(stage);
  document.addEventListener('visibilitychange', sync);
  reduced.addEventListener('change', sync);
  sync();
})();

