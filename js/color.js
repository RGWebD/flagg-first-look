/* Which pigments a painting is made of. Shared by the site and the cataloging script. */
export const PIGMENTS = [
  { id: 'ultramarine', name: 'Ultramarine', hex: '#3d5a9c', h: [212, 252], c: .13 }, { id: 'cerulean', name: 'Cerulean', hex: '#3b8fa8', h: [172, 212], c: .12 },
  { id: 'sap', name: 'Sap green', hex: '#647a35', h: [66, 172], c: .13 }, { id: 'ochre', name: 'Yellow ochre', hex: '#d09a34', h: [36, 66], c: .3 },
  { id: 'sienna', name: 'Burnt sienna', hex: '#a9522b', h: [12, 36], c: .34 }, { id: 'alizarin', name: 'Alizarin', hex: '#a52f4a', h: [330, 372], c: .3 },
  { id: 'violet', name: 'Dioxazine violet', hex: '#6c5a94', h: [252, 330], c: .1 }, { id: 'paynes', name: "Payne's grey", hex: '#38485a', dark: true }];
const hsv = (r, g, b) => { const M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m; let h = 0; if (d) h = M === r ? ((g - b) / d) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; return [(h * 60 + 360) % 360, M ? d / M : 0, M / 255]; };
/* px: RGBA or RGB bytes. Returns [{p: pigment id, w: share, hex}] strongest first. */
export function pigments(px, step = 4) {
  const n = px.length / step, white = [0, 0, 0]; const lum = []; for (let i = 0; i < px.length; i += step) lum.push([px[i] + px[i + 1] + px[i + 2], i]); lum.sort((a, b) => b[0] - a[0]);
  const k = lum.slice(Math.floor(n * .02), Math.floor(n * .1)); k.forEach(([, i]) => { for (let j = 0; j < 3; j++) white[j] += px[i + j] / k.length; });
  const acc = {}; for (let i = 0; i < px.length; i += step) {
    const c = [0, 1, 2].map(j => Math.min(255, px[i + j] / Math.max(150, white[j]) * 250)); let [h, s, v] = hsv(...c); if (h < 12) h += 360;
    let p = null; if (v < .42 && s < .42) p = PIGMENTS[7]; else for (const q of PIGMENTS) if (q.h && h >= q.h[0] && h < q.h[1] && s > q.c) { p = q; break; }
    if (!p) continue; const w = p.dark ? .5 : s * (.4 + v * .6); const a = acc[p.id] ||= { w: 0, r: 0, g: 0, b: 0 }; a.w += w; a.r += c[0] * w; a.g += c[1] * w; a.b += c[2] * w; }
  const T = Object.values(acc).reduce((s, a) => s + a.w, 0) || 1;
  return Object.entries(acc).map(([p, a]) => ({ p, w: +(a.w / T).toFixed(3), hex: '#' + [a.r, a.g, a.b].map(x => Math.round(x / a.w).toString(16).padStart(2, '0')).join('') })).filter(x => x.w > .04).sort((a, b) => b.w - a.w);
}
export function pigmentsOf(img) { try { const c = document.createElement('canvas'); c.width = c.height = 80; const x = c.getContext('2d'); x.drawImage(img, 0, 0, 80, 80); return pigments(x.getImageData(0, 0, 80, 80).data); } catch { return []; } }
