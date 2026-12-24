/* His museum: a lobby of doorways, one for each part of his work, and a long 3D hall behind every door. */
import { $, $$, S, esc, el, wait, toast, icon, of, hasPic, thumb, full, count, newest } from './core.js';
import { onLeave } from './app.js'; import { openEasel } from './views-art.js'; import { still } from './water.js';

export function wings() {
  const all = of('painting').filter(hasPic).sort(newest), fav = all.filter(i => i.favorite), sh = k => S.shelves.filter(s => s.kind === k).sort((a, b) => a.sort - b.sort), used = new Set(S.shelves.map(s => s.id)), trips = new Set(sh('journey').map(s => s.id));
  const w = [{ id: 'best', title: fav.length >= 8 ? 'His favorites' : 'The newest work', list: fav.length >= 8 ? fav : all.slice(0, 30) }, ...sh('painting').map(s => ({ id: s.id, title: s.title, list: all.filter(i => i.shelf_id === s.id) })), { id: 'road', title: 'On the road', list: all.filter(i => trips.has(i.shelf_id)) }, { id: 'more', title: 'Everything else', list: all.filter(i => !used.has(i.shelf_id)) }];
  if (S.keeper && fav.length >= 8) w[0].title = 'Your favorites'; return w.filter(x => x.list.length);
}
/* Each door shows a picture no other door is showing, upright ones first because the doorways are tall. */
function covers(ws) { const took = new Set(), fit = i => Math.abs(Math.log((i.w || 4) / (i.h || 3) / .72)); [...ws].reverse().forEach(w => { const l = w.list.filter(i => !took.has(i.id)).slice(0, 40), c = [...(l.length ? l : w.list)].sort((a, b) => fit(a) - fit(b))[0]; w.cover = c; took.add(c.id); }); return ws; }
let came = null;

export async function walk(main, id) {
  const ws = wings(); if (!ws.length) { location.hash = '#/paintings'; return; } document.body.style.overflow = 'hidden';
  const w = id && ws.find(x => x.id === id); if (id && !w) { location.hash = '#/walk'; return; }
  const esc_ = e => { if (e.key === 'Escape' && !document.querySelector('dialog[open]')) location.hash = w ? '#/walk' : '#/paintings'; }; addEventListener('keydown', esc_); onLeave(() => removeEventListener('keydown', esc_));
  return w ? wing(main, w) : lobby(main, covers(ws));
}
function lobby(main, ws) {
  import('./gallery3d.js').catch(() => { });
  main.innerHTML = `<section class="walk lobby"><div class="lob"><header><h1>Which part of the museum?</h1></header><div class="doors">${ws.map(w => `<a class="dw" href="#/walk/${w.id}" data-w="${w.id}"><b>${esc(w.title)}</b><span class="arch"><i><img src="${esc(thumb(w.cover))}" alt=""></i></span><small>${count(w.list.length, 'painting')}</small></a>`).join('')}</div></div><div class="ov"><a class="btn quiet" href="#/paintings">${icon('left', 20)} Leave the museum</a></div><div class="veil3"></div></section>`;
  const box = $('.lob', main), veil = $('.veil3', main); ws.forEach(w => full(w.cover).then(u => { const i = $(`[data-w="${w.id}"] img`, main); if (i && u) { const p = new Image(); p.onload = () => i.src = u; p.src = u; } }).catch(() => { }));
  /* the camera move: the whole lobby rushes past until one doorway fills the screen */
  const into = a => { const r = $('.arch', a).getBoundingClientRect(), s = Math.max(innerWidth / r.width, innerHeight / r.height) * 1.5, b = box.getBoundingClientRect(), ox = r.left + r.width / 2 - b.left, oy = r.top + r.height * .55 - b.top; box.style.transformOrigin = `${ox}px ${oy}px`; return `translate(${innerWidth / 2 - ox - b.left}px,${innerHeight / 2 - oy - b.top}px) scale(${s})`; };
  let gone = false; $$('.dw', main).forEach(a => a.onclick = async e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); if (gone) return; gone = true; came = a.dataset.w; const to = '#/walk/' + came; if (still.matches) return void (location.hash = to);
    a.classList.add('go'); box.style.overflow = 'visible'; box.animate([{ transform: 'none' }, { transform: into(a) }], { duration: 950, easing: 'cubic-bezier(.62,.02,.82,.36)', fill: 'forwards' }); veil.animate([{ opacity: 0 }, { opacity: 0, offset: .68 }, { opacity: 1 }], { duration: 950, fill: 'forwards' }); await wait(960); if (main.contains(box)) location.hash = to; });
  const back = came && $(`[data-w="${came}"]`, main); came = null;
  if (back) { back.scrollIntoView({ block: 'center' }); if (!still.matches) { box.animate([{ transform: into(back) }, { transform: 'none' }], { duration: 850, easing: 'cubic-bezier(.15,.7,.2,1)' }); veil.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420 }); } setTimeout(() => back.focus({ preventScroll: true }), 60); }
  else if (!still.matches) $$('.dw', main).forEach((d, n) => d.animate([{ opacity: 0, transform: 'translateY(26px)' }, { opacity: 1, transform: 'none' }], { duration: 560, delay: 70 * n, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' }));
  if (matchMedia('(hover:hover)').matches && !still.matches) box.onpointermove = e => $$('.arch', box).forEach(a => { const r = a.getBoundingClientRect(); a.style.setProperty('--mx', Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / innerWidth * 2)).toFixed(3)); a.style.setProperty('--my', Math.max(-1, Math.min(1, (e.clientY - r.top - r.height / 2) / innerHeight * 2)).toFixed(3)); });
}
async function wing(main, w) {
  came = w.id; const n = w.list.length, hover = matchMedia('(hover:hover)').matches;
  main.innerHTML = `<section class="walk"><canvas tabindex="0" aria-label="${esc(w.title)}. The left and right arrow keys go from painting to painting."></canvas><div class="ov"><a class="btn" href="#/walk">${icon('left', 20)} All the rooms</a><a class="btn quiet" href="#/paintings">Leave<span class="wide"> the museum</span></a></div>
  <p class="tip" role="status">${hover ? 'Press the left and right arrows to go from painting to painting.' : 'Swipe, or tap the arrows, to go from painting to painting.'}</p>
  <div class="tour"><button type="button" class="rnd" data-s="-1" aria-label="Previous painting">${icon('left', 30)}</button><div class="mid"><button type="button" class="btn near" hidden>Look closer</button><label><span class="n">${count(n, 'painting')}</span><input type="range" min="1" max="${n}" value="1" aria-label="Go to a painting" ${n < 3 ? 'hidden' : ''}></label></div><button type="button" class="rnd" data-s="1" aria-label="Next painting">${icon('right', 30)}</button></div><div class="ld">${esc(w.title)}</div></section>`;
  const box = $('.walk', main), bar = $('input', box), num = $('.n', box);
  try {
    const { hall } = await import('./gallery3d.js'); if (!box.isConnected) return; const h = await hall(box, w.list, { title: w.title, open: k => openEasel(w.list, k), at: k => { num.textContent = `${k + 1} of ${n}`; bar.value = k + 1; } }); if (!box.isConnected) return h.stop(); onLeave(h.stop);
    $$('[data-s]', box).forEach(b => b.onclick = () => h.step(+b.dataset.s)); bar.oninput = () => h.to(bar.value - 1); const ld = $('.ld', box); ld.style.opacity = 0; setTimeout(() => ld.remove(), 600);
  } catch (e) { console.warn(e); if (!box.isConnected) return; toast('This device can’t open the 3D museum.'); location.hash = '#/paintings'; }
}
