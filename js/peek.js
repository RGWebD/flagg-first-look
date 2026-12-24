/* The look-around version: his real paintings with no backend. Everything opens, nothing is saved.
   The name and password are a front door only. The files behind it are public. */
export const NOTE = 'Saving isn’t turned on yet. This is a first look.';
export async function client() {
  const d = await (await fetch('data/look.json')).json(), at = i => `${i.happened_on || '2017-01-01'}T12:00:00Z`, ids = Object.fromEntries(d.shelves.map(s => [s.key, 'shelf-' + s.key]));
  const T = {
    shelves: d.shelves.map(({ key, ...s }) => ({ ...s, id: ids[key], reach: 'now', created_at: '2026-12-24T12:00:00Z' })),
    items: [...d.items, ...d.honors].map(({ shelf, ...i }, n) => ({ question: null, kid_id: null, everyone: false, open_when: '', open_on: null, given_at: null, deleted_at: null, favorite: false, ...i, id: i.art || 'honor-' + n, shelf_id: ids[shelf] || null, reach: 'now', created_at: at(i) })),
    profiles: [{ id: 'chris', name: 'Chris', login: 'chris', role: 'keeper', kid_id: null, successor: false, must_change: false, prefs: { welcomed: '2026-12-24' }, created_at: '2026-12-24T12:00:00Z' }], media: [], kids: [], questions: [], handover: [],
  };
  const no = { data: null, error: { message: NOTE } };
  const from = t => { let a = 0, z = 1e9, write = false; const q = { then: (ok, bad) => Promise.resolve(write ? no : { data: (T[t] || []).slice(a, z + 1), error: null }).then(ok, bad) }; for (const k of ['select', 'order', 'eq', 'in', 'is', 'not', 'limit', 'single', 'maybeSingle']) q[k] = () => q; q.range = (x, y) => { a = x; z = y; return q; }; for (const k of ['insert', 'update', 'upsert', 'delete']) q[k] = () => { write = true; return q; }; return q; };
  const KEY = 'flagg-first-look', HIS = '5791710236ee0f6ff2eba34a4aa469ae52146aea4cf2dca3ef50a2c4530ddfc5'; let on = localStorage[KEY] === '1'; const session = () => ({ data: { session: on ? { access_token: '', user: { id: 'chris' } } : null } });
  return { from, rpc: async () => no, auth: { getSession: async () => session(), signInWithPassword: async ({ email, password }) => { const d = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(email + '\n' + password))); if ([...d].map(x => x.toString(16).padStart(2, '0')).join('') !== HIS) return { data: { session: null }, error: { message: 'Invalid login credentials' } }; on = true; localStorage[KEY] = '1'; return { ...session(), error: null }; }, signOut: async () => { on = false; delete localStorage[KEY]; return { error: null }; }, updateUser: async () => no } };
}
