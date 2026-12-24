/* The music under a little film: quiet piano pieces by AlkaKrab (from Piano Instrumental, used under their license, shortened and softened).
   The license allows them in apps and videos, but not passing on the whole tracks, so only these short cuts belong here.
   If he has recorded his own voice for the film, the music drops well below it. */
/* Each with its own level, so no film is louder than another. */
const TRACKS = [['piano-8', .6], ['piano-4', .8], ['piano-7', .58], ['piano-3', .54]];
export async function score(len, seed, voice, at) {
  const R = 44100, c = new OfflineAudioContext(2, Math.ceil(len * R), R), end = c.createGain(); end.connect(c.destination); end.gain.setValueAtTime(1, Math.max(0, len - 3)); end.gain.linearRampToValueAtTime(0, len - .05);
  const [name, level] = TRACKS[Math.abs(seed) % TRACKS.length], r = await fetch(`music/${name}.m4a`); if (r.ok) { const b = await c.decodeAudioData(await r.arrayBuffer()), g = c.createGain(), soft = c.createBiquadFilter(), calm = voice ? level * .26 : level; soft.type = 'highshelf'; soft.frequency.value = 2200; soft.gain.value = -5; g.connect(soft); soft.connect(end); g.gain.setValueAtTime(0, 0); g.gain.linearRampToValueAtTime(calm, 1.2);
    /* a longer film gets the same music again, one pass melting into the next */
    const X = 2.5; for (let t = 0; t < len; t += b.duration - X) { const s = c.createBufferSource(), k = c.createGain(); s.buffer = b; s.connect(k); k.connect(g); if (t) { k.gain.setValueAtTime(0, t); k.gain.linearRampToValueAtTime(1, t + X); } else k.gain.setValueAtTime(1, 0); k.gain.setValueAtTime(1, t + b.duration - X); k.gain.linearRampToValueAtTime(0, t + b.duration); s.start(t); } }
  if (voice) { const s = c.createBufferSource(), g = c.createGain(), d = voice.getChannelData(0); let pk = 0; for (let i = 0; i < d.length; i += 7) pk = Math.max(pk, Math.abs(d[i])); s.buffer = voice; g.gain.value = Math.min(4, .8 / Math.max(.05, pk)); s.connect(g); g.connect(c.destination); s.start(at); }
  return c.startRendering();
}
