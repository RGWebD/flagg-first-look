/* Ink first, then water, then color: the way he paints. Everything here is one small WebGL2 toolkit. */
export const still = matchMedia('(prefers-reduced-motion:reduce)');
const VS = `#version 300 es
in vec2 p;out vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
const HEAD = `#version 300 es
precision highp float;in vec2 v;out vec4 o;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*ns(p);p=p*2.03+17.7;a*=.5;}return s;}
float tooth(vec2 p){return ns(p)*.6+ns(p*2.3+9.)*.4;}
`;
export function kit(canvas, opts = {}) {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power', ...opts });
  if (!gl) return null;
  const float = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const prog = (fs, raw) => {
    const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, raw ? fs : HEAD + fs)); gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p);
    const u = {}; const loc = n => n in u ? u[n] : (u[n] = gl.getUniformLocation(p, n));
    return (set, target, w, h) => {
      gl.useProgram(p); let unit = 0;
      for (const [k, x] of Object.entries(set)) {
        if (x && x.tex) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, x.tex); gl.uniform1i(loc(k), unit++); }
        else if (Array.isArray(x)) gl['uniform' + x.length + 'fv'](loc(k), x); else gl.uniform1f(loc(k), x);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.fb : null); gl.viewport(0, 0, w, h);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
  };
  const buffer = (w, h, n = 1) => {
    const texs = [], fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    for (let i = 0; i < n; i++) {
      const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
      float ? gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null) : gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, tex, 0); texs.push({ tex });
    }
    gl.drawBuffers(texs.map((_, i) => gl.COLOR_ATTACHMENT0 + i)); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    return { fb, texs, tex: texs[0].tex, w, h, free() { texs.forEach(t => gl.deleteTexture(t.tex)); gl.deleteFramebuffer(fb); } };
  };
  const image = src => {
    const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return { tex };
  };
  return { gl, prog, buffer, image, float, free() { gl.getExtension('WEBGL_lose_context')?.loseContext(); } };
}
export const loadImage = src => new Promise((ok, no) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.decoding = 'async'; i.onload = () => ok(i); i.onerror = () => no(new Error('picture')); i.src = src; });

/* The white of his actual sheet, so every painting sits on the same paper as the page. */
function sheetWhite(img) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d', { willReadFrequently: true });
  try { x.drawImage(img, 0, 0, 64, 64); const d = x.getImageData(0, 0, 64, 64).data, px = []; for (let i = 0; i < d.length; i += 4) px.push([d[i] + d[i + 1] + d[i + 2], d[i], d[i + 1], d[i + 2]]); px.sort((a, b) => b[0] - a[0]); const k = px.slice(40, 240), av = j => k.reduce((s, q) => s + q[j], 0) / k.length / 255; return [av(1), av(2), av(3)].map(q => Math.max(.62, q)); }
  catch { return [.95, .95, .94]; }
}

const SIM = `uniform sampler2D s;uniform vec2 px;uniform vec4 b;uniform vec3 b2;uniform float asp;
float seg(vec2 p,vec2 a,vec2 c){vec2 d=c-a,q=p-a;float t=clamp(dot(q,d)/max(dot(d,d),1e-6),0.,1.);return length(q-d*t);}
void main(){vec4 c=texture(s,v);vec2 q=v*vec2(asp,1.);float n=fbm(q*26.),n2=ns(q*7.);
float m=c.r;for(int i=0;i<8;i++){float a=float(i)*.7854;m=max(m,texture(s,v+vec2(cos(a),sin(a))*px).r);}
float cost=mix(.006,.075,smoothstep(.25,.72,n))*mix(.6,1.5,n2);float r=max(c.r,m-cost);
if(b2.z>0.){vec2 S=vec2(asp,1.);float d=seg(q,b2.xy*S,b.xy*S)+(n-.5)*b.z*.9;r=max(r,b.w*smoothstep(b.z,b.z*.35,d));}
float on=smoothstep(.0,.06,r);o=vec4(r,c.g+(on-c.g)*.022,max(c.b*.978,step(c.r+.004,r)),1.);}`;
const SHOW = `uniform sampler2D s,img;uniform vec2 res,off,sc;uniform vec3 white,paper;uniform float ink,prog,asp,feather,seed,lod,rough;
float L(vec3 c){return dot(c,vec3(.3,.59,.11));}
void main(){vec2 q=v*vec2(asp,1.);vec4 w=texture(s,v);float t=tooth(gl_FragCoord.xy*rough*.55+seed);float t2=tooth(gl_FragCoord.xy*rough*.55+seed+vec2(.9,-.9));
float n=fbm(q*5.+seed),nf=fbm(q*22.+seed);vec2 iv=(v-off)/sc;
vec3 pap=paper*(1.+(t-t2)*.055);
float c1=length((v-vec2(.42,.55))*vec2(asp,1.)),c2=length((v-vec2(.8,.3))*vec2(asp,1.))+.16,c3=length((v-vec2(.1,.2))*vec2(asp,1.))+.22;
float base=clamp((prog*(asp*.62+1.05)-min(c1,min(c2,c3))-(n-.5)*.9)*2.2,0.,1.);
float r=max(w.r,base);float dry=max(w.g,smoothstep(.12,.9,base));float wet=w.b;
vec2 wob=(vec2(ns(q*30.+seed),ns(q*30.+9.))-.5)*.012*(1.-dry);
vec2 u=iv+wob;float inb=step(0.,iv.x)*step(iv.x,1.)*step(0.,iv.y)*step(iv.y,1.);
vec2 e=min(iv,1.-iv);float ed=min(e.x*sc.x*asp,e.y*sc.y);float fm=smoothstep(0.,feather,ed-(n*.75+nf*.35)*feather*.9)*inb;if(feather<=0.)fm=inb;
vec3 p=min(texture(img,u).rgb/white,1.12);vec3 soft=min(textureLod(img,u,lod+2.6).rgb/white,1.1);vec3 loc=textureLod(img,iv,lod+4.2).rgb/white;
float l=L(texture(img,iv).rgb/white),ll=L(loc);
float line=smoothstep(.09,.34,ll-l)+smoothstep(.34,.16,l)*.75;line=clamp(line,0.,1.)*smoothstep(.2,.55,t+.35);
float id=length((v-vec2(.5,.45))*vec2(asp,1.));float ir=smoothstep(0.,.22,ink*(asp*.55+1.)-id-(n-.5)*.55);
vec3 inked=mix(pap,vec3(.115,.145,.2),line*ir*.88*fm);
float m=smoothstep(.01,.10,r-(nf-.5)*.05);
vec3 wash=mix(mix(vec3(1.),soft,.62),p,smoothstep(.1,.95,dry));wash*=1.+(t-.5)*.07*(1.-L(wash));
float rim=smoothstep(.0,.05,r)*(1.-smoothstep(.05,.24,r))*(1.-smoothstep(.55,1.,dry)*.72);wash*=1.-rim*.34*(1.2-L(wash));
vec3 col=mix(inked,mix(pap,paper*wash*(1.+(t-t2)*.05),fm),m);
col+=wet*m*fm*.045*smoothstep(.45,.75,t2);
o=vec4(col,1.);}`;

/* A painting that starts as his pen line and takes color where the water goes. */
export class InkWash {
  constructor(canvas, { feather = .12, cover = false, paper = [.973, .957, .918], maxDpr = 1.5, focus = [.5, .5], grow = 1, fixed = null } = {}) {
    Object.assign(this, { fixed, canvas, feather, cover, paper, maxDpr, focus, grow, ink: 0, inkTo: 0, prog: 0, progTo: 0, strokes: [], alive: true, seed: Math.random() * 40 });
    this.k = kit(canvas, fixed ? { preserveDrawingBuffer: true, alpha: false } : {}); if (!this.k) { this.dead = true; return; }
    try { this.sim = this.k.prog(SIM); this.show = this.k.prog(SHOW); } catch (e) { console.warn(e); this.dead = true; return; }
    canvas.addEventListener('webglcontextlost', () => { this.alive = false; });
    if (fixed) { this.seen = true; return; }
    this.ro = new ResizeObserver(() => this.size()); this.ro.observe(canvas);
    this.io = new IntersectionObserver(es => { this.seen = es.at(-1).isIntersecting; if (this.seen) this.tick(); }); this.io.observe(canvas); this.seen = true;
  }
  async load(src) { const img = typeof src === 'string' ? await loadImage(src) : src; this.img = img; if (this.dead || !this.alive) return this; this.white = sheetWhite(img); this.tex = this.k.image(img); this.size(); return this; }
  size() {
    if (this.dead || !this.alive || !(this.fixed || this.canvas.clientWidth)) return;
    const d = Math.min(devicePixelRatio || 1, this.maxDpr), [w, h] = this.fixed || [Math.round(this.canvas.clientWidth * d), Math.round(this.canvas.clientHeight * d)];
    if (w === this.canvas.width && h === this.canvas.height && this.a) return;
    this.canvas.width = w; this.canvas.height = h; this.asp = w / h;
    if (!this.a) { const sw = Math.round(Math.min(420, 300 * Math.max(1, this.asp))), sh = Math.round(sw / this.asp); this.a = this.k.buffer(sw, sh); this.b = this.k.buffer(sw, sh); }
    this.dirty = 2; this.tick();
  }
  frame() { const ia = this.img.width / this.img.height, a = this.asp; const s = (ia > a) === !this.cover ? [1, a / ia] : [ia / a, 1]; const g = this.grow; return { sc: [s[0] * g, s[1] * g], off: [(1 - s[0] * g) * this.focus[0], (1 - s[1] * g) * (1 - this.focus[1])] }; }
  drop(x, y, r = .05, power = 1) { this.strokes.push([x, 1 - y, r, power, x, 1 - y]); this.tick(); }
  stroke(x0, y0, x1, y1, r = .05, power = .8) { this.strokes.push([x1, 1 - y1, r, power, x0, 1 - y0]); if (this.strokes.length > 24) this.strokes.shift(); this.tick(); }
  brush(el = this.canvas, r = .055) {
    let last = null; const mv = e => { const b = this.canvas.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height; if (x < -.1 || x > 1.1 || y < -.1 || y > 1.1) { last = null; return; } if (last) this.stroke(last[0], last[1], x, y, r); last = [x, y]; };
    el.addEventListener('pointermove', mv, { passive: true }); el.addEventListener('pointerdown', e => { last = null; mv(e); const b = this.canvas.getBoundingClientRect(); this.drop((e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height, r * 1.8); }, { passive: true });
    return this;
  }
  draw(ink, prog) { this.inkTo = ink; this.progTo = prog; if (still.matches || document.hidden) { this.ink = ink; this.prog = prog; } this.tick(); return this; }
  tick() { if (!this.raf && this.alive && !this.dead) { this.awake = performance.now(); this.raf = requestAnimationFrame(t => this.step(t)); } }
  step(t) {
    this.raf = 0; if (!this.alive || !this.tex || !this.a) return;
    const dt = Math.min(.05, (t - (this.t0 || t - 16)) / 1000); this.t0 = t;
    this.ink += Math.sign(this.inkTo - this.ink) * Math.min(Math.abs(this.inkTo - this.ink), dt * .62); this.prog += (this.progTo - this.prog) * Math.min(1, dt * 1.1);
    if (this.strokes.length) this.busy = t + 5200;
    for (let i = 0; i < 2; i++) {
      const s = this.strokes.shift(); const r = still.matches && s ? 1 : 1;
      if (t < (this.busy || 0) || s) { this.sim({ s: this.a, px: [1 / this.a.w, 1 / this.a.h], b: s ? [s[0], s[1], s[2] * r, s[3]] : [0, 0, 0, 0], b2: s ? [s[4], s[5], 1] : [0, 0, 0], asp: this.asp }, this.b, this.a.w, this.a.h);[this.a, this.b] = [this.b, this.a]; }
    }
    this.paint();
    if (this.seen && (t < (this.busy || 0) || Math.abs(this.inkTo - this.ink) > .002 || Math.abs(this.progTo - this.prog) > .002 || this.dirty-- > 0)) this.tick(); else this.t0 = 0;
  }
  paint() { const f = this.frame(), w = this.canvas.width, h = this.canvas.height; const lod = Math.max(0, Math.log2(this.img.width / (w * f.sc[0]))); this.show({ s: this.a, img: this.tex, res: [w, h], off: f.off, sc: f.sc, white: this.white, paper: this.paper, ink: this.ink, prog: this.prog, asp: this.asp, feather: this.feather, seed: this.seed, lod, rough: 1 / Math.min(devicePixelRatio || 1, this.maxDpr) }, null, w, h); this.fresh = true; }
  free() { this.alive = false; cancelAnimationFrame(this.raf); this.ro?.disconnect(); this.io?.disconnect(); this.k?.free(); }
}

/* One hidden sheet that renders still "how finished is it" pictures into ordinary canvases. */
let press;
export async function printProgress(canvas, src, prog, w = 640) {
  const img = await loadImage(src); const h = Math.round(w * .74);
  if (!press) { const c = document.createElement('canvas'); c.width = w; c.height = h; const k = kit(c, { preserveDrawingBuffer: true }); press = k ? { c, k, show: k.prog(SHOW), blank: k.buffer(4, 4) } : { none: 1 }; }
  canvas.width = w; canvas.height = h; const x = canvas.getContext('2d');
  if (press.none) { x.globalAlpha = .25 + prog * .75; x.drawImage(img, 0, 0, w, h); return; }
  const { c, k, show, blank } = press; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  const tex = k.image(img), asp = w / h, ia = img.width / img.height, s = ia > asp ? [ia / asp, 1] : [1, asp / ia];
  show({ s: blank, img: tex, res: [w, h], off: [(1 - s[0]) / 2, (1 - s[1]) / 2], sc: s, white: sheetWhite(img), paper: [.973, .957, .918], ink: 2, prog: prog >= 1 ? 2.2 : prog * .95, asp, feather: .1, seed: src.length * 1.7, lod: Math.max(0, Math.log2(img.width / (w * s[0]))), rough: 1 }, null, w, h);
  x.drawImage(c, 0, 0); k.gl.deleteTexture(tex.tex);
}

/* Moving between rooms: a loaded brush touches down where you tapped, floods the sheet, then dries away. */
const BLEED = `uniform vec3 col,col2;uniform vec2 at;uniform float a,d,asp,seed;
void main(){vec2 q=v*vec2(asp,1.),c=at*vec2(asp,1.);float n=fbm(q*2.6+seed),f=fbm(q*11.+seed),t=tooth(gl_FragCoord.xy*.7);
float far=length(max(c,vec2(asp,1.)-c))+.55;float e=a*far-distance(q,c)-(n-.5)*.75-(f-.5)*.14;float m=smoothstep(0.,.02,e);
float rim=smoothstep(.0,.02,e)*(1.-smoothstep(.02,.16,e));
vec3 k=mix(col,col2,smoothstep(.3,.75,fbm(q*1.7+seed+4.)));k=mix(k,vec3(1.),.10+.26*smoothstep(.35,.8,f)*n);k*=1.-rim*.3;k*=1.-(t-.5)*.16;
float g=n*.62+f*.28+t*.1;float dry=1.-smoothstep(g-.10,g+.16,d*1.32-.12);float lip=smoothstep(.0,.25,dry)*(1.-smoothstep(.25,.75,dry))*step(.01,d);k*=1.-lip*.22;
float al=m*dry;o=vec4(k*al,al);}`;
let bleed; const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
export function flood(from, color, swap, second) {
  if (still.matches || document.hidden) return swap();
  if (!bleed) { const c = document.createElement('canvas'); c.className = 'flood'; c.setAttribute('aria-hidden', 'true'); document.body.append(c); const k = kit(c); if (!k) { bleed = { none: 1 }; c.remove(); } else { try { bleed = { c, k, p: k.prog(BLEED) }; } catch { bleed = { none: 1 }; c.remove(); } } }
  if (bleed.none || bleed.k.gl.isContextLost()) return swap();
  const { c, p } = bleed; const d = innerWidth > 1400 ? .6 : .75; c.width = innerWidth * d; c.height = innerHeight * d; c.style.display = 'block';
  const run = bleed.run = (bleed.run || 0) + 1, seed = Math.random() * 30, asp = innerWidth / innerHeight, at = from ? [from[0] / innerWidth, 1 - from[1] / innerHeight] : [.5, .5];
  let t0 = 0, swapped = false, done; const IN = 460, HOLD = 60, OUT = 760; const finish = new Promise(r => done = r);
  const go = async t => {
    if (run !== bleed.run) { if (!swapped) { swapped = true; await swap(); } return done(); }
    t0 ||= t; let e = t - t0; const a = Math.min(1, e / IN);
    if (a >= 1 && !swapped) { swapped = true; p({ col: rgb(color), col2: rgb(second || color), at, a: 1, d: 0, asp, seed }, null, c.width, c.height); await swap(); await new Promise(r => requestAnimationFrame(r)); t0 = performance.now() - IN; e = IN; }
    const out = Math.max(0, Math.min(1, (e - IN - HOLD) / OUT));
    p({ col: rgb(color), col2: rgb(second || color), at, a: a * a * (3 - 2 * a), d: out, asp, seed }, null, c.width, c.height);
    if (out < 1) requestAnimationFrame(go); else { c.style.display = 'none'; done(); }
  };
  requestAnimationFrame(go); return finish;
}

/* A real sheet of wet paper to play on. Pigment is stored as density, so layers glaze like transparent watercolor. */
const FLOW = `#version 300 es
precision highp float;in vec2 v;layout(location=0)out vec4 A;layout(location=1)out vec4 B;
uniform sampler2D wa,wb;uniform vec2 px;uniform vec4 b;uniform vec3 b2,pig;uniform float asp,mode,water,seed;
${HEAD.split('out vec4 o;')[1]}
float seg(vec2 p,vec2 a,vec2 c){vec2 d=c-a,q=p-a;float t=clamp(dot(q,d)/max(dot(d,d),1e-7),0.,1.);return length(q-d*t);}
void main(){vec4 a=texture(wa,v),d=texture(wb,v);vec2 q=v*vec2(asp,1.);float g=tooth(v/px*.42),n=fbm(q*24.+seed);
vec4 s=vec4(0);float ws=0.;vec2 gr=vec2(0);for(int i=0;i<8;i++){float t=float(i)*.7854;vec2 k=vec2(cos(t),sin(t));vec4 c=texture(wa,v+k*px*1.35);gr+=k*c.a;float w=min(c.a,a.a+.08)*(.35+n);s+=c*w;ws+=w;}
float mv=clamp(ws*.16,0.,.62)*smoothstep(.015,.2,a.a+s.a*.05);vec4 av=ws>1e-4?s/ws:a;vec3 r=mix(a.rgb,av.rgb,mv);float w=mix(a.a,av.a,clamp(ws*.1,0.,.3)*step(.02,ws));
vec3 up=texture(wa,v+gr*px*2.2).rgb;r=mix(r,up,clamp(length(gr)*.5,0.,.22)*step(.02,a.a));
if(b2.z>0.){vec2 S=vec2(asp,1.);float e=seg(q,b2.xy*S,b.xy*S);
 if(mode<.5){float k=smoothstep(b.z,b.z*.45,e+(n-.5)*b.z*.55);w=min(1.4,w+k*water*.5);r+=pig*k*b.w;}
 else if(mode<1.5){float k=smoothstep(b.z,b.z*.3,e+(n-.5)*b.z*.4);w=min(1.4,w+k*.6);vec3 lift=d.rgb*k*.10;r+=lift*.6;d.rgb-=lift;}
 else{float k=smoothstep(b.z,b.z*.4,e+(g-.5)*b.z*.35);d.rgb=max(d.rgb,vec3(2.3,2.1,1.7)*k);}}
float dep=mix(.075,.0055,smoothstep(.0,.55,w))*(.55+g*.9);vec3 m=r*dep;r-=m;d.rgb+=m;w=max(0.,w*.9965-.0011);
A=vec4(r,w);B=vec4(d.rgb,1.);}`;
const SHEET = `uniform sampler2D wa,wb;uniform vec2 px;uniform vec3 paper;
void main(){vec4 a=texture(wa,v),d=texture(wb,v);vec2 g=gl_FragCoord.xy*.55;float t=tooth(g),t2=tooth(g+vec2(.8,-.8));vec3 den=(a.rgb+d.rgb)*(1.+(.5-t)*.35);
vec3 c=paper*(1.+(t-t2)*.055)*exp(-den);float w=smoothstep(.02,.5,a.a);c*=1.-w*.035;float s=texture(wa,v+px*2.).a-texture(wa,v-px*2.).a;c+=w*clamp(s,0.,1.)*.28+w*.02*smoothstep(.55,.8,t2);o=vec4(c,1.);}`;
export class WetPaper {
  constructor(canvas, onfirst) {
    this.canvas = canvas; this.k = kit(canvas, { preserveDrawingBuffer: true }); if (!this.k || !this.k.float) { this.dead = true; return; }
    this.flow = this.k.prog(FLOW, true); this.sheet = this.k.prog(SHEET); this.q = []; this.size = .028; this.mode = 0; this.water = .8; this.alive = true; this.pig = [0, 0, 0]; this.onfirst = onfirst;
    const b = canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 1.5); let w = Math.round(b.width * d), h = Math.round(b.height * d); const cap = 1500 / Math.max(w, h); if (cap < 1) { w = Math.round(w * cap); h = Math.round(h * cap); }
    canvas.width = w; canvas.height = h; this.asp = w / h; this.a = this.k.buffer(w, h, 2); this.b = this.k.buffer(w, h, 2); this.w = w; this.h = h;
    let last = null; const pos = e => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height, e.pointerType === 'pen' ? .35 + e.pressure * 1.3 : 1]; };
    canvas.addEventListener('pointerdown', e => { e.preventDefault(); canvas.setPointerCapture(e.pointerId); last = pos(e); this.add(last, last); if (this.onfirst) { this.onfirst(); this.onfirst = null; } this.used = true; });
    canvas.addEventListener('pointermove', e => { if (!last) return; for (const x of (e.getCoalescedEvents?.() || [e])) { const p = pos(x); if (Math.hypot(p[0] - last[0], p[1] - last[1]) > .0015) { this.add(last, p); last = p; } } });
    const end = () => last = null; canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
    this.loop = this.loop.bind(this); requestAnimationFrame(this.loop);
  }
  color(hex, strength = 1) { this.mode = 0; this.pig = rgb(hex).map(c => -Math.log(Math.max(.03, c)) * strength); }
  add(a, b) { this.q.push([b[0], b[1], (this.mode === 2 ? .0034 : this.size) * b[2], .075, a[0], a[1], this.mode, this.pig, this.water]); this.busy = performance.now() + 16000; }
  splash() { for (let i = 0; i < 16; i++) { const x = .15 + Math.random() * .7, y = .15 + Math.random() * .7, s = this.size; this.size = .002 + Math.random() ** 3 * .02; this.add([x, y, 1], [x, y, 1]); this.size = s; } this.used = true; }
  loop() {
    if (!this.alive) return; const n = Math.max(2, Math.min(14, this.q.length));
    if (this.q.length || performance.now() < (this.busy || 1e3)) for (let i = 0; i < n; i++) { const s = this.q.shift(); this.flow({ wa: this.a.texs[0], wb: this.a.texs[1], px: [1 / this.w, 1 / this.h], b: s ? s.slice(0, 4) : [0, 0, 0, 0], b2: s ? [s[4], s[5], 1] : [0, 0, 0], pig: s ? s[7] : this.pig, asp: this.asp, mode: s ? s[6] : 0, water: s ? s[8] : 0, seed: 3 }, this.b, this.w, this.h);[this.a, this.b] = [this.b, this.a]; }
    this.sheet({ wa: this.a.texs[0], wb: this.a.texs[1], px: [1 / this.w, 1 / this.h], paper: [.973, .957, .918] }, null, this.w, this.h); requestAnimationFrame(this.loop);
  }
  clear() { [this.a, this.b].forEach(b => b.free()); this.a = this.k.buffer(this.w, this.h, 2); this.b = this.k.buffer(this.w, this.h, 2); this.used = false; }
  blob() { return new Promise(r => this.canvas.toBlob(r, 'image/jpeg', .93)); }
  free() { this.alive = false; this.k?.free(); }
}
