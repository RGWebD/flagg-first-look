import { $, $$, S, db, live, esc, el, must, wait, toast, sheet, closeSheet, busy, plain, icon, loadAll, signThumbs, saveItem, of, hasPic, thumb, full, kindOf, count, day, today, when, newest, item, sure, peek } from './core.js';
import { InkWash, flood, still } from './water.js';
import * as art from './views-art.js'; import * as life from './views-life.js'; import * as book from './views-book.js'; import * as home from './views-home.js'; import * as extra from './views-more.js'; import * as film from './reels.js';

export const ROOMS = [['', 'Studio', '#38485a', '#5d7186'], ['paintings', 'Paintings', '#3d5a9c', '#7f97c9'], ['photos', 'Photographs', '#3b8fa8', '#8cc3cf'], ['journal', 'Journal', '#a9522b', '#d59a62'], ['journeys', 'Journeys', '#647a35', '#a9b562'], ['kids', 'For the kids', '#a52f4a', '#d98a7d'], ['book', 'The book', '#d09a34', '#e8c877'], ['honors', 'Achievements', '#2f7a6b', '#86bdb0'], ['films', 'Little films', '#8f3f25', '#d59a62'], ['water', 'Scratch paper', '#6c5a94', '#a697c9']];
const main = $('#main'), nav = $('#nav'); let leave = [], tap = null, turn = 0;
export const onLeave = f => leave.push(f);
addEventListener('pointerdown', e => tap = [e.clientX, e.clientY, Date.now()], { passive: true, capture: true });

function chrome(on) {
  document.body.classList.toggle('signed', !!S.me); if (!S.me) { nav.innerHTML = ''; return; }
  const room = r => `<a class="pan" href="#/${r[0]}" style="--c:${r[2]}" ${on === r[0] ? 'aria-current="page"' : ''}><i aria-hidden="true"></i><span>${r[0] === 'kids' && !S.keeper ? 'Letters' : r[1]}</span></a>`;
  nav.innerHTML = `<nav class="tin" aria-label="Main"><div class="top"><a class="mark" href="#/" aria-label="Flagg, back to the studio"></a><a class="rnd" href="#/find" aria-label="Find anything">${icon('search', 22)}</a></div><div class="lid">${ROOMS.map(room).join('')}</div>${S.keeper ? `<button type="button" class="btn add" data-add>${icon('plus')} Add</button>` : ''}<div class="foot"><a href="#/settings">${S.keeper ? 'Family and settings' : 'Settings'}</a><button type="button" data-out>Sign out</button></div></nav>
  <nav class="dock" aria-label="Main">${[ROOMS[0], ROOMS[1]].map(room).join('')}${S.keeper ? `<button type="button" data-add aria-label="Add something" style="place-content:center"><span class="plus">${icon('plus', 24)}</span></button>` : room(ROOMS[6])}${room(ROOMS[S.keeper ? 3 : 5])}<button type="button" data-more style="--c:#56606f" class="pan"><i aria-hidden="true"></i><span>More</span></button></nav>`;
  $$('[data-add]', nav).forEach(b => b.onclick = () => life.addSheet()); $$('[data-out]', nav).forEach(b => b.onclick = signOut);
  $('[data-more]', nav).onclick = () => { const d = sheet(`<h2>The paint tin</h2><div class="more">${ROOMS.map(room).join('')}</div><div class="row" style="margin-top:14px"><a class="btn quiet" href="#/find">${icon('search')} Find anything</a><a class="link" href="#/settings">${S.keeper ? 'Family and settings' : 'Settings'}</a><button type="button" class="link" data-o>Sign out</button></div>`); $$('a', d).forEach(a => a.addEventListener('click', () => closeSheet())); $('[data-o]', d).onclick = signOut; };
}
/* Shows him exactly what one of them would see, using the same rules the database enforces. Nothing can be changed while looking. */
export const theirs = (i, kid, later) => i.kind === 'letter' ? (i.kid_id === kid || i.everyone) && (later || !!i.given_at || (!!i.open_on && i.open_on <= today())) : (!i.kid_id || i.kid_id === kid) && (i.reach === 'now' || (later && i.reach === 'later'));
export function lookAs(k) {
  const mine = S.items, me = S.me; S.waiting = mine.filter(i => i.kind === 'letter' && (i.kid_id === k.id || i.everyone) && !theirs(i, k.id)); Object.assign(S, { items: mine.filter(i => theirs(i, k.id)), keeper: false, as: k, me: { ...me, role: 'kid', kid_id: k.id, name: k.name, prefs: {} }, realShelves: S.shelves }); S.shelves = S.shelves.filter(s => S.items.some(i => i.shelf_id === s.id));
  const b = el(`<div class="lookbar" role="status"><span>This is what ${esc(k.name)} sees today.</span><button type="button" class="btn">Back to yours</button></div>`); document.body.append(b); $('button', b).onclick = () => { b.remove(); Object.assign(S, { items: mine, me, keeper: true, as: null, waiting: null, shelves: S.realShelves }); location.hash === '#/kids/' + k.id ? go(true) : location.hash = '#/kids/' + k.id; }; room = null; location.hash === '#/' ? go() : location.hash = '#/';
}
async function signOut() { if (S.as) return toast('Go back to yours first.'); closeSheet(); await db.auth.signOut(); S.me = null; history.replaceState(null, '', location.pathname); door(); }

const ROUTES = [
  [/^$/, '', home.studio], [/^paintings(?:\/shelf\/([\w-]+))?$/, 'paintings', art.paintings], [/^walk(?:\/([\w-]+))?$/, 'paintings', art.walk], [/^photos$/, 'photos', life.photos], [/^photos\/([\w-]+)$/, 'photos', life.album],
  [/^journal$/, 'journal', life.journal], [/^journal\/([\w-]+)$/, 'journal', life.entry], [/^write(?:\/([\w-]+))?$/, 'journal', life.write], [/^journeys$/, 'journeys', life.journeys], [/^journeys\/([\w-]+)$/, 'journeys', life.journey],
  [/^kids$/, 'kids', life.kids], [/^kids\/([\w-]+)$/, 'kids', life.kid], [/^letter\/([\w-]+)$/, 'kids', life.letter], [/^letter\/to\/([\w-]+)$/, 'kids', life.writeLetter], [/^letter\/([\w-]+)\/edit$/, 'kids', life.editLetter],
  [/^book$/, 'book', book.contents], [/^book\/([\w-]+)$/, 'book', book.chapter], [/^ask\/([\w-]+)$/, 'book', book.ask], [/^read$/, 'book', book.read], [/^honors$/, 'honors', extra.honors], [/^films$/, 'films', film.reels], [/^reel\/([\w-]+)$/, 'films', film.reel], [/^find$/, 'find', extra.find], [/^tell(?:\/([\w-]+))?$/, 'paintings', extra.tell], [/^water$/, 'water', art.water], [/^settings$/, 'settings', home.settings]];
/* Each room opens under one of his paintings. It starts as pen line and takes color, and a finger or the mouse carries water across it. */
const MAST = { photos: 'DYnu5NzxQgG', journal: 'DfxXYmple6g', kids: 'BctOpfplSiV', book: 'C1YYZm_srnP', honors: 'DWH_7TjD5dx', films: 'C9aNAZaRHSn', settings: 'DI6RNSixHak', find: 'DHROq42vwQx' };
function dress(path) {
  const h = $('.head', main), a = MAST[path]; if (!h || !a || $('.arc,.bench', main)) return; h.classList.add('under'); const c = el('<canvas class="mast" aria-hidden="true"></canvas>'); main.prepend(c);
  const w = new InkWash(c, { cover: true, feather: .2, focus: [.5, .45] }); if (w.dead) return c.remove(), h.classList.remove('under'); leave.push(() => w.free());
  w.load(`art/${a}.webp`).then(async () => { w.brush(main, .075); w.draw(1.7, still.matches ? 1.5 : 0); if (still.matches) return; await wait(650); for (const [x, y, r] of [[.62, .4, .12], [.8, .62, .13], [.46, .58, .11], [.9, .3, .12], [.7, .75, .12]]) { w.drop(x, y, r); await wait(330); } w.draw(1.7, 1.25); }).catch(() => c.remove());
}
let room = null;
export async function go(fast) {
  if (!S.me) return door(); const path = location.hash.replace(/^#\/?/, ''), hit = ROUTES.find(r => r[0].test(path)); if (!hit) { location.hash = '#/'; return; }
  const my = ++turn, args = hit[0].exec(path).slice(1), R = ROOMS.find(r => r[0] === hit[1]) || ROOMS[0];
  const swap = async () => { if (my !== turn) return; leave.splice(0).forEach(f => { try { f(); } catch (e) { console.warn(e); } }); if ($('#easel').open) $('#easel').close(); chrome(hit[1]); document.documentElement.style.setProperty('--pig', R[2]); main.replaceChildren(); document.body.style.overflow = ''; scrollTo(0, 0);
    try { await hit[2](main, ...args); lift(main); dress(path); if (peek && /^($|write|letter|ask|tell)/.test(path)) main.prepend(el('<div class="warnbar first"><span><b>This is a first look.</b> Go anywhere you like, but nothing you write or add is saved yet.</span></div>')); document.title = (hit[1] ? R[1] + ' · ' : '') + 'The Flagg Sketchbook'; } catch (e) { console.error(e); main.innerHTML = `<div class="empty"><h2>That page didn’t open</h2><p>${esc(plain(e))}</p><a class="btn quiet" href="#/">Back to the studio</a></div>`; } };
  const move = !fast && room !== null && room !== hit[1]; room = hit[1];
  if (move) await flood(tap && Date.now() - tap[2] < 900 ? tap : null, R[2], swap, R[3]); else await swap(); if (my === turn && !fast) main.focus({ preventScroll: true });
}
addEventListener('hashchange', () => go());

/* Pictures fade up once they have arrived, and lean toward the hand. */
export function lift(root) { if (root) $$('.pic img', root).forEach(i => i.complete && i.naturalWidth ? i.classList.add('in') : i.addEventListener('load', () => i.classList.add('in'), { once: true })); }
new MutationObserver(m => m.forEach(x => x.addedNodes.forEach(n => n.nodeType === 1 && lift(n.parentNode)))).observe(main, { childList: true, subtree: true });
if (matchMedia('(hover:hover)').matches) document.addEventListener('pointermove', e => { const p = e.target.closest?.('.pic'); if (!p || still.matches) return; const b = p.getBoundingClientRect(); p.style.setProperty('--ry', ((e.clientX - b.left) / b.width - .5) * 9 + 'deg'); p.style.setProperty('--rx', (.5 - (e.clientY - b.top) / b.height) * 7 + 'deg'); }, { passive: true });

/* ---------- the front door ---------- */
const DOOR = ['DhQYExWudce', 'DeSnGLpv-yd', 'Df-rDVBt1m4', 'DduVD_NBGrd', 'DdeH3_dhFD3']; let stage = null;
async function signIn(name, pw) {
  if (!live) return 'The sketchbook isn’t connected yet.';
  const { error } = await db.auth.signInWithPassword({ email: name.trim().toLowerCase().replace(/\s+/g, '') + '@sketchbook.test', password: pw });
  if (error) return /invalid/i.test(error.message) ? 'That name and password don’t match.' : plain(error);
  return (await enter()) ? '' : 'This sign-in isn’t part of the sketchbook.';
}
async function setDesk(form, hello) { const { desk } = await import('./door.js'); document.body.classList.add('at-desk'); try { stage = await desk(main, { form, hello, leave: f => leave.push(() => { stage = null; document.body.classList.remove('at-desk'); f(); }) }); if (!stage && !$('.desk3')) document.body.classList.remove('at-desk'); return stage; } catch (e) { document.body.classList.remove('at-desk'); throw e; } }
let doors = 0;
async function door() {
  const my = ++doors; /* if two things ask for the door at once, only the last one opens it */
  leave.splice(0).forEach(f => f()); chrome(); room = null; document.title = 'The Flagg Sketchbook';
  try { const s = await setDesk(true); if (my !== doors) return; if (s) { s.onsubmit(async (n, p) => { const bad = await signIn(n, p); if (!bad) arrive().catch(e => { console.error(e); go(true); }); return bad; }); return; } } catch (e) { console.warn('Plain door:', e); } if (my === doors) plainDoor();
}
/* For the rare browser that can't draw the book. */
function plainDoor() {
  const pick = DOOR[Math.floor(Math.random() * DOOR.length)], wide = innerWidth > 860;
  main.innerHTML = `<section class="door"><canvas aria-hidden="true"></canvas><div class="in"><h1 aria-label="The Flagg Sketchbook"><span aria-hidden="true">The Flagg</span><span aria-hidden="true">Sketchbook</span></h1>
    <form method="post"><label>Your name<input name="who" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" required></label><label>Password<input name="pw" type="password" autocomplete="current-password" required></label><p class="bad" role="alert"></p><div class="row"><button class="btn">Open the sketchbook</button><button type="button" class="link" data-show>Show password</button></div></form></div></section>`;
  const f = $('form', main), w = new InkWash($('canvas', main), { feather: .16, focus: wide ? [.94, .5] : [.5, .4], grow: wide ? .98 : 1 }); leave.push(() => w.free()); if (w.dead) { $('.door', main).classList.add('flat'); $('.door', main).style.setProperty('--art', `url(../art/${pick}.webp)`); }
  w.brush($('.door', main), .06); w.load(`art/${pick}.webp`).then(async () => { w.draw(1.7, 0); await wait(1500); for (const [x, y, r] of wide ? [[.72, .32, .05], [.8, .62, .06], [.63, .55, .04]] : [[.5, .2, .06], [.6, .4, .06]]) { w.drop(x, y, r); await wait(650); } }).catch(() => { });
  $('[data-show]', f).onclick = e => { const p = f.pw, on = p.type === 'password'; p.type = on ? 'text' : 'password'; e.target.textContent = on ? 'Hide password' : 'Show password'; };
  f.onsubmit = async e => {
    e.preventDefault(); const b = $('.btn', f), bad = $('.bad', f); bad.textContent = ''; b.disabled = true; b.textContent = 'Opening…'; const msg = await signIn(f.who.value, f.pw.value); if (msg) { bad.textContent = msg; b.disabled = false; b.textContent = 'Open the sketchbook'; return; } w.draw(1.7, 1.5); await wait(still.matches ? 0 : 1300); await arrive();
  };
}
async function enter() { const { data } = await db.auth.getSession(); if (!data.session) return false; await loadAll(); S.me = S.people.find(p => p.id === data.session.user.id); if (!S.me) { await db.auth.signOut(); return false; } S.keeper = S.me.role === 'keeper'; await signThumbs(); return true; }
async function arrive() {
  if (S.me.must_change) return newPassword(true, arrive);
  const in_ = () => { room = ''; if (location.hash.length > 2 && S.keeper && !S.me.prefs.welcomed) history.replaceState(null, '', '#/'); return go(true); };
  if (S.keeper && !S.me.prefs.welcomed) {
    try { if (!stage) await setDesk(false); } catch (e) { console.warn('Plain letter:', e); }
    if (stage) { const s = stage; await s.letter(await home.giftWords(), home.welcome); return s.through(3, () => go(true)); }
    return home.gift(async () => { room = ''; await flood(tap, '#3d5a9c', () => go(true), '#7f97c9'); });
  }
  if (stage) return stage.through(1, in_);
  /* Signed in already: the book still opens for him, every time. Not for anyone who has asked their device for less motion. */
  if (!$('.door') && !still.matches) return intro(in_);
  if (!$('.door')) return go(true); room = null; await flood(tap, '#38485a', () => go(true), '#7f97c9');
}
/* Skip works from the first moment, even while the book is still loading. */
async function intro(in_) {
  let cut; const my = turn, skip = new Promise(ok => cut = ok), key = e => { if (!(e.metaKey || e.ctrlKey || e.altKey || e.key === 'Tab')) cut(); };
  main.addEventListener('click', cut); addEventListener('keydown', key);
  try { const s = await Promise.race([setDesk(false, S.me.name), skip.then(() => null)]); if (s && await s.play(in_, skip)) return; } catch (e) { console.warn('No intro:', e); } finally { main.removeEventListener('click', cut); removeEventListener('keydown', key); }
  if (my !== turn) return; /* he has already gone somewhere */
  await flood(null, '#38485a', () => { document.body.classList.remove('at-desk'); return in_(); }, '#7f97c9');
}
export function newPassword(first, done) {
  const d = sheet(`<h2>${first ? 'Choose your own password' : 'Change your password'}</h2>${first ? '<p>The one you just used was only to get you in. Three or four plain words make a good one.</p>' : ''}<form><label>New password<input name="a" type="password" autocomplete="new-password" minlength="8" required></label><label>Type it again<input name="b" type="password" autocomplete="new-password" required></label><p class="bad" role="alert"></p><button class="btn">Save it</button></form>`);
  if (first) { $('.shut', d).remove(); d.onclick = null; d.oncancel = e => e.preventDefault(); }
  $('form', d).onsubmit = async e => { e.preventDefault(); const f = e.target; if (f.a.value !== f.b.value) { $('.bad', f).textContent = 'The two don’t match yet.'; return; } await busy($('.btn', f), 'Saving…', async () => { must(await db.auth.updateUser({ password: f.a.value })); must(await db.from('profiles').update({ must_change: false }).eq('id', S.me.id)); S.me.must_change = false; d.oncancel = null; closeSheet(); toast('Password saved.'); done?.(); }); };
}

/* ---------- drop a file anywhere ---------- */
let depth = 0; const hasFiles = e => S.keeper && [...(e.dataTransfer?.types || [])].includes('Files');
addEventListener('dragenter', e => { if (hasFiles(e)) { e.preventDefault(); depth++; $('#drop').classList.add('on'); } }); addEventListener('dragleave', e => { if (hasFiles(e) && --depth <= 0) { depth = 0; $('#drop').classList.remove('on'); } }); addEventListener('dragover', e => hasFiles(e) && e.preventDefault());
addEventListener('drop', e => { if (!hasFiles(e)) return; e.preventDefault(); depth = 0; $('#drop').classList.remove('on'); life.addSheet([...e.dataTransfer.files]); });

(async () => { document.fonts?.load('700 40px Charm'); if (!live) return door(); try { (await enter()) ? await arrive() : await door(); } catch (e) { console.warn(e); await door(); } })();
