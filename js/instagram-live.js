/* Settings and the studio talk to the worker about his Instagram here. The key itself never reaches the browser. */
import { $, S, db, wait, toast, busy, sure, day, count, firstPic, full, insta, saveItem, loadAll, signThumbs, addThumb, esc } from './core.js';
import { openEasel } from './views-art.js';
const BACK = { yes: 'Instagram is connected.', no: 'Nothing was connected.', late: 'That took a little too long. Please try again.', fail: 'Instagram didn’t finish the sign-in. Please try again.', other: 'That was a different Instagram account. Sign in as @flagggallery and try again.' };
const reload = async () => { await loadAll(); S.me = S.people.find(p => p.id === S.me.id); await signThumbs(); };

export async function panel(box) {
  const q = new URLSearchParams(location.search).get('ig'); if (q) { history.replaceState(null, '', location.pathname + location.hash); if (BACK[q]) toast(BACK[q]); box.closest('section').scrollIntoView({ block: 'center' }); }
  const paint = s => {
    const t = s.at && new Date(s.at), when_ = t && `${day(t.toLocaleDateString('en-CA'))}, ${t.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`;
    box.innerHTML = !s.ready ? '<p><b>Your new posts will come here by themselves.</b> Once this is switched on, you’ll sign in to Instagram one time, and that’s it. There’s nothing to download. It isn’t switched on yet.</p>'
      : !s.on ? '<p>Connect once, and after that whatever you post on Instagram comes here by itself, with its words and its date. New ones are private until you share them. This only reads your posts. It can’t post, change or delete anything there.</p><div class="row"><button class="btn" data-go>Connect Instagram</button></div>'
      : `<p><b>Connected to @${esc(s.user)}.</b> New posts arrive within about an hour, and only you can see them until you share them. Deleting something on Instagram won’t delete it here.</p>${s.error === 'again' ? '<p class="bad">Instagram wants you to sign in again before more can come in.</p>' : s.error === 'hang' ? '<p class="bad">Hang the opening collection first, with the button below. Then your posts won’t come in twice.</p>' : s.error ? '<p class="bad">Instagram didn’t answer last time. It will try again within the hour.</p>' : ''}<p data-say role="status">${when_ ? `Last checked ${when_}. ` : ''}${s.added ? `${count(s.added, 'post')} brought in so far.` : ''}${s.stills ? ` ${s.stills === 1 ? 'One clip came' : s.stills + ' clips came'} as a still picture, because Instagram keeps back videos that use its music.` : ''}</p><div class="row">${s.error === 'again' ? '<button class="btn" data-go>Sign in to Instagram again</button>' : '<button class="btn" data-check>Check for new posts now</button>'}<button class="link" data-stop>Disconnect</button></div>`;
    const b = $('[data-go]', box), c = $('[data-check]', box), x = $('[data-stop]', box);
    if (b) b.onclick = () => busy(b, 'Opening Instagram…', async () => { location.href = (await insta('start')).url; await wait(8000); });
    if (c) c.onclick = () => busy(c, 'Checking…', async () => { let r, n = 0, quiet = 0; do { r = await insta('check'); n += r.now || 0; quiet = r.now ? 0 : quiet + 1; const p = $('[data-say]', box); if (p) p.textContent = r.more ? `Going back through your older posts. ${count(n, 'post')} brought in…` : ''; } while (r.more && box.isConnected && quiet < 4); if (n) await reload(); if (!box.isConnected) return; paint(r); toast(r.error ? 'Instagram couldn’t finish that check.' : n ? `${count(n, 'post')} brought in.` : 'Nothing new right now.'); });
    if (x) x.onclick = async () => { if (await sure('Disconnect Instagram?', 'New posts will stop coming in. Everything that’s already here stays.', 'Disconnect')) try { paint(await insta('stop')); toast('Disconnected.'); } catch (e) { toast(e.message); } };
  };
  try { const s = await insta('status'); if (box.isConnected) paint(s); } catch (e) { box.innerHTML = `<p>${esc(e.message)}</p>`; }
}

/* On the studio page: what came in since he last looked. */
export const arrivals = () => S.items.filter(i => i.ig && i.reach === 'me' && i.created_at > (S.me.prefs.igseen || '')).sort((a, b) => b.happened_on.localeCompare(a.happened_on));
export function bindArrivals(btn, list) { btn.onclick = () => { openEasel(list, 0); const prefs = { ...S.me.prefs, igseen: new Date().toISOString() }; S.me.prefs = prefs; db.from('profiles').update({ prefs }).eq('id', S.me.id).then(() => { }); btn.closest('.igin')?.remove(); }; }

/* New arrivals come straight from Instagram's computers, so his browser quietly makes their small pictures and finds their colors. */
let tidying = false;
export async function tidy(max = 8) {
  if (tidying || !S.keeper) return; tidying = true;
  try { const { prepare } = await import('./media.js'); for (const i of S.items.filter(i => i.ig && !i.palette?.length && firstPic(i)).slice(0, max)) { const m = firstPic(i), b = await (await fetch(await full(i))).blob(), p = await prepare(new File([b], 'post.jpg', { type: b.type })); if (S.as) return; await addThumb(m, p); await saveItem({ palette: p.palette, w: p.width, h: p.height }, i.id); } } catch (e) { console.warn('Tidying:', e); } finally { tidying = false; }
}
