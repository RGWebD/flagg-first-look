/* The music under a little film: quiet piano pieces by AlkaKrab (from four of their free piano packs, used under their license, shortened and softened).
   The license allows them in apps and videos, but not passing on the whole tracks, so only these short cuts belong here.
   If he has recorded his own voice for the film, the music drops well below it. */
/* Each with its own level, so no film is louder than another. */
const TRACKS = [['8', 0.6], ['4', 0.8], ['7', 0.58], ['3', 0.85], ['a1', 1], ['a6', 0.78], ['b1', 0.99], ['b2', 0.95], ['b3', 0.93], ['b4', 0.84], ['b5', 0.89], ['b6', 0.87], ['b7', 0.89], ['b8', 1], ['c1', 0.79], ['c2', 0.79], ['c3', 0.78], ['c4', 1], ['c5', 0.78], ['c6', 0.78], ['c7', 0.89], ['c8', 0.78], ['d1', 0.82], ['d2', 0.85], ['d3', 0.82], ['d4', 0.78], ['d5', 0.95], ['d6', 0.95], ['d7', 0.87], ['d8', 0.78]];
/* Every film he opens gets the next song from a shuffled pile, and none comes round again until all have played.
   A film keeps its song while the page is open, so what he hears is what he shares. */
const given = new Map();
function next() {
  let q = []; const all = TRACKS.map(t => t[0]); try { q = JSON.parse(localStorage.songs || '[]').filter(n => all.includes(n)); } catch { }
  let last = null; try { last = localStorage.song; } catch { }
  if (!q.length) { q = all; for (let i = q.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [q[i], q[j]] = [q[j], q[i]]; } if (q[0] === last) q.push(q.shift()); }
  const n = q.shift(); try { localStorage.songs = JSON.stringify(q); localStorage.song = n; } catch { } return n;
}
export const songFor = id => given.get(id) || given.set(id, next()).get(id);
export async function score(len, film, voice, at) {
  const R = 44100, c = new OfflineAudioContext(2, Math.ceil(len * R), R), end = c.createGain(); end.connect(c.destination); end.gain.setValueAtTime(1, Math.max(0, len - 3)); end.gain.linearRampToValueAtTime(0, len - .05);
  const name = songFor(film), level = TRACKS.find(t => t[0] === name)[1], r = await fetch(`music/piano-${name}.m4a`); if (r.ok) { const b = await c.decodeAudioData(await r.arrayBuffer()), g = c.createGain(), soft = c.createBiquadFilter(), calm = voice ? level * .26 : level; soft.type = 'highshelf'; soft.frequency.value = 2200; soft.gain.value = -5; g.connect(soft); soft.connect(end); g.gain.setValueAtTime(0, 0); g.gain.linearRampToValueAtTime(calm, 1.2);
    /* a longer film gets the same music again, one pass melting into the next */
    const X = 2.5; for (let t = 0; t < len; t += b.duration - X) { const s = c.createBufferSource(), k = c.createGain(); s.buffer = b; s.connect(k); k.connect(g); if (t) { k.gain.setValueAtTime(0, t); k.gain.linearRampToValueAtTime(1, t + X); } else k.gain.setValueAtTime(1, 0); k.gain.setValueAtTime(1, t + b.duration - X); k.gain.linearRampToValueAtTime(0, t + b.duration); s.start(t); } }
  if (voice) { const s = c.createBufferSource(), g = c.createGain(), d = voice.getChannelData(0); let pk = 0; for (let i = 0; i < d.length; i += 7) pk = Math.max(pk, Math.abs(d[i])); s.buffer = voice; g.gain.value = Math.min(4, .8 / Math.max(.05, pk)); s.connect(g); g.connect(c.destination); s.start(at); }
  return c.startRendering();
}
