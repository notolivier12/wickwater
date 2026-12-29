/* Every sound is synthesised, so there are no audio files to license. */
const Sound = (() => {
  let ac, out, noise, muted = false;
  const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.7, 1318.5];
  function start() {
    if (ac) { if (ac.state !== 'running') ac.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    out = ac.createGain(); out.gain.value = muted ? 0 : .8; out.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // the sea: filtered noise that swells and falls
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain();
    s.buffer = noise; s.loop = true; f.type = 'lowpass'; f.frequency.value = 480; g.gain.value = .05;
    l.frequency.value = .13; lg.gain.value = .03; l.connect(lg).connect(g.gain);
    s.connect(f).connect(g).connect(out); s.start(); l.start();
    ac.resume().catch(() => {});
  }
  function tone(freq, dur, vol, type = 'sine', to = freq, delay = 0) {
    if (!ac || ac.state !== 'running') return;
    const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(.02, dur / 4));
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(out); o.start(t); o.stop(t + dur + .05);
  }
  function burst(dur, vol, freq) {
    if (!ac || ac.state !== 'running') return;
    const t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noise; f.type = 'lowpass'; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(80, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(f).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + dur);
  }
  const bell = (n, d = 0) => { const f = scale[Math.min(n, 7)]; tone(f, 1.1, .16, 'sine', f, d); tone(f * 2.76, .5, .05, 'sine', f * 2.76, d); };
  return {
    start, bell,
    set(m) { muted = m; if (ac) out.gain.setTargetAtTime(m ? 0 : .8, ac.currentTime, .03); },
    sleep() { ac?.suspend().catch(() => {}); },
    horn() { tone(98, 1.6, .13, 'triangle', 92); tone(147, 1.6, .07, 'triangle', 138); },
    crash() { burst(.7, .5, 1400); tone(130, .4, .3, 'square', 45); },
    growl() { tone(75, .8, .3, 'sawtooth', 160); },
    slip() { tone(300, .5, .1, 'sine', 90); burst(.4, .12, 900); },
    dawn() { [0, 2, 4, 5].forEach((n, i) => bell(n, i * .16)); },
    end() { tone(196, 1.4, .16, 'triangle', 98); tone(147, 2, .14, 'triangle', 65, .35); },
    thunder() { burst(2.2, .3, 260); },
  };
})();
