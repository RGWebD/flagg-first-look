/* A small jazz trio for the little films: upright bass, brushes, electric piano, and a vibraphone on top.
   Every note is worked out here, so there is nothing to license, and each film gets its own tune. */
const V = { M: [4, 7, 11, 14], m: [3, 7, 10, 14], d: [4, 10, 14, 21], a: [4, 8, 10, 15], h: [3, 6, 10, 17] };                                   /* chord voicings, no root: the bass has it */
const SC = { M: [0, 2, 4, 7, 9, 11], m: [0, 2, 3, 5, 7, 9, 10], d: [0, 2, 4, 5, 7, 9, 10], a: [0, 1, 3, 4, 6, 8, 10], h: [0, 1, 3, 5, 6, 8, 10] };   /* what sits well over each */
const FIFTH = { M: 7, m: 7, d: 7, a: 8, h: 6 }, THIRD = { M: 4, m: 3, d: 4, a: 4, h: 3 };
/* Changes: each bar is one chord or two. The last two bars always lead home. */
const TUNES = [
  { bpm: 116, home: 'M', bars: ['0M', '9a', '2m', '7d', '4m', '9a', '2m', '7d'] },
  { bpm: 108, home: 'M', bars: ['0M', '0M', '2d', '2d', '2m', '7d', '0M', '4m 9a'] },
  { bpm: 104, home: 'm', bars: ['0m', '0m', '5m', '10d', '3M', '8M', '2h', '7a'] },
  { bpm: 120, home: 'd', bars: ['0d', '5d', '0d', '0d', '5d', '5d', '0d', '9a', '2m', '7d', '0d 9a', '2m 7d'] },
];
/* Lead phrases, two bars each, in beats: [when, how long]. The .66s are the swing. */
const LICKS = [
  [[0, 1.5], [1.66, .4], [2, .66], [2.66, .4], [3, 1], [4.66, 1.8]],
  [[.66, .5], [1, .66], [1.66, .4], [2, 1.4], [4, .66], [4.66, .5], [5, 1.8]],
  [[1.66, .4], [2, .66], [2.66, .4], [3, .66], [3.66, 1.6], [5.66, 1.6]],
  [[0, .66], [.66, .5], [1.66, 1.6], [3.66, .5], [4, .66], [4.66, 2]],
  [[2.66, .4], [3, .66], [3.66, .4], [4, 1.6], [6, .66], [6.66, 1.2]],
];
const COMP = [[0, 1.66], [.66, 2.66], [1.66, 3.66], [0, 2.66], [1, 2.66]], hz = m => 440 * 2 ** ((m - 69) / 12);

export async function score(len, seed, voice, at, R) {
  const sr = 44100, c = new OfflineAudioContext(2, Math.ceil(len * sr), sr), mus = c.createGain(), glue = c.createDynamicsCompressor(), room = c.createConvolver(), send = c.createGain();
  glue.threshold.value = -16; glue.ratio.value = 2.5; glue.attack.value = .012; glue.release.value = .22; glue.connect(mus); mus.connect(c.destination);
  const ir = c.createBuffer(2, sr * 1.1, sr); for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let z = 0; for (let i = 0; i < d.length; i++) { z += .35 * ((R() * 2 - 1) - z); d[i] = z * (1 - i / d.length) ** 4; } } room.buffer = ir; send.connect(room); room.connect(glue);
  const chan = (gain, pan, wet) => { const g = c.createGain(), p = c.createStereoPanner(), w = c.createGain(); g.gain.value = gain; p.pan.value = pan; w.gain.value = wet; g.connect(p); p.connect(glue); p.connect(w); w.connect(send); return g; };
  const bass = chan(1.1, -.05, .06), keys = chan(.36, -.28, .3), vibes = chan(.5, .26, .42), kit = chan(.5, .12, .2);
  const play = (buf, t, v, to, rate = 1) => { t = Math.max(0, t); if (t >= len) return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = buf; s.playbackRate.value = rate; g.gain.value = v; s.connect(g); g.connect(to); s.start(t); };
  const made = (sec, f) => { const b = c.createBuffer(1, Math.ceil(sec * sr), sr), d = b.getChannelData(0); f(d); let pk = 0; for (const x of d) pk = Math.max(pk, Math.abs(x)); for (let i = 0; i < d.length; i++) d[i] /= pk || 1; return b; };

  /* a plucked string: a burst of noise going round a loop the length of the note */
  const strings = {}, string = m => strings[m] ||= made(1.7, d => { const P = sr / hz(m), n = Math.floor(P - .5), fr = P - .5 - n, L = new Float32Array(n + 2); let z = 0; for (let i = 0; i < L.length; i++) { z += .16 * ((R() * 2 - 1) - z); L[i] = z; } let k = 0, last = 0; const N = L.length; for (let i = 0; i < d.length; i++) { const a = L[(k + N - n) % N], b = L[(k + N - n - 1) % N], x = a + (b - a) * fr, y = (x + last) * .5 * .9965; last = x; L[k] = y; k = (k + 1) % N; d[i] = y * Math.min(1, i / 160) * Math.exp(-i / sr * 1.5); } });
  const pluck = (m, t, v, d) => { t = Math.max(0, t); if (t >= len) return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = string(m); g.gain.setValueAtTime(v, t); g.gain.setValueAtTime(v, t + d); g.gain.exponentialRampToValueAtTime(.001, t + d + .09); s.connect(g); g.connect(bass); s.start(t); s.stop(t + d + .12); };
  /* bells and tines: one tone bending another */
  const bell = (m, t, v, d, to, ratio, depth, trem) => { t = Math.max(0, t); if (t >= len) return; const f = hz(m), o = c.createOscillator(), q = c.createOscillator(), i = c.createGain(), g = c.createGain(), end = Math.min(len, t + d + .5); o.frequency.value = f; q.frequency.value = f * ratio; i.gain.setValueAtTime(f * depth * (.6 + v), t); i.gain.exponentialRampToValueAtTime(f * depth * .04 + .01, t + .32); q.connect(i); i.connect(o.frequency); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .005); g.gain.setTargetAtTime(v * .3, t + .005, .55); g.gain.setTargetAtTime(0, t + d, .09); o.connect(g);
    if (trem) { const l = c.createOscillator(), a = c.createGain(), w = c.createGain(); l.frequency.value = 5.2; a.gain.value = .2; w.gain.value = .8; l.connect(a); a.connect(w.gain); g.connect(w); w.connect(to); l.start(t); l.stop(end); } else g.connect(to); o.start(t); q.start(t); o.stop(end); q.stop(end); };
  const high = (d, k = .75) => { let px = 0, py = 0; for (let i = 0; i < d.length; i++) { const x = d[i]; py = k * (py + x - px); px = x; d[i] = py; } };
  const PING = [3127, 4211, 5333, 6473, 7919, 9241], ride = made(1.5, d => { for (let i = 0; i < d.length; i++) { const t = i / sr; let s = (R() * 2 - 1) * (.5 * Math.exp(-t * 26) + .3 * Math.exp(-t * 3.4)); PING.forEach((f, k) => s += .13 * Math.sin(6.2832 * f * t + k) * Math.exp(-t * (4 + k))); d[i] = s; } high(d, .5); });
  const hat = made(.09, d => { for (let i = 0; i < d.length; i++) d[i] = (R() * 2 - 1) * Math.exp(-i / sr * 60); high(d, .4); }), brush = made(.34, d => { let z = 0; for (let i = 0; i < d.length; i++) { const t = i / sr; z += .5 * ((R() * 2 - 1) - z); d[i] = z * Math.min(1, t / .035) * Math.exp(-t * 11); } high(d, .8); });

  /* The number of bars is fitted to the film, so the last chord lands as his name comes up. */
  const T = TUNES[seed % TUNES.length], key = [0, 5, 10, 3, 7][(seed >>> 3) % 5], home = len - 2.9, n = Math.max(2, Math.round(home / (240 / T.bpm))), bar = home / n, beat = bar / 4, two = T.bars.length === 12 ? ['2m', '7d'] : T.bars.slice(-2).join() === '2h,7a' ? ['2h', '7a'] : ['2m', '7d'];
  const parse = s => s.split(' ').map(x => ({ r: (key + parseInt(x)) % 12, q: x.at(-1) })), bars = Array.from({ length: n }, (_, k) => parse(k >= n - 2 ? two[k - n + 2] : T.bars[k % T.bars.length])), last = { r: key, q: T.home }, chordAt = (k, b) => k >= n ? last : bars[k][b >= 2 ? bars[k].length - 1 : 0];
  const near = (pc, m) => m + ((pc - m) % 12 + 18) % 12 - 6, into = (pc, lo) => lo + ((pc - lo) % 12 + 12) % 12, late = () => (R() - .5) * .012;

  /* bass: root, a walk through the chord, then a half step into the next one */
  let b0 = into(key, 33); for (let k = 0; k < n; k++) for (let q = 0; q < 4; q++) { const C = chordAt(k, q), N = q === 3 ? chordAt(k + 1, 0) : chordAt(k, q + 1), turns = q === 3 || (bars[k].length > 1 && q === 1); let m;
    if (q === 0 || (bars[k].length > 1 && q === 2)) m = near(C.r, b0); else if (turns) { const g = near(N.r, b0); m = g + (b0 > g ? 1 : -1); } else m = near((C.r + (q === 1 ? (R() < .5 ? THIRD : FIFTH)[C.q] : FIFTH[C.q])) % 12, b0 + (R() < .5 ? 2 : -2));
    while (m < 29) m += 12; while (m > 50) m -= 12; pluck(m, (k * 4 + q) * beat + late(), .8 + (q % 2 ? .12 : 0), beat * .88); if (R() < .1 && q === 3) pluck(m, (k * 4 + q + .66) * beat, .45, beat * .26); b0 = m; }
  /* piano: short, off the beat, never the same way for long */
  for (let k = 0; k < n; k++) { const P = COMP[Math.floor(R() * COMP.length)]; for (const x of P) { const push = x > 3.5, C = push ? chordAt(k + 1, 0) : chordAt(k, x), d = R() < .3 ? 1.3 : .5; V[C.q].forEach((o, i) => bell(into((C.r + o) % 12, 53), (k * 4 + x) * beat + late() + i * .004, .15 + R() * .05, d * beat, keys, 1, 1.3)); } }
  /* brushes */
  for (let k = 0; k < n; k++) for (let q = 0; q < 4; q++) { const t = (k * 4 + q) * beat; play(ride, t + late() / 2, q % 2 ? .3 : .22, kit); if (q % 2) { play(ride, t + .66 * beat, .13 + R() * .06, kit); play(hat, t, .24, kit); play(brush, t, .34, kit); } else play(brush, t, .15, kit, .8); if (R() < .12) play(brush, t + .66 * beat, .2, kit, 1.2); }
  /* vibraphone: a phrase, its answer, then some room */
  const A = LICKS[seed % LICKS.length], B = LICKS[(seed + 1 + (seed >>> 5) % 4) % LICKS.length]; let mel = 74, dir = 1;
  for (let k = 1, ph = 0; k < n; k += 2, ph++) { if (ph % 4 === 3 && k + 2 < n) continue; const L = ph % 4 === 2 ? B : A; L.forEach(([x, d], i) => { const kk = k + Math.floor(x / 4); if (kk >= n || (kk === n - 1 && x % 4 > 2.7)) return; const C = chordAt(kk, x % 4), long = d >= 1, pcs = (long ? V[C.q] : SC[C.q]).map(o => (C.r + o) % 12); if (mel > 82) dir = -1; if (mel < 68) dir = 1; if (R() < .22) dir = -dir;
    let m = mel + dir; for (let s = 0; s < 12 && !pcs.includes(((m % 12) + 12) % 12); s++) m += dir; if (i && !long && R() < .2) m = near((C.r + V[C.q][1]) % 12, mel + dir * 5); m = Math.max(63, Math.min(87, m)); if (!pcs.includes(m % 12)) m = near(pcs[0], m); if (long && R() < .3) bell(m - 1, (k * 4 + x) * beat - .07, .13, .06, vibes, 4, .5, true);
    bell(m, (k * 4 + x) * beat + late() + .008, (long ? .34 : .27) + R() * .05, d * beat * .95, vibes, 4, .55, true); mel = m; }); }
  /* home */
  const F = { M: [4, 9, 14, 19], m: [3, 9, 14, 19], d: [4, 10, 14, 21] }[T.home]; pluck(into(key, 29), home, .95, 2.4); F.forEach((o, i) => bell(into((key + o) % 12, 55), home + i * .045, .2, 2.4, keys, 1, 1.1)); bell(into((key + 2) % 12, 74), home + .2, .3, 2.4, vibes, 4, .5, true); play(ride, home, .3, kit, .9);

  const G = mus.gain; G.setValueAtTime(.9, 0); if (voice) { G.setValueAtTime(.9, Math.max(0, at - .6)); G.linearRampToValueAtTime(.24, at); G.setValueAtTime(.24, Math.min(len, at + voice.duration)); G.linearRampToValueAtTime(.9, Math.min(len, at + voice.duration + 1)); const s = c.createBufferSource(); s.buffer = voice; let pk = 0; const d = voice.getChannelData(0); for (let i = 0; i < d.length; i += 7) pk = Math.max(pk, Math.abs(d[i])); const g = c.createGain(); g.gain.value = Math.min(4, .85 / Math.max(.05, pk)); s.connect(g); g.connect(c.destination); s.start(at); }
  G.setValueAtTime(voice && at + voice.duration + 1 > len - 1.6 ? .5 : .9, len - 1.6); G.linearRampToValueAtTime(0, len - .05);
  const out = await c.startRendering(); let pk = 0; for (let ch = 0; ch < 2; ch++) for (const x of out.getChannelData(ch)) pk = Math.max(pk, Math.abs(x)); const k = voice ? Math.min(1, .95 / pk) : Math.min(3, .82 / pk); for (let ch = 0; ch < 2; ch++) { const d = out.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] *= k; } return out;
}
