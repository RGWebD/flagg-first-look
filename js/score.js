/* The sound for a little film: his own voice, when he has recorded one. There is no made-up music.
   Real recordings he has the rights to can be mixed in under the voice here. */
export async function score(len, voice, at) {
  if (!voice) return null; const c = new OfflineAudioContext(2, Math.ceil(len * 44100), 44100), s = c.createBufferSource(), g = c.createGain(), d = voice.getChannelData(0); let pk = 0; for (let i = 0; i < d.length; i += 7) pk = Math.max(pk, Math.abs(d[i]));
  s.buffer = voice; g.gain.value = Math.min(4, .85 / Math.max(.05, pk)); s.connect(g); g.connect(c.destination); s.start(at); return c.startRendering();
}
