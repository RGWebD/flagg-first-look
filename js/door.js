/* The way in: his own title page, "Journal & Sketchbook for ...", in his handwriting, with real form fields lying on the paper. */
import { $, $$, el, esc, icon, wait } from './core.js';
import { InkWash, still, flood } from './water.js';
const INK = '#2d3088', LIVE = ['DhQYExWudce', 'DY-s3C0v52w', 'CmUnzjOPMIx', 'DWeBIrLFdfX'];
const SPREADS = ['DhMAW9Mh5I5', 'DV9t_xojxlr', 'C7sS3deP_hd', 'DHROq42vwQx', 'DI6RNSixHak', 'C9aNAZaRHSn', 'DYnu5NzxQgG'], LOOSE = ['Da8FawKvrMm', 'CqJvp9_L1Az', 'DMrBh2Gv6nr', 'CQ52rY5Lqbq', 'CK9bR45ni9A', 'BctOpfplSiV'];
const pic = a => `art/${a}.webp`, get = s => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = s; });
const dye = (i, c) => { const k = document.createElement('canvas'); k.width = i.width; k.height = i.height; const x = k.getContext('2d'); x.drawImage(i, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = c; x.fillRect(0, 0, k.width, k.height); return k; };
/* Where things sit on the title page, as parts of the page. The painted page and the live form share these. */
const LAY = { wide: { title: [.135, .085, .79], for: [.43, .205, .165], name: [.15, .345, .74, .085], pw: [.15, .515, .74, .085], go: .70 }, tall: { title: [.09, .075, .82], for: [.435, .222, .115], name: [.1, .335, .8, .125], pw: [.1, .54, .8, .125], go: .76 } };

/* The flat-to-perspective transform that lays a w by h box onto four points on screen. */
function laid(w, h, [[x0, y0], [x1, y1], [x2, y2], [x3, y3]]) {
  const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, d = dx1 * dy2 - dx2 * dy1, g = (sx * dy2 - dx2 * sy) / d, k = (dx1 * sy - sx * dy1) / d;
  return `matrix3d(${[(x1 - x0 + g * x1) / w, (y1 - y0 + g * y1) / w, 0, g / w, (x3 - x0 + k * x3) / h, (y3 - y0 + k * y3) / h, 0, k / h, 0, 0, 1, 0, x0, y0, 0, 1].map(n => +n.toFixed(9)).join()})`;
}

export async function desk(main, { form = true, hello = '', leave }) {
  const tall = innerWidth / innerHeight < .92, calm = still.matches, P = tall ? LAY.tall : LAY.wide, n = +(localStorage.doorN || 0); localStorage.doorN = n + 1;
  const pct = ([x, y, w, h]) => tall ? `left:${x * 100}%;top:${(y - .05) / .95 * 100}%;width:${w * 100}%;height:${h / .95 * 100}%` : `left:${(x - .05) / .95 * 100}%;top:${y * 100}%;width:${w / .95 * 100}%;height:${h * 100}%`, topOf = y => (tall ? (y - .05) / .95 : y) * 100;
  main.innerHTML = `<section class="desk3 ${tall ? 'tall' : ''}"><canvas class="gl" aria-hidden="true"></canvas><h1 class="sr">The Flagg Sketchbook</h1><div class="ov L" hidden></div><div class="ov R">${form ? `<form method="post" autocomplete="on"><label class="line" style="${pct(P.name)}"><input name="who" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" required><i aria-hidden="true"></i><span>Your name</span></label>
    <label class="line pw" style="${pct(P.pw)}"><input name="pw" type="password" autocomplete="current-password" required><b class="daubs" aria-hidden="true"></b><i aria-hidden="true"></i><span>Password</span></label><button type="button" class="eye" style="top:${topOf(P.pw[1] + P.pw[3])}%" data-show aria-pressed="false">Show it</button><div class="go" style="top:${topOf(P.go)}%"><button class="stroke"><span>Open the sketchbook</span></button><p class="bad" role="alert"></p></div></form>` : ''}</div>${hello ? '<button type="button" class="goin">Skip</button>' : ''}<p class="saying" role="status"></p></section>`;
  const root = $('.desk3', main), R = $('.ov.R', root), L = $('.ov.L', root), f = $('form', root), lc = document.createElement('canvas'), W = tall ? 1000 : 820, H = tall ? 990 : 1025;
  /* An Enter pressed before the book has finished opening is held, and never goes through the address bar. */
  let early = false; if (f) f.onsubmit = e => { e.preventDefault(); early = true; };
  const wash = new InkWash(lc, { fixed: [W, H], feather: .10, paper: [.965, .949, .910], grow: tall ? .98 : 1.06, focus: [.5, .42] }); if (wash.dead) { main.replaceChildren(); throw new Error('no webgl'); }
  const [{ sketchbook }, jt, jf] = await Promise.all([import('./sketchbook.js'), get('art/hand/title.webp'), get('art/hand/for.webp'), wash.load(pic(LIVE[n % LIVE.length]))]);
  if (!root.isConnected) { wash.free(); return null; }
  let shown = false, flat = '', written = null;
  const lay = () => { for (const [o, s] of [[R, 1], [L, -1]]) { if (o.hidden) continue; const q = b.quad(s), w = Math.round(Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1])), h = Math.round(Math.hypot(q[3][0] - q[0][0], q[3][1] - q[0][1])); if (!o.w || Math.abs(o.w - w) > 3 || Math.abs(o.h - h) > 3) { o.w = w; o.h = h; o.style.width = w + 'px'; o.style.height = h + 'px'; } o.style.transform = laid(o.w, o.h, q); } };
  let cue = null;
  const b = await sketchbook(root, { phone: tall, calm, living: wash, loose: LOOSE.map(pic), onframe: () => { if (cue) cue(); if (shown) lay(); } });
  const free = () => { b.stop(); wash.free(); }; if (!root.isConnected) { free(); return null; } leave(free);

  /* his handwriting, written on as the page is uncovered */
  const T = dye(jt, INK), F = dye(jf, INK); let wrote = 0, extra = null; const steady = (x, X, Y, w) => { x.strokeStyle = INK; x.globalAlpha = .75; x.lineWidth = b.PW / 420; x.beginPath(); for (let i = 0; i <= 40; i++) { const q = i / 40; x[i ? 'lineTo' : 'moveTo'](X + w * q, Y + Math.sin(q * 5 + Y) * b.PH / 620 + Math.sin(q * 17) * b.PH / 1500); } x.stroke(); x.globalAlpha = 1; };
  const base = document.createElement('canvas'); base.width = b.PW; base.height = b.PH; b.title((x, w, h) => base.getContext('2d').drawImage(x.canvas, 0, 0));
  const write = k => { if (!form && !hello) return; wrote = k; b.title((x, w, h) => { x.drawImage(base, 0, 0); const put = (i, [X, Y, S], q) => { q = Math.max(0, Math.min(1, q)); if (!q) return; const iw = i.width * q; x.drawImage(i, 0, 0, iw, i.height, X * w, Y * h, S * w * q, S * w * i.height / i.width); }; put(T, P.title, k * 1.7); put(F, P.for, (k - .58) * 5); if (k > .7) for (const l of hello ? [P.name] : [P.name, P.pw]) steady(x, l[0] * w, (l[1] + l[3]) * h, l[2] * w * Math.min(1, (k - .7) * 3.4)); extra?.(x, w, h); }); };
  /* Already signed in: the book writes his name for him. */
  if (hello) { await document.fonts.load('700 40px Charm').catch(() => { }); extra = (x, w, h) => { const q = Math.min(1, (wrote - .74) * 3.9); if (q <= 0) return; x.save(); x.font = `700 ${P.name[3] * h * .62}px Charm`; const m = x.measureText(hello).width + 40; x.beginPath(); x.rect(w / 2 - m / 2, P.name[1] * h - 40, m * q, P.name[3] * h * 1.3 + 40); x.clip(); x.fillStyle = INK; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillText(hello, w / 2, (P.name[1] + P.name[3] * .74) * h); x.restore(); }; }
  write(calm ? 1 : 0); root.classList.add('lit');
  const ink = () => new Promise(ok => { if (calm || !(form || hello)) { write(1); return ok(); } let t0; const go = t => { t0 ??= t; const k = Math.min(1, (t - t0) / (hello ? 1900 : 1500)); write(k); k < 1 && root.isConnected ? requestAnimationFrame(go) : ok(); }; requestAnimationFrame(go); });
  const show = () => { shown = true; lay(); root.classList.add('ready'); };
  const color = async () => { wash.draw(1.7, 0); if (calm) return wash.draw(2, 1.2); await wait(1500); for (const [x, y, r] of [[.5, .3, .12], [.62, .55, .13], [.36, .62, .12], [.52, .78, .10]]) { if (!root.isConnected) return; wash.drop(x, y, r); await wait(520); } };
  const opened = (async () => { if (!calm) await wait(form || hello ? 550 : 200); /* the writing waits for the page itself, however slow the computer */ let inked = false; const start = () => { if (!inked) { inked = true; written = ink(); color(); } }; cue = () => { const e = b.pages[0].e; if (e > .1) start(); if (e > .66) { cue = null; if (form) show(); } }; const o = b.open(); await o; cue = null; start(); if (form) show(); b.dress(SPREADS.map((s, i) => [i + 1, pic(s)]).slice(form || hello ? 0 : 1)); })();

  /* ---------- the form ---------- */
  const S3 = { root, book: b, opened, async refuse() { }, async through() { }, async letter() { } };
  const saying = t => { $('.saying', root).textContent = t || ''; };
  if (f) {
    const box = $('.daubs', f), dabs = []; let hue = 0;
    const paintPw = () => { const n = f.pw.value.length, max = 22; while (dabs.length > Math.min(n, max)) { const d = dabs.pop(); d.classList.add('off'); setTimeout(() => d.remove(), 260); } while (dabs.length < Math.min(n, max)) { const c = b.HUES[(hue += 3) % b.HUES.length]; b.pick(c); const d = el(`<u class="m${1 + dabs.length % 4}" style="--c:${c};--t:${Math.round(Math.random() * 360)}deg;--s:${(.86 + Math.random() * .34).toFixed(2)}"></u>`); d.c = c; dabs.push(d); box.append(d); } box.style.setProperty('--n', Math.max(9, dabs.length)); };
    f.pw.addEventListener('input', paintPw); f.pw.addEventListener('change', paintPw); f.addEventListener('focusin', () => { b.hurry(); b.still(true); }); f.addEventListener('focusout', () => b.still(false)); setTimeout(paintPw, 600);
    $('[data-show]', f).onclick = e => { const on = f.pw.type === 'password'; f.pw.type = on ? 'text' : 'password'; f.classList.toggle('plain', on); e.target.textContent = on ? 'Hide it' : 'Show it'; e.target.setAttribute('aria-pressed', on); f.pw.focus(); };
    const btn = $('.stroke', f), bad = $('.bad', f), word = t => $('span', btn).textContent = t;
    S3.onsubmit = fn => { f.onsubmit = async e => { e.preventDefault(); if (btn.disabled) return; bad.textContent = ''; btn.disabled = true; btn.classList.add('wet'); word('Opening…'); let msg; try { msg = await Promise.race([fn(f.who.value, f.pw.value), wait(25000).then(() => 'This is taking too long. Check the internet and try again.')]); } catch (err) { msg = 'That didn’t go through. Try again in a minute.'; console.warn(err); } if (!msg) return; bad.textContent = msg; btn.disabled = false; btn.classList.remove('wet'); word('Open the sketchbook'); box.classList.add('run'); await wait(calm ? 0 : 900); box.classList.remove('run'); f.pw.value = ''; paintPw(); if (!tall) f.pw.focus(); }; if (early) f.requestSubmit(); };
    /* What he typed becomes part of the paper, so it turns with the page. */
    S3.keep = () => { const who = f.who.value, cs = dabs.map(d => d.c), masks = [1, 2, 3, 4].map(i => get(`art/tex/dab${i}.webp`)); return Promise.all(masks).then(m => { extra = (x, w, h) => { x.fillStyle = INK; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.font = `700 ${P.name[3] * h * .62}px Charm`; x.fillText(who, w / 2, (P.name[1] + P.name[3] * .74) * h); const n = Math.max(9, cs.length), pw = P.pw[2] * w, st = Math.min(pw / n, pw / 9), s = Math.min(st * 1.15, P.pw[3] * h * .8), x0 = w / 2 - st * cs.length / 2; cs.forEach((c, i) => x.drawImage(dye(m[i % 4], c), x0 + i * st + (st - s) / 2, (P.pw[1] + P.pw[3] * .5) * h - s / 2, s, s)); }; write(1); }).catch(() => { }); };
  }
  /* The whole intro by itself: the book opens, his name is written, the painting blooms, and in he goes. A tap or a key goes straight in. */
  S3.play = async (swap, skip) => { const done = await Promise.race([skip.then(() => false), opened.then(() => written).then(() => wait(1100)).then(() => true)]); $('.goin', root)?.remove(); if (done && root.isConnected) { await S3.through(1, swap); return true; } hide(); return false; };
  const hide = () => { cue = null; root.classList.remove('ready'); shown = false; L.hidden = true; };
  /* The pages run, and he falls into the last painting. */
  S3.through = async (from = 1, swap) => { await opened; if (f) { await S3.keep(); hide(); } else hide(); if (calm) return swap(); const n = b.pages.findIndex(p => p.e < .5); from = Math.max(from, n); const run = b.riffle(from, 7, 135, 780); await wait((7 - from) * 135 + 520); const d = b.dive(); await wait(560); await flood([innerWidth / 2, innerHeight / 2], '#38485a', swap, '#7f97c9'); await Promise.allSettled([run, d]); };
  /* The opening letter, on the next page of the same book. */
  S3.letter = async (g, hang) => {
    await opened; if (f) await S3.keep(); hide(); b.pages[2].f.userData.x = 1; b.plainPage(2); if (tall) b.pages[1].b.material.map = b.pages[2].f.material.map; else await b.single(1, 'b', pic('Da8FawKvrMm')).catch(() => { }); b.still(true); b.away = true;
    const lines = g.lines || ['This is yours.'], cut = tall ? Math.ceil(lines.length / 2) : 0, para = a => a.map(t => `<p>${esc(t)}</p>`).join(''), sig = `<p class="sig">${esc(g.from || '')}</p><button type="button" class="stroke" data-go><span>Hang my paintings</span></button>`;
    R.innerHTML = `<article class="letter">${tall ? '' : `<h2>${esc(g.to || '')}</h2>`}${para(lines.slice(cut))}${sig}</article>`; if (tall) { L.innerHTML = `<article class="letter"><h2>${esc(g.to || '')}</h2>${para(lines.slice(0, cut))}</article>`; L.hidden = false; }
    const all = [...$$('.letter > *', L), ...$$('.letter > *', R)]; all.forEach(p => p.classList.add('unwrit')); await b.turn(b.pages[1].e > .5 ? 2 : 1); R.w = L.w = 0; show(); if (tall) L.hidden = false; lay(); for (const p of all) { p.classList.add('writ'); if (!calm) await wait(p.tagName === 'P' ? 320 + p.textContent.length * 9 : 500); }
    const go = $('[data-go]', R); await new Promise(done => go.onclick = async () => { go.disabled = true; go.classList.add('wet'); const word = $('span', go); try { let n = 2, busy = Promise.resolve(); await hang(t => { word.textContent = t; }); await busy; done(); } catch (e) { go.disabled = false; go.classList.remove('wet'); word.textContent = 'Try again'; saying('That didn’t finish. Nothing is lost, press it again.'); console.warn(e); } });
  };
  return S3;
}
