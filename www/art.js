/* All drawing. Everything on the sea is drawn twice: once in the dark, once in full colour inside the beam. */
const Art = (() => {
  const TAU = Math.PI * 2, memo = {};
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  function mix(a, b, t) {
    t = Math.round(t * 50) / 50;
    const k = a + b + t;
    if (memo[k]) return memo[k];
    const x = rgb(a), y = rgb(b);
    return memo[k] = '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
  }
  let c;
  const poly = (fill, ...p) => { c.fillStyle = fill; c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.fill(); };
  const disc = (fill, x, y, r, ry = r) => { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, r, ry, 0, 0, TAU); c.fill(); };
  const rect = (fill, x, y, w, h) => { c.fillStyle = fill; c.fillRect(x, y, w, h); };

  const boats = {
    row(p) {
      rect(p('#7a4a2b'), -15, -5, 9, 2.5); // oar
      poly(p('#f4b93f'), -5, -5, -4, -13, 4, -13, 5, -5); // oilskin
      disc(p('#f2c9a0'), 0, -15, 3.6); poly(p('#f4b93f'), -6, -16, -3, -20, 3, -20, 6, -16);
      poly(p('#c8693a'), -15, -6, 15, -6, 10, 3, -10, 3); rect(p('#f3e3c4'), -14, -6, 28, 2);
      return [12, -11];
    },
    sloop(p) {
      rect(p('#5b3a26'), -1.2, -38, 2.4, 33);
      poly(p('#fff6df'), -3, -37, -3, -9, -19, -9); poly(p('#e2452f'), 3, -33, 3, -9, 15, -9);
      poly(p('#fff6df'), -20, -6, 21, -6, 14, 5, -14, 5); poly(p('#2d6b8f'), -18, -2, 18, -2, 14, 5, -14, 5);
      return [0, -40];
    },
    steam(p, t) {
      for (let i = 0; i < 3; i++) { const k = (t * .5 + i / 3) % 1; c.globalAlpha *= 1; disc(p('#d6dcd0'), -8 - k * 22, -34 - k * 20, 3 + k * 6 * (1 - k * .4)); }
      rect(p('#e2452f'), -13, -32, 10, 17); rect(p('#22282b'), -13, -33, 10, 5);
      rect(p('#fff6df'), -22, -17, 40, 11); for (let i = 0; i < 4; i++) disc(p('#f4b93f'), -16 + i * 9, -11.5, 2.2);
      poly(p('#22282b'), -33, -8, 34, -8, 27, 7, -28, 7); poly(p('#e2452f'), -30.5, 2, 29, 2, 27, 7, -28, 7);
      return [28, -14];
    },
    oil(p) {
      disc(p('#8a5030'), 0, -4, 11, 8); rect(p('#d9a441'), -7, -11, 3, 14); rect(p('#d9a441'), 4, -11, 3, 14);
      disc(p('#ffe98a'), 0, -4, 3, 3.8);
      return null;
    },
  };
  function ripple(col, w, y) { c.strokeStyle = col; c.lineWidth = 1.6; c.beginPath(); c.ellipse(0, y, w, w * .2, 0, .25, Math.PI - .25); c.stroke(); }

  function boat(b, t, P, lit) {
    c.save(); c.translate(b.x, b.y);
    const bob = Math.sin(t * 2 + b.seed);
    ripple(P.wave, b.r * 1.25 + bob * 1.5, 5);
    c.translate(0, bob * 1.2); c.rotate(bob * .05);
    if (b.vx < 0) c.scale(-1, 1);
    const dark = b.safe ? .35 : .74;
    const lamp = boats[b.kind](h => lit ? h : mix(h, P.sea, dark), t + b.seed);
    if (lamp && !lit) { c.globalAlpha *= .25; disc('#ffd36b', lamp[0], lamp[1], 7); c.globalAlpha *= 4; disc('#ffe6a0', lamp[0], lamp[1], 2.4); }
    c.restore();
  }

  function serpent(s, t, P, lit) {
    c.save(); c.translate(s.x, s.y); if (s.vx < 0) c.scale(-1, 1);
    const sink = s.dive * 30, body = lit ? '#7fbf4d' : mix('#7fbf4d', P.sea, .7), fin = lit ? '#e2452f' : mix('#e2452f', P.sea, .72);
    c.beginPath(); c.rect(-80, -70, 160, 75); c.clip(); c.translate(0, sink);
    for (let i = 0; i < 3; i++) {
      const y = 6 + Math.sin(t * 3 - i * 1.1) * 3.5, x = -14 - i * 19, r = 11 - i * 2;
      poly(fin, x - 4, y - r + 2, x, y - r - 6, x + 4, y - r + 2);
      disc(body, x, y, r);
    }
    const h = Math.sin(t * 3 + 1) * 2 - s.anger * 6;
    c.strokeStyle = body; c.lineWidth = 11; c.lineCap = 'round'; c.beginPath(); c.moveTo(4, 8); c.quadraticCurveTo(2, -12 + h, 9, -17 + h); c.stroke();
    poly(fin, -2, -8 + h, -8, -17 + h, 2, -20 + h);
    disc(body, 14, -20 + h, 10, 7); disc(body, 21, -18 + h, 7, 4.5);
    if (s.anger > .5) { c.strokeStyle = fin; c.lineWidth = 2; c.beginPath(); c.moveTo(27, -17 + h); c.lineTo(34, -16 + h); c.stroke(); }
    disc(s.anger > .15 ? '#ff5a3c' : lit ? '#fff6df' : mix('#fff6df', P.sea, .25), 13, -23 + h, 2.6); disc('#10211c', 13.8, -23 + h, 1.1);
    c.restore();
  }

  function waves(list, t, col, w, h) {
    c.strokeStyle = col; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath();
    for (const v of list) {
      const x = ((v.x * (w + 60) + t * v.s) % (w + 60)) - 30, y = v.y * h + Math.sin(t + v.p) * 3, r = v.r;
      c.moveTo(x - r * 2, y); c.quadraticCurveTo(x - r, y - r * .7, x, y); c.quadraticCurveTo(x + r, y - r * .7, x + r * 2, y);
    }
    c.stroke();
  }

  /* The lamp sits at (0,0); the island is below it. */
  function island(P) {
    c.strokeStyle = P.wave; c.lineWidth = 3; c.beginPath(); c.ellipse(0, 62, 62, 25, 0, 0, TAU); c.stroke();
    poly(mix('#2b3a3b', P.sea, .3), -54, 62, -48, 48, -30, 42, 30, 41, 47, 47, 55, 61, 42, 75, 12, 82, -26, 80, -46, 73);
    poly(mix('#536263', P.sea, .25), -48, 58, -40, 47, -22, 42, 28, 42, 42, 49, 47, 58, 30, 67, -10, 71, -36, 67);
    poly(mix('#5c8a4a', P.sea, .3), -36, 55, -26, 46, 24, 45, 36, 52, 27, 60, -14, 63);
    poly(mix('#2b3a3b', P.sea, .3), 58, 76, 66, 68, 73, 77, 68, 81); poly(mix('#2b3a3b', P.sea, .3), -70, 58, -63, 50, -58, 60);
  }
  function tower(lamps, lens, glow, t) {
    // keeper's cottage
    rect('#e9dcc0', 14, 41, 21, 14); poly('#b5382a', 11, 42, 17, 32, 32, 32, 38, 42); rect(lamps > 0 ? lens : '#2a2f33', 21, 45, 6, 6);
    // tapered tower with stripes
    const W = y => 9 + (y - 10) * .13;
    for (let i = 0; i < 5; i++) { const a = 10 + i * 9.4, b = a + 9.6; poly(i % 2 ? '#e2452f' : '#fff6df', -W(a), a, W(a), a, W(b), b, -W(b), b); }
    c.globalAlpha = .16; poly('#0a1c26', 2, 10, W(10), 10, W(57), 57, 4, 57); c.globalAlpha = 1;
    for (let i = 0; i < 3; i++) { disc('#33262a', 0, 18 + i * 13, 3.4, 4.2); disc(i < lamps ? lens : '#1b2226', 0, 18 + i * 13, 2.2, 3); }
    rect('#22303a', -13, 8, 26, 4); rect('#22303a', -12, 2, 1.6, 7); rect('#22303a', 10.4, 2, 1.6, 7);
    rect(glow ? lens : '#33434b', -7.5, -8, 15, 16); rect('#22303a', -.7, -8, 1.4, 16);
    poly('#e2452f', -11, -7, -6, -15, 0, -18, 6, -15, 11, -7); disc('#22303a', 0, -20, 2.4);
    if (glow) { c.globalAlpha = .2 + Math.sin(t * 5) * .03; disc(lens, 0, 0, 22); c.globalAlpha = 1; }
  }
  return { mix, disc, poly, rect, boat, serpent, waves, island, tower, use(ctx) { c = ctx; } };
})();
