(async () => {
  const $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)];
  const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a);
  const cv = $('#sea'), c = cv.getContext('2d'); Art.use(c);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- tuning ---------- */
  const SEAS = [
    { sea: '#0c3f4a', lit: '#2f97a0' }, { sea: '#252a5e', lit: '#5a70cf' }, { sea: '#123f31', lit: '#3f9c74' },
    { sea: '#471f3d', lit: '#b25a80' }, { sea: '#26303a', lit: '#738ca0', storm: true },
  ];
  const KIND = { //  need = seconds of light, pts = score
    row: { r: 15, need: .85, pts: 1, pace: 1 }, sloop: { r: 19, need: 1.25, pts: 2, pace: 1.3 },
    steam: { r: 30, need: 2.4, pts: 4, pace: .85 }, oil: { r: 12, need: .7, pts: 0 },
  };
  const LENSES = [['Lemon', '#ffe98a', 0], ['Coral', '#ff9d7a', 25], ['Mint', '#9df2c0', 75], ['Ice', '#a9e3ff', 150], ['Rose', '#ffa9d0', 300], ['Pearl', '#fffaf0', 600]];
  const REACH = 330;
  const ISLE = { y: 60, rx: 52, ry: 28 };

  /* ---------- saved progress ---------- */
  const save = Object.assign({ best: 0, home: 0, lens: 0, muted: false, night: 0 }, await Native.load());
  if (!LENSES[save.lens]) save.lens = 0;
  Sound.set(save.muted);

  /* ---------- state ---------- */
  let W, H, S, cx, cy, last = 0, t = 0, mode = 'title', shake = 0, flash = 0, nextFlash = 4;
  let things, bits, words, fogs, queue, wait, night, score, lamps, home, streak, streakT, lostTonight, dawn, dawnT, taught;
  const aim = { a: -1.1, len: 230, ta: -1.1, tl: 230 }, keys = {};
  const waves = Array.from({ length: 46 }, () => ({ x: Math.random(), y: Math.random(), s: rnd(3, 9), r: rnd(4, 8), p: rnd(0, 6) }));

  function size() {
    const b = $('#stage').getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 3);
    cv.width = Math.round(b.width * d); cv.height = Math.round(b.height * d);
    S = Math.min(b.width / 390, b.height / 640); W = b.width / S; H = b.height / S; S *= d;
    cx = W / 2; cy = H * .47;
  }
  function reset() {
    things = []; bits = []; words = []; fogs = []; queue = []; night = 0; score = 0; lamps = 3; home = 0;
    streak = 0; streakT = 0; wait = 0; dawn = 0; dawnT = 0; lostTonight = 0; taught = {}; shake = 0; flash = 0;
  }

  /* ---------- nights ---------- */
  function startNight() {
    night++; lostTonight = 0; queue = []; dawnT = 0;
    const n = Math.min(6 + night * 2, 30);
    for (let i = 0; i < n; i++) {
      const r = Math.random();
      queue.push(night >= 3 && r < .1 + night * .012 ? 'steam' : night >= 2 && r < .45 ? 'sloop' : 'row');
    }
    const slip = (k, count) => { while (count-- > 0) queue.splice(Math.floor(rnd(2, queue.length)), 0, k); };
    if (night >= 2) slip('serpent', Math.min(1 + Math.floor(night / 2), 7));
    if (night >= 3) slip('oil', 1);
    fogs = [];
    if (night >= 4 && !sea().storm) for (let i = 0; i < Math.min(night - 2, 4); i++) fogs.push({ x: rnd(0, W), y: rnd(0, H), r: rnd(55, 85), s: rnd(5, 12) });
    wait = 1.6;
    banner(`Night ${night}`, sea().storm ? 'A storm is coming in' : fogs.length ? 'Fog on the water. Light works slower in it.' : `${n} boats at sea`);
    if (night === 1) hint('Drag to aim the light. Hold it on each boat until it turns away.');
    Sound.horn(); hud();
  }
  const sea = () => SEAS[(Math.max(night, 1) - 1) % SEAS.length];

  function spawn(kind) {
    // a point just outside the screen, kept apart from the last arrival
    let a, x, y, k = 0;
    do {
      a = rnd(0, TAU);
      const m = 34, ux = Math.cos(a), uy = Math.sin(a), hw = W / 2 + m, up = cy + m, dn = H - cy + m;
      const d = Math.min(hw / Math.abs(ux || 1e-6), (uy < 0 ? up : dn) / Math.abs(uy || 1e-6));
      x = cx + ux * d; y = cy + uy * d;
    } while (k++ < 8 && things.some(o => Math.hypot(o.x - x, o.y - y) < 95));
    const o = { kind, x, y, seed: rnd(0, 9), light: 0, vx: 0, vy: 0, age: 0 };
    if (kind === 'serpent' || kind === 'oil') {
      // these pass by, a little way off the island
      const side = Math.random() < .5 ? -1 : 1, ty = cy + 40 + side * rnd(95, 160);
      o.x = Math.random() < .5 ? -45 : W + 45; o.y = clamp(ty + rnd(-60, 60), 80, H - 80);
      const sp = kind === 'oil' ? 24 : 27 + Math.min(night, 10), d = Math.hypot(cx - o.x, ty - o.y);
      o.vx = (cx - o.x) / d * sp; o.vy = (ty - o.y) / d * sp;
      if (kind === 'serpent') Object.assign(o, { r: 24, anger: 0, dive: 1, state: 'pass' });
      else Object.assign(o, KIND.oil);
      return things.push(o);
    }
    Object.assign(o, KIND[kind]);
    const dx = cx - x, dy = cy + ISLE.y - y, d = Math.hypot(dx, dy);
    const time = Math.max(5.4, 12.5 - night * .7) / o.pace * (sea().storm ? .9 : 1);
    o.sp = clamp(d / time, 15, 62); o.vx = dx / d * o.sp; o.vy = dy / d * o.sp;
    things.push(o);
  }

  /* ---------- the beam ---------- */
  const half = () => .44 - .3 * clamp((aim.len - 90) / 240, 0, 1);          // short beam is wide, long beam is narrow
  const power = () => .8 + .75 * clamp((aim.len - 90) / 240, 0, 1);         // and a narrow beam works faster
  function lit(o) {
    if (o.x < 4 || o.x > W - 4 || o.y < 20 || o.y > H - 4) return 0; // only what the player can see
    const dx = o.x - cx, dy = o.y - 8 - cy, d = Math.hypot(dx, dy);
    if (d > aim.len + o.r * .5) return 0;
    let da = Math.abs(Math.atan2(dy, dx) - aim.a) % TAU; if (da > Math.PI) da = TAU - da;
    if (da > half() + Math.min(.5, o.r * .55 / Math.max(d, 1))) return 0;
    return fogs.some(f => Math.hypot(f.x - o.x, (f.y - o.y) * 1.5) < f.r) ? .45 : 1;
  }
  function point(e) {
    const b = cv.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * W - cx, y = (e.clientY - b.top) / b.height * H - cy;
    const d = Math.hypot(x, y); if (d < 14) return;
    aim.ta = Math.atan2(y, x); aim.tl = clamp(70 + (d - 25) * 1.5, 90, REACH); // reaches past the thumb, so it never hides the target
  }

  /* ---------- events ---------- */
  function say(x, y, s, big) { words.push({ x, y, s, big, t: 0 }); }
  function spray(x, y, col, n, v) { for (let i = 0; i < n; i++) { const a = rnd(0, TAU), s = rnd(.3, 1) * v; bits.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - v * .5, r: rnd(1.5, 4), t: 0, col }); } }
  function guided(o) {
    if (o.kind === 'oil') {
      o.gone = true; spray(o.x, o.y, '#ffe98a', 14, 90); Sound.bell(5); Sound.bell(7, .1); Native.good();
      if (lamps < 3) { lamps++; say(o.x, o.y - 18, 'Lamp relit', true); } else { score += 5; say(o.x, o.y - 18, '+5', true); }
      return hud();
    }
    o.safe = true; home++;
    streak = streakT > 0 ? streak + 1 : 1; streakT = 2.6;
    const m = Math.min(streak, 5), p = o.pts * m;
    score += p; say(o.x, o.y - 30, m > 1 ? `+${p}  x${m}` : `+${p}`, m > 1);
    Sound.bell(streak - 1); Native.tap(); if (night === 1 && home === 2) hint(''); hud();
  }
  function wreck(o) {
    o.gone = true; lamps--; lostTonight++; streak = 0; shake = calm.matches ? 0 : 1;
    spray(o.x, o.y, o.kind === 'serpent' ? '#7fbf4d' : '#f3e3c4', 22, 130); Sound.crash(); Native.thud(); hud();
    if (lamps <= 0) finish();
  }
  function finish() {
    mode = 'ending'; hint(''); banner(); Sound.end();
    const record = score > save.best;
    save.best = Math.max(save.best, score); save.night = Math.max(save.night, night);
    const before = save.home; save.home += home; Native.save(save);
    const opened = LENSES.filter(l => l[2] > before && l[2] <= save.home).map(l => l[0]);
    setTimeout(() => {
      if (mode !== 'ending') return;
      mode = 'over'; $('#hud').hidden = true; $('#over').hidden = false;
      $('#final').textContent = score;
      $('#best').textContent = record ? 'Your best watch yet' : `Best ${save.best}`;
      $('#tally').textContent = `${home} ${home === 1 ? 'boat' : 'boats'} guided home. You reached night ${night}.` + (opened.length ? ` New lens: ${opened.join(', ')}.` : '');
    }, 1300);
  }

  /* ---------- update ---------- */
  function update(dt) {
    t += dt;
    if (mode === 'title') { aim.ta += dt * .35; aim.tl = 250 + Math.sin(t * .4) * 90; }
    if (mode === 'play') {
      if (keys.ArrowLeft) aim.ta -= dt * 2.6; if (keys.ArrowRight) aim.ta += dt * 2.6;
      if (keys.ArrowUp) aim.tl = Math.min(REACH, aim.tl + dt * 380); if (keys.ArrowDown) aim.tl = Math.max(90, aim.tl - dt * 380);
    }
    let da = (aim.ta - aim.a) % TAU; if (da > Math.PI) da -= TAU; if (da < -Math.PI) da += TAU;
    aim.a += da * Math.min(1, dt * 13); aim.len += (aim.tl - aim.len) * Math.min(1, dt * 13);
    streakT -= dt; shake = Math.max(0, shake - dt * 2.4); flash = Math.max(0, flash - dt * 1.6);
    for (const f of fogs) { f.x += f.s * dt; if (f.x > W + f.r * 1.5) f.x = -f.r * 1.5; }
    for (const b of bits) { b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 190 * dt; }
    for (const w of words) { w.t += dt; w.y -= 24 * dt; }
    bits = bits.filter(b => b.t < .8); words = words.filter(w => w.t < 1.1);

    if (mode === 'play') {
      if (sea().storm && (nextFlash -= dt) < 0) { nextFlash = rnd(4, 8); flash = 1; Sound.thunder(); }
      if (queue.length) {
        if ((wait -= dt) < 0) {
          const k = queue.shift(); spawn(k); wait = Math.max(.6, 2.7 - night * .2) * rnd(.6, 1.35);
          if (!taught[k] && k === 'serpent') hint('A serpent! Keep the light off it. If it wakes, look away.');
          if (!taught[k] && k === 'oil') hint('Light the oil barrel to win back a lamp.');
          taught[k] = true;
        }
      } else if (!dawnT && !things.some(o => !o.safe && o.kind !== 'oil')) {
        dawnT = .01; const all = !lostTonight; if (all) score += 5; hud(); hint('');
        banner('Dawn', all ? 'Every boat came home. +5' : `${lostTonight} lost on the rocks`); Sound.dawn(); Native.good();
      }
      if (dawnT) { dawnT += dt; if (dawnT > 3.4) startNight(); }
    } else if (mode === 'title' && things.length < 4 && (wait -= dt) < 0) { spawn(['row', 'sloop', 'steam'][Math.floor(rnd(0, 3))]); wait = 2; }
    dawn += ((dawnT && dawnT < 2.9 ? 1 : 0) - dawn) * Math.min(1, dt * 2.2);

    for (const o of things) {
      o.age += dt; const L = mode === 'ending' || mode === 'over' ? 0 : lit(o); o.on = L > 0;
      if (o.kind === 'serpent') serpent(o, L, dt);
      else if (o.safe) {
        // turn outward, smoothly, and pick up speed
        const out = Math.atan2(o.y - cy - ISLE.y, o.x - cx), turn = out + (o.seed > 4.5 ? .7 : -.7);
        const tx = Math.cos(turn) * 75, ty = Math.sin(turn) * 75;
        o.vx += (tx - o.vx) * dt * 2.4; o.vy += (ty - o.vy) * dt * 2.4;
      } else {
        o.light = L ? o.light + power() * L * dt / o.need : Math.max(0, o.light - dt * .18);
        if (o.light >= 1) guided2(o);
        else if (o.kind !== 'oil' && ((o.x - cx) / (ISLE.rx + 8)) ** 2 + ((o.y - cy - ISLE.y) / (ISLE.ry + 8)) ** 2 < 1) { if (mode === 'play') wreck(o); else o.safe = true; }
      }
      o.x += o.vx * dt; o.y += o.vy * dt;
      if (o.age > 3 && (o.x < -70 || o.x > W + 70 || o.y < -70 || o.y > H + 80)) o.gone = true;
    }
    things = things.filter(o => !o.gone);
  }
  const guided2 = o => mode === 'play' ? guided(o) : (o.safe = true);
  function serpent(o, L, dt) {
    if (o.state === 'gone') { o.dive += dt * 1.3; if (o.dive > 1) o.gone = true; return; }
    o.dive = Math.max(0, o.dive - dt * 1.2);
    o.anger = clamp(o.anger + (L ? L * 1.7 : -.62) * dt, 0, 1);
    if (o.state === 'pass' && o.anger >= 1) { o.state = 'charge'; Sound.growl(); Native.thud(); say(o.x, o.y - 40, 'Look away!', true); }
    if (o.state === 'charge') {
      const dx = cx - o.x, dy = cy + ISLE.y - o.y, d = Math.hypot(dx, dy), v = 62 + Math.min(night * 2, 24);
      o.vx += (dx / d * v - o.vx) * dt * 4; o.vy += (dy / d * v - o.vy) * dt * 4;
      if (d < 50 && mode === 'play') wreck(o);
      else if (o.anger < .38) { o.state = 'gone'; score += 2; say(o.x, o.y - 40, '+2 Lost you'); Sound.slip(); hud(); }
    }
  }

  /* ---------- draw ---------- */
  function wedge(len, h) { c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, len, aim.a - h, aim.a + h); c.closePath(); }
  function draw() {
    const s = sea(), lens = LENSES[save.lens][1], on = !(mode === 'ending' || mode === 'over');
    const base = Art.mix(s.sea, '#f0936c', dawn * .8), sky = Math.max(flash * (calm.matches ? .1 : .28), 0);
    const seaC = Art.mix(base, s.lit, sky), litC = Art.mix(Art.mix(s.lit, lens, .28), '#f7b48c', dawn * .7);
    const dark = { sea: seaC, wave: Art.mix(seaC, s.lit, .38) }, light = { sea: litC, wave: Art.mix(litC, '#ffffff', .5) };
    c.setTransform(S, 0, 0, S, 0, 0);
    Art.rect(seaC, 0, 0, W, H);
    if (shake > 0) c.translate(Math.sin(t * 70) * shake * 7, Math.cos(t * 83) * shake * 5);
    const order = [...things].sort((a, b) => a.y - b.y);
    const all = (P, isLit) => {
      Art.waves(waves, t, P.wave, W, H);
      for (const o of order) o.kind === 'serpent' ? Art.serpent(o, t, P, isLit) : Art.boat(o, t, P, isLit);
    };
    all(dark, false);
    if (on) {
      const h = half();
      c.globalAlpha = .13; c.fillStyle = lens; wedge(aim.len + 14, h + .05); c.fill(); c.globalAlpha = 1;
      c.save(); wedge(aim.len, h); c.clip(); Art.rect(litC, 0, 0, W, H); all(light, true); c.restore();
      c.globalAlpha = .3; c.fillStyle = lens; wedge(Math.min(78, aim.len), h); c.fill(); c.globalAlpha = 1;
    }
    for (const f of fogs) {
      c.globalAlpha = .2 * (1 - dawn); const fc = Art.mix('#dfe9e6', s.sea, .25);
      for (const [x, y, r] of [[0, 0, 1], [-.75, .12, .62], [.8, .1, .66], [.25, -.22, .7]]) Art.disc(fc, f.x + x * f.r, f.y + y * f.r, r * f.r, r * f.r * .5);
      c.globalAlpha = 1;
    }
    if (s.storm && mode !== 'title') {
      c.strokeStyle = light.wave; c.globalAlpha = .3; c.lineWidth = 1.3; c.beginPath();
      for (let i = 0; i < 60; i++) { const y = (i * 137.5 + t * 620) % (H + 40) - 20, x = (i * 71.3 + W * 4 - y * .22) % W; c.moveTo(x, y); c.lineTo(x - 4, y + 17); }
      c.stroke(); c.globalAlpha = 1;
    }
    c.save(); c.translate(cx, cy); Art.island(dark); Art.tower(mode === 'title' ? 3 : lamps, lens, on, t); c.restore();

    // how much light each boat has had
    for (const o of things) {
      const v = o.kind === 'serpent' ? (o.state === 'gone' ? 0 : o.anger) : o.safe ? 0 : o.light;
      if (v < .03 || mode === 'title') continue;
      const y = o.y + 17; c.lineCap = 'round'; c.lineWidth = 6; c.strokeStyle = 'rgba(4,22,28,.6)';
      c.beginPath(); c.moveTo(o.x - 17, y); c.lineTo(o.x + 17, y); c.stroke();
      c.lineWidth = 3.4; c.strokeStyle = o.kind === 'serpent' ? '#ff5a3c' : lens;
      c.beginPath(); c.moveTo(o.x - 17, y); c.lineTo(o.x - 17 + 34 * v, y); c.stroke();
    }
    for (const b of bits) { c.globalAlpha = 1 - b.t / .8; Art.disc(b.col, b.x, b.y, b.r); }
    c.textAlign = 'center';
    for (const w of words) { c.globalAlpha = clamp((1.1 - w.t) * 3, 0, 1); c.font = `900 ${w.big ? 27 : 22}px Londrina, sans-serif`; c.lineWidth = 5; c.lineJoin = 'round'; c.strokeStyle = 'rgba(4,22,28,.75)'; const x = clamp(w.x, 60, W - 60); c.strokeText(w.s, x, w.y); c.fillStyle = '#fff6df'; c.fillText(w.s, x, w.y); }
    c.globalAlpha = 1;
  }

  /* ---------- interface ---------- */
  let bt, ht;
  function banner(a, b = '') { clearTimeout(bt); const e = $('#banner'); e.classList.toggle('on', !!a); if (!a) return; e.children[0].textContent = a; e.children[1].textContent = b; bt = setTimeout(() => e.classList.remove('on'), 2600); }
  function hint(s) { clearTimeout(ht); const e = $('#hint'); e.classList.toggle('on', !!s); if (s) { e.textContent = s; ht = setTimeout(() => e.classList.remove('on'), 7000); } }
  const LAMP = '<path d="M8 6a4 4 0 1 1 8 0h-2a2 2 0 1 0-4 0zM6 7h12v3H6zM5 11h14l1 13H4zM3 25h18v4H3z"/>';
  $('#lamps').innerHTML = `<svg viewBox="0 0 24 30">${LAMP}</svg>`.repeat(3);
  function hud() {
    $('#score').textContent = score; $('#lamps').setAttribute('aria-label', `${lamps} lamps left`);
    [...$('#lamps').children].forEach((e, i) => e.classList.toggle('out', i >= lamps));
  }
  function menu() {
    const next = LENSES.find(l => l[2] > save.home);
    $('#lead').textContent = save.best ? `Best ${save.best}. ${save.home} boats guided home so far.` : 'Light the boats home. Leave the serpent in the dark.';
    $('#lensnote').textContent = next ? `${next[2] - save.home} more boats for the ${next[0]} lens` : 'Every lens is yours';
    $('#lenses').innerHTML = LENSES.map((l, i) => { const lock = l[2] > save.home; return `<button role="radio" aria-checked="${i === save.lens}" aria-label="${l[0]} lens${lock ? `, opens at ${l[2]} boats` : ''}" data-i="${i}" ${lock ? 'class="locked" aria-disabled="true"' : ''}><i style="background:${l[1]}">${lock ? '<svg viewBox="0 0 24 24"><path d="M7 10V7a5 5 0 0 1 10 0v3h2v12H5V10zm3 0h4V7a2 2 0 0 0-4 0z"/></svg>' : ''}</i></button>`; }).join('');
    document.documentElement.style.setProperty('--lens', LENSES[save.lens][1]);
  }
  function muteText() { $$('.mute').forEach(b => b.textContent = save.muted ? 'Turn sound on' : 'Turn sound off'); }
  function toTitle() { mode = 'title'; reset(); $('#hud').hidden = $('#over').hidden = $('#paused').hidden = true; $('#title').hidden = false; banner(); hint(''); menu(); }
  function play() { Sound.start(); reset(); $('#title').hidden = $('#over').hidden = $('#paused').hidden = true; $('#hud').hidden = false; mode = 'play'; startNight(); }
  function pause() { if (mode !== 'play') return; mode = 'paused'; $('#paused').hidden = false; $('#stage').classList.add('still'); }
  function resume() { Sound.start(); $('#paused').hidden = true; $('#stage').classList.remove('still'); mode = 'play'; }

  $('#play').onclick = $('#again').onclick = play; $('#pause').onclick = pause; $('#resume').onclick = resume;
  $('.home').onclick = toTitle; $('.quit').onclick = () => { $('#paused').hidden = true; $('#stage').classList.remove('still'); finish(); };
  $$('.mute').forEach(b => b.onclick = () => { save.muted = !save.muted; Sound.start(); Sound.set(save.muted); Native.save(save); muteText(); });
  $('#lenses').onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const l = LENSES[b.dataset.i];
    if (l[2] > save.home) { $('#lensnote').textContent = `${l[0]} opens after ${l[2]} boats`; return; }
    save.lens = +b.dataset.i; Native.save(save); Native.tap(); menu(); $(`#lenses [data-i="${save.lens}"]`).focus({ preventScroll: true });
  };
  cv.addEventListener('pointerdown', e => { Sound.start(); if (mode === 'play') { try { cv.setPointerCapture(e.pointerId); } catch {} point(e); } });
  cv.addEventListener('pointermove', e => { if (mode === 'play') point(e); });
  addEventListener('touchend', () => { if (mode === 'play') Sound.start(); }, { passive: true });
  addEventListener('keydown', e => { if (e.key.startsWith('Arrow')) { keys[e.key] = 1; if (mode === 'play') e.preventDefault(); } if (e.key === 'Escape') mode === 'paused' ? resume() : pause(); });
  addEventListener('keyup', e => { delete keys[e.key]; });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); Sound.sleep(); } else if (mode !== 'title') Sound.start(); });
  document.addEventListener('gesturestart', e => e.preventDefault());
  addEventListener('resize', size);

  size(); toTitle(); muteText();
  // for the test script only
  window.__wick = { get s() { return { mode, night, score, lamps, home, things, cx, cy, W, H, aim, left: queue.length }; }, step: update, aimAt(x, y) { aim.ta = Math.atan2(y - cy, x - cx); aim.tl = clamp(Math.hypot(x - cx, y - cy) + 25, 90, REACH); }, jump(n) { night = n - 1; things = []; startNight(); }, hold: false };
  requestAnimationFrame(function loop(now) {
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    if (mode !== 'paused' && !window.__wick.hold) update(dt);
    draw(); requestAnimationFrame(loop);
  });
})();
