/* commun aux pages de presentation. Rien n'est envoye nulle part ; seule la langue choisie est retenue, dans le navigateur. */
export const calme = matchMedia('(prefers-reduced-motion:reduce)').matches;
const R = document.documentElement;
/* ---------- la langue : l'adresse, puis le dernier choix, puis le navigateur ---------- */
const suivre = [];
export const langue = () => R.dataset.l;
export const quandLangue = f => suivre.push(f);
export function parler(l, garder) {
  R.dataset.l = l; R.lang = l; document.querySelectorAll('[data-langue]').forEach(b => b.setAttribute('aria-pressed', b.dataset.langue === l));
  document.querySelectorAll('[data-fr-label]').forEach(e => { e.dataset.enLabel ??= e.getAttribute('aria-label'); e.setAttribute('aria-label', l === 'fr' ? e.dataset.frLabel : e.dataset.enLabel) });
  if (garder) { try { localStorage.setItem('langue', l) } catch {} const u = new URL(location); u.searchParams.set('lang', l); history.replaceState(null, '', u) }
  suivre.forEach(f => f(l));
}
export function langues() {
  document.querySelectorAll('[data-langue]').forEach(b => b.onclick = () => parler(b.dataset.langue, true));
  parler(R.dataset.l === 'fr' ? 'fr' : 'en');
}
/* ---------- la glace : une vraie photo et sa profondeur, eclairees par la souris. Rien ne se redessine quand rien ne bouge ---------- */
const DESSIN = `precision highp float;uniform vec2 T,D;uniform float O,G,C;uniform sampler2D g0,g1;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec2 p=vec2(gl_FragCoord.x,T.y-gl_FragCoord.y),v=p/T;float a=max(T.x,T.y*1.25);
  vec2 q=(p-T*vec2(.5,.5))/a*.92,o=(D/T-.5)*O+vec2(0.,G*.55);vec2 u=q+vec2(.5,.47);float z=texture2D(g1,u).r;
  for(int i=0;i<3;i++){u=q/(1.+.10*z)+vec2(.5,.47)-o*(.014+(z-.25)*.05);z=mix(z,texture2D(g1,u).r,.75);}
  vec3 c=texture2D(g0,u,-.4).rgb,e=texture2D(g0,q*2.1+o*.06+vec2(.62,.41),.6).rgb;float l=dot(c,vec3(.3,.59,.11));
  c+=(1.-smoothstep(.02,.26,l))*e*e*vec3(.06,.18,.27);
  /* la nuit a gauche et en bas, la ou se lit le texte */
  float n=mix(smoothstep(.16,.92,v.x+.10*(1.-v.y)),smoothstep(.62,.05,v.y),C);n*=(1.-smoothstep(.70,1.,v.y))*mix(.16,1.,smoothstep(.03,.24,v.y));
  vec2 d=D-p;float r=dot(d,d)/(T.y*T.y);float la=O*(1.15*exp(-r*26.)+.30*exp(-r*5.));
  c*=.05+.44*n+la*(.10+.90*n);c=mix(c,1.-exp(-c*1.8),smoothstep(.45,1.1,c));c+=vec3(.004,.017,.028)*la*n;
  c=max(c,vec3(.0078,.0118,.0275));c+=(h(p)-.5)/255.*1.6;gl_FragColor=vec4(c,1.);}`;
export async function glace(scene, photo, profondeur) {
  const c = scene.querySelector('canvas'), g = c.getContext('webgl', { alpha: false, antialias: false }); if (!g) return;
  const images = await Promise.all([photo, profondeur].map(u => fetch(u).then(r => r.blob()).then(b => createImageBitmap(b, { colorSpaceConversion: 'none' }))));
  const pr = g.createProgram();
  for (const [t, s] of [[g.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'], [g.FRAGMENT_SHADER, DESSIN]]) { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); g.attachShader(pr, o) }
  g.linkProgram(pr); if (!g.getProgramParameter(pr, g.LINK_STATUS)) return console.warn(g.getProgramInfoLog(pr)); g.useProgram(pr);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); const a = g.getAttribLocation(pr, 'a'); g.enableVertexAttribArray(a); g.vertexAttribPointer(a, 2, g.FLOAT, false, 0, 0);
  images.forEach((m, i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.uniform1i(g.getUniformLocation(pr, 'g' + i), i); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, m); m.close(); for (const w of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, w, g.MIRRORED_REPEAT); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR) });
  const U = Object.fromEntries([...'TDOGC'].map(k => [k, g.getUniformLocation(pr, k)]));
  let W = 1, H = 1, k = 1, vu = true, actif = false, der = 0, premier = true; const x = { v: .78, c: .78 }, y = { v: .3, c: .3 }, o = { v: calme ? .8 : 0, c: .8 }, s = { v: 0, c: 0 };
  const taille = () => { const b = scene.getBoundingClientRect(); k = Math.min(devicePixelRatio || 1, 1.25); W = c.width = Math.round(b.width * k); H = c.height = Math.round(b.height * k); g.viewport(0, 0, W, H); reveil() };
  function dessine(t) {
    const dt = Math.min(.05, (t - der) / 1000); der = t; let bouge = false;
    for (const [r, w] of [[x, 5], [y, 5], [o, 2.2], [s, 9]]) { const d = r.c - r.v; r.v += d * (calme ? 1 : 1 - Math.exp(-w * dt)); if (Math.abs(d) > .0006) bouge = true }
    g.uniform2f(U.T, W, H); g.uniform2f(U.D, x.v * W, y.v * H); g.uniform1f(U.O, o.v); g.uniform1f(U.G, calme ? 0 : s.v * .12); g.uniform1f(U.C, W < H ? 1 : 0); g.drawArrays(g.TRIANGLES, 0, 3);
    if (premier) { premier = false; scene.classList.add('vive') }
    if (bouge && vu) requestAnimationFrame(dessine); else actif = false;
  }
  function reveil() { if (!actif && vu) { actif = true; der = performance.now(); requestAnimationFrame(dessine) } }
  /* au depart la lumiere traverse la glace une fois, puis attend la souris */
  if (!calme) { x.v = .35; y.v = .75 }
  scene.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; const b = scene.getBoundingClientRect(); x.c = (e.clientX - b.left) / b.width; y.c = (e.clientY - b.top) / b.height; o.c = 1; reveil() }, { passive: true });
  scene.addEventListener('pointerleave', () => { x.c = .78; y.c = .3; o.c = .8; reveil() });
  addEventListener('scroll', () => { s.c = Math.min(1, scrollY / innerHeight); reveil() }, { passive: true });
  c.addEventListener('webglcontextlost', () => scene.classList.remove('vive'));
  new IntersectionObserver(e => { vu = e[0].isIntersecting; reveil() }).observe(scene); new ResizeObserver(taille).observe(scene); taille();
}
/* ---------- des etapes : une seule ouverte, au clic ou au clavier. La premiere fois qu'on arrive dessus, elles defilent une fois ---------- */
export function etapes(boite, montrer, duree = 7000) {
  const B = [...boite.querySelectorAll('[role=tab]')]; let i = 0, h = 0, joue = !calme;
  const aller = n => { i = n; B.forEach((b, k) => { b.setAttribute('aria-selected', k === n); b.tabIndex = k === n ? 0 : -1 }); montrer(n) };
  const suite = () => { clearTimeout(h); if (joue && i < B.length - 1) h = setTimeout(() => { aller(i + 1); suite() }, duree) };
  const arret = () => { joue = false; clearTimeout(h) };
  boite.addEventListener('focusin', arret); boite.addEventListener('pointerenter', arret);      // lire ou naviguer au clavier : plus rien ne bouge tout seul
  B.forEach((b, n) => { b.onclick = () => { arret(); aller(n) }; b.onkeydown = e => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); arret(); aller((n + d + B.length) % B.length); B[i].focus() } } });
  aller(0); const o = new IntersectionObserver(e => { if (e[0].isIntersecting) { o.disconnect(); suite() } }, { threshold: .55 }); o.observe(boite); return aller;
}
