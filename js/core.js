/* Shared plumbing: the private connection, small formatters, files, sheets, voice. */
import { prepare, recorder, kindOf, mb } from './media.js';
const cfg = window.SKETCHBOOK || {};
export const peek = !!cfg.peek, live = !!cfg.url || peek;
export const db = peek ? await (await import('./peek.js')).client() : live ? window.supabase.createClient(cfg.url, cfg.key) : null;

export const S = { me: null, keeper: false, name: 'Christopher', items: [], shelves: [], kids: [], questions: [], people: [], media: new Map(), handover: null };
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const must = ({ data, error }) => { if (error) throw error; return data; };
export const el = h => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; };
export const wait = ms => new Promise(r => setTimeout(r, ms));
export const day = (d, o = { year: 'numeric', month: 'long', day: 'numeric' }) => d ? new Date(d.slice(0, 10) + 'T12:00').toLocaleDateString('en-US', o) : '';
export const span = (a, b) => !a ? '' : !b || a === b ? day(a) : a.slice(0, 7) === b.slice(0, 7) ? `${day(a, { month: 'long', day: 'numeric' })} to ${+b.slice(8)}, ${a.slice(0, 4)}` : `${day(a, { month: 'long', year: 'numeric' })} to ${day(b, { month: 'long', year: 'numeric' })}`;
export const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
export const clock = s => `${Math.floor((s || 0) / 60)}:${String(Math.floor((s || 0) % 60)).padStart(2, '0')}`;
export const count = (n, one, many = one + 's') => `${n.toLocaleString()} ${n === 1 ? one : many}`;
export const when = i => i.happened_on || i.created_at.slice(0, 10);
export const newest = (a, b) => when(b).localeCompare(when(a)) || b.created_at.localeCompare(a.created_at);
export const paras = s => esc(s).split(/\n{2,}/).map(p => `<p>${p.replace(/\n/g, '<br>')}</p>`).join('');
export const plain = e => /fetch|network|load failed/i.test(e?.message || '') ? 'No connection right now. Check your internet and try again.' : (e?.message || 'Something went wrong. Please try again.');

/* A few Lucide icons (ISC license), only where a word alone would be slower to read. */
const I = { plus: 'M5 12h14M12 5v14', mic: 'M12 19v3M19 10v2a7 7 0 0 1-14 0v-2M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z', pen: 'M12 20h9M16.4 3.6a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z', x: 'M18 6 6 18M6 6l12 12', left: 'm15 18-6-6 6-6', right: 'm9 18 6-6-6-6', play: 'M6 3 20 12 6 21Z', pause: 'M7 4v16M17 4v16', file: 'M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7ZM14 2v5h6', heart: 'M19 14c1.5-1.5 3-3.200 3-5.500A5.500 5.500 0 0 0 16.500 3c-1.800 0-3 .5-4.500 2-1.500-1.500-2.700-2-4.500-2A5.500 5.500 0 0 0 2 8.500c0 2.300 1.500 4 3 5.500l7 7Z', image: 'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM9 11a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM21 15l-3.100-3.100a2 2 0 0 0-2.800 0L6 21', menu: 'M4 6h16M4 12h16M4 18h16', lock: 'M5 11h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2ZM7 11V7a5 5 0 0 1 10 0v4', undo: 'M3 7v6h6M21 17a9 9 0 0 0-15-6.700L3 13', search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM21 21l-4.300-4.300' };
export const icon = (n, s = 20) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="${n === 'play' ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${I[n]}"/></svg>`;

let toastT;
export function toast(msg, action, fn) {
  const t = $('#toast'); t.innerHTML = `<span>${esc(msg)}</span>${action ? `<button type="button">${esc(action)}</button>` : ''}`; t.className = 'on';
  if (t.showPopover) { t.popover = 'manual'; try { t.hidePopover(); } catch { } t.showPopover(); }
  if (action) $('button', t).onclick = () => { t.className = ''; fn(); };
  clearTimeout(toastT); toastT = setTimeout(() => { t.className = ''; }, action ? 9000 : 4600);
}

/* ---------- everything he owns, held in memory after sign-in ---------- */
async function all(table, order) {
  const out = []; for (let i = 0; ; i += 1000) { let q = db.from(table).select('*').range(i, i + 999); if (order) q = q.order(order); const r = must(await q); out.push(...r); if (r.length < 1000) return out; }
}
export async function loadAll() {
  const [items, media, shelves, kids, questions, people, handover] = await Promise.all([all('items', 'created_at'), all('media', 'sort'), all('shelves', 'sort'), all('kids', 'sort'), all('questions', 'created_at'), all('profiles'), all('handover')]);
  Object.assign(S, { items: items.filter(i => !i.deleted_at), gone: items.filter(i => i.deleted_at), shelves, kids, questions, people, handover: handover.find(h => !h.cancelled_at) || null }); S.media.clear();
  media.forEach(m => (S.media.get(m.item_id) || S.media.set(m.item_id, []).get(m.item_id)).push(m));
}
export const of = kind => S.items.filter(i => i.kind === kind);
export const item = id => S.items.find(i => i.id === id);
export const mediaOf = i => S.media.get(i.id) || [];
const fix = p => { const o = { ...p }; for (const k of ['happened_on', 'open_on', 'shelf_id', 'kid_id']) if (o[k] === '') o[k] = null; return o; };
export async function saveItem(p, id) {
  const r = must(await (id ? db.from('items').update(fix(p)).eq('id', id) : db.from('items').insert(fix(p))).select().single());
  const k = S.items.findIndex(i => i.id === r.id); r.deleted_at ? (k >= 0 && S.items.splice(k, 1), S.gone.push(r)) : k >= 0 ? Object.assign(S.items[k], r) : S.items.push(r); return item(r.id) || r;
}
export async function removeItem(i, after) {
  await saveItem({ deleted_at: new Date().toISOString() }, i.id); after?.();
  toast('Put away.', 'Bring it back', async () => { await restore(i.id); after?.(); });
}
export async function restore(id) { await saveItem({ deleted_at: null }, id); S.gone = S.gone.filter(g => g.id !== id); }
export async function saveShelf(p, id) {
  for (const k of ['starts_on', 'ends_on']) if (p[k] === '') p[k] = null;
  const r = must(await (id ? db.from('shelves').update(p).eq('id', id) : db.from('shelves').insert(p)).select().single()); const o = S.shelves.find(s => s.id === r.id); o ? Object.assign(o, r) : S.shelves.push(r); return o || r;
}
export const shelf = id => S.shelves.find(s => s.id === id);

/* ---------- files ---------- */
const links = new Map(), token = async () => (await db.auth.getSession()).data.session?.access_token || '';
async function files(path, o) { if (peek) throw new Error('Saving isn’t turned on yet. This is a first look.'); const r = await fetch('/files/' + path, { ...o, headers: { ...o.headers, authorization: 'Bearer ' + await token() } }); if (!r.ok) throw new Error((await r.json().catch(() => ({}))).message || 'That file couldn’t be reached.'); return r; }
/* Uploads report how far along they are, which matters for a long video on home internet. */
export const firstDay = name => files('first/' + name, { headers: {} }).then(r => r.json ? r.json() : r);
const send = async (path, blob, say) => { if (peek) throw new Error('Saving isn’t turned on yet. This is a first look.'); const t = await token(); return new Promise((ok, no) => { const x = new XMLHttpRequest(); x.open('PUT', '/files/' + path); x.setRequestHeader('authorization', 'Bearer ' + t); x.setRequestHeader('content-type', blob.type || 'application/octet-stream'); x.upload.onprogress = e => blob.size > 2e6 && say?.(`Saving… ${Math.round(e.loaded / blob.size * 100)}%`); x.onerror = () => no(new Error('The connection dropped. Please try again.')); x.onload = () => { if (x.status < 300) return ok(); let m; try { m = JSON.parse(x.responseText).message; } catch { } no(new Error(m || 'That file couldn’t be saved.')); }; x.send(blob); }); };
export async function sign(paths) {
  const want = [...new Set(paths.filter(p => p && !(links.get(p)?.until > Date.now())))];
  for (let i = 0; i < want.length; i += 200) (await (await files('open', { method: 'POST', body: JSON.stringify({ paths: want.slice(i, i + 200) }) })).json()).forEach(g => links.set(g.path, { url: g.url, until: Date.now() + 2e7 }));
}
export const url = p => links.get(p)?.url || '';
export const signThumbs = () => sign([...S.media.values()].flat().flatMap(m => [m.thumb || (m.kind === 'photo' ? m.path : null)]));
export const firstPic = i => mediaOf(i).find(m => m.kind === 'photo') || mediaOf(i).find(m => m.thumb);
export const hasPic = i => !!(i.art || firstPic(i));
export function thumb(i) { const m = firstPic(i); return m ? url(m.thumb || m.path) : i.art ? `art/t/${i.art}.webp` : ''; }
export async function full(i) { const m = firstPic(i); if (m) { const p = m.kind === 'photo' ? m.path : m.thumb; await sign([p]); return url(p); } return i.art ? `art/${i.art}.webp` : ''; }
export async function attach(itemId, file, say, max) {
  const p = file.path ? file : await prepare(file, say, max), base = `${S.me.id}/${itemId}/${crypto.randomUUID()}`;
  say?.('Saving…'); const path = `${base}.${p.ext}`; await send(path, p.blob, say); let th = null; if (p.thumb) { th = `${base}-s.jpg`; await send(th, p.thumb); }
  const row = must(await db.from('media').insert({ item_id: itemId, kind: p.kind, path, thumb: th, name: file.name || '', width: p.width || null, height: p.height || null, seconds: p.seconds || null, peaks: p.peaks || null, bytes: p.blob.size + (p.thumb?.size || 0), sort: (S.media.get(itemId) || []).length }).select().single());
  (S.media.get(itemId) || S.media.set(itemId, []).get(itemId)).push(row); await sign([path, th]); return { row, prep: p };
}
/* A small picture for something that arrived without one. */
export async function addThumb(m, p) { let th = m.thumb; if (!th && m.kind === 'photo') { th = m.path.replace(/\.\w+$/, '-s.jpg'); await send(th, p.thumb); } Object.assign(m, must(await db.from('media').update({ thumb: th, width: p.width, height: p.height }).eq('id', m.id).select().single())); await sign([th]); }
/* Asking the worker about his Instagram: status, start, check or stop. */
export async function insta(what) { if (peek) return { ready: false }; const r = await fetch('/instagram/' + what, { method: 'POST', headers: { authorization: 'Bearer ' + await token() } }), j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.message || 'Instagram couldn’t be reached. Try again in a minute.'); return j; }
export async function detach(m) { must(await db.from('media').delete().eq('id', m.id)); for (const p of [m.path, m.thumb].filter(Boolean)) await files(p, { method: 'DELETE' }).catch(e => console.warn(e)); S.media.set(m.item_id, S.media.get(m.item_id).filter(x => x.id !== m.id)); }
export { kindOf, mb };

/* ---------- sheets of paper that slide up ---------- */
export function sheet(html, { wide, onclose } = {}) {
  const d = $('#sheet'); if (d.open) d.close(); d.className = wide ? 'wide' : ''; d.innerHTML = `<button type="button" class="shut" aria-label="Close">${icon('x')}</button><div class="in">${html}</div>`; d.showModal();
  $('.shut', d).onclick = () => d.close(); d.onclick = e => { if (e.target === d) d.close(); }; d.onclose = () => { onclose?.(); }; return d;
}
export function closeSheet() { const d = $('#sheet'); d.onclose = null; if (d.open) d.close(); }
export function sure(title, text, yes) { return new Promise(ok => { const d = sheet(`<h2>${esc(title)}</h2><p>${esc(text)}</p><div class="row"><button type="button" class="btn" data-y>${esc(yes)}</button><button type="button" class="btn quiet" data-n>Keep it</button></div>`, { onclose: () => ok(false) }); $('[data-y]', d).onclick = () => { d.onclose = null; d.close(); ok(true); }; $('[data-n]', d).onclick = () => d.close(); }); }
export async function busy(btn, label, fn) { const was = btn.innerHTML; btn.disabled = true; btn.textContent = label; try { return await fn(t => btn.textContent = t); } catch (e) { console.warn(e); toast(plain(e)); } finally { if (btn.isConnected) { btn.disabled = false; btn.innerHTML = was; } } }

/* Who can see it: three plain choices, used everywhere. */
export const REACH = { me: ['Just me', 'Nobody else ever sees it.'], later: ['Leave it to the family', 'They receive it when the sketchbook is passed on.'], now: ['Share it now', 'Family who sign in can see it today.'] };
export const reachField = (v = 'me') => `<fieldset class="reach"><legend>Who is it for?</legend>${Object.entries(REACH).map(([k, [a, b]]) => `<label><input type="radio" name="reach" value="${k}" ${k === v ? 'checked' : ''}><span><b>${a}</b><small>${b}</small></span></label>`).join('')}</fieldset>`;

/* ---------- voice ---------- */
const drawLine = (c, pk, done, color) => {
  const d = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight; if (!w) return; c.width = w * d; c.height = h * d; const x = c.getContext('2d'); x.scale(d, d); const n = pk.length, mid = h / 2;
  const path = (a, b) => { x.beginPath(); for (let i = a; i <= b; i++) { const y = 1 + (pk[i] || 0) * (mid - 3); x.lineTo(i / (n - 1) * w, mid - y * (.8 + .2 * Math.sin(i * 1.7))); } for (let i = b; i >= a; i--) { const y = 1 + (pk[i] || 0) * (mid - 3); x.lineTo(i / (n - 1) * w, mid + y * (.8 + .2 * Math.cos(i * 2.1))); } x.closePath(); x.fill(); };
  x.fillStyle = 'rgba(30,38,51,.22)'; path(0, n - 1); if (done > 0) { x.save(); x.beginPath(); x.rect(0, 0, w * done, h); x.clip(); x.fillStyle = color; path(0, n - 1); x.restore(); }
};
export function voice(m, src, color = '#a8502d') {
  const pk = m.peaks || Array.from({ length: 96 }, (_, i) => .25 + .2 * Math.sin(i * .9) * Math.cos(i * .23)), n = el(`<div class="voice"><button type="button" class="vplay" aria-label="Play recording">${icon('play')}</button><canvas aria-hidden="true"></canvas><span class="vt">${clock(m.seconds)}</span></div>`), a = new Audio(), c = $('canvas', n), b = $('button', n); let ready = false;
  const load = async () => { if (!ready) { a.src = typeof src === 'function' ? await src() : src; ready = true; } }; const dur = () => isFinite(a.duration) && a.duration ? a.duration : +m.seconds || 1;
  const show = () => { drawLine(c, pk, a.currentTime / dur(), color); $('.vt', n).textContent = clock(a.currentTime || m.seconds); };
  b.onclick = async () => { await load(); if (a.paused) { $$('audio,video').forEach(z => z.pause()); voice.now?.pause(); voice.now = a; a.play().catch(() => toast('This device can’t play that recording.')); } else a.pause(); };
  a.onplay = () => { b.innerHTML = icon('pause'); b.setAttribute('aria-label', 'Pause recording'); const go = () => { show(); if (!a.paused && n.isConnected) requestAnimationFrame(go); else a.pause(); }; go(); }; a.onpause = a.onended = () => { b.innerHTML = icon('play'); b.setAttribute('aria-label', 'Play recording'); show(); };
  c.onclick = async e => { await load(); a.currentTime = e.offsetX / c.clientWidth * dur(); show(); if (a.paused) b.click(); }; new ResizeObserver(show).observe(c); return n;
}
/* A recorder that draws his voice as a wet line while he talks. */
export function voiceBox(onchange, label = 'Record your voice') {
  const n = el(`<div class="recbox"><button type="button" class="rec">${icon('mic', 22)}<span>${esc(label)}</span></button><canvas hidden aria-hidden="true"></canvas><div class="takes"></div></div>`), btn = $('.rec', n), c = $('canvas', n), takes = []; let r = null, coming = null; n.takes = takes;
  const stop = async () => { const f = await r.stop(); r = null; btn.classList.remove('on'); btn.innerHTML = icon('mic', 22) + '<span>Record more</span>'; c.hidden = true; const { peaks } = await import('./media.js'); const p = await peaks(f); f.pk = p.peaks; takes.push(f);
    const row = el('<div class="take"></div>'), v = voice({ peaks: p.peaks, seconds: f.seconds }, URL.createObjectURL(f)), x = el(`<button type="button" class="link">Discard</button>`); x.onclick = () => { takes.splice(takes.indexOf(f), 1); row.remove(); onchange?.(takes); }; row.append(v, x); $('.takes', n).append(row); onchange?.(takes); };
  btn.onclick = async () => {
    if (r) return stop(); if (coming) return; const was = btn.innerHTML; btn.innerHTML = icon('mic', 22) + '<span>Starting…</span>'; try { r = await (coming = recorder()); } catch (e) { btn.innerHTML = was; return toast(plain(e)); } finally { coming = null; }
    btn.classList.add('on'); btn.innerHTML = '<i></i><span>Stop <b>0:00</b></span>'; c.hidden = false; const pts = []; let last = 0;
    const go = t => { if (!r) return; if (!n.isConnected) { r.cancel(); r = null; return; } if (t - last > 45) { pts.push(Math.min(1, r.level() * 2.6)); if (pts.length > 150) pts.shift(); last = t; $('b', btn).textContent = clock(r.seconds()); const pad = Array(Math.max(0, 150 - pts.length)).fill(0); drawLine(c, [...pts, ...pad], pts.length / 150, '#a8502d'); onchange?.(takes, r.seconds()); } requestAnimationFrame(go); }; requestAnimationFrame(go);
  };
  n.finish = async () => { if (coming) { await coming.catch(() => { }); await wait(0); } if (r) await stop(); return takes; }; return n;
}
export const players = (box, i, kinds = ['audio', 'video', 'file', 'photo']) => {
  for (const m of mediaOf(i)) { if (!kinds.includes(m.kind)) continue; const get = async () => { await sign([m.path]); return url(m.path); };
    if (m.kind === 'audio') box.append(voice(m, get)); else if (m.kind === 'photo') { const im = el(`<img class="inpic" loading="lazy" alt="" width="${m.width || ''}" height="${m.height || ''}">`); get().then(u => im.src = u); box.append(im); }
    else if (m.kind === 'video') { const v = el(`<video controls playsinline preload="none" ${m.thumb ? `poster="${esc(url(m.thumb))}"` : ''}></video>`); get().then(u => v.src = u); box.append(v); }
    else { const a = el(`<a class="doc" target="_blank" rel="noopener">${icon('file')}<span>${esc(m.name || 'File')}</span><small>${mb(+m.bytes)}</small></a>`); get().then(u => a.href = u); box.append(a); } } return box;
};
