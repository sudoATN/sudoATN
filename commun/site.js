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
const DESSIN = `precision highp float;uniform vec2 T,D;uniform float O,G,C,N,B;uniform sampler2D g0,g1,g2;
/* g0 : la photo legere ; g2 : la meme en 4K, fondue par-dessus quand elle est prete (N de 0 a 1) */
vec3 ph(vec2 u,float b){vec3 c=texture2D(g0,u,b).rgb;return N>0.?mix(c,texture2D(g2,u,b).rgb,N):c;}
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec2 p=vec2(gl_FragCoord.x,T.y-gl_FragCoord.y),v=p/T;float a=max(T.x,T.y*1.25);
  vec2 q=(p-T*vec2(.5,.5))/a*.92,o=(D/T-.5)*O+vec2(0.,G*.55);vec2 u=q+vec2(.5,.47);float z=texture2D(g1,u).r;
  for(int i=0;i<3;i++){u=q/(1.+.10*z)+vec2(.5,.47)-o*(.014+(z-.25)*.05);z=mix(z,texture2D(g1,u).r,.75);}
  vec3 c=ph(u,-.4),e=ph(q*2.1+o*.06+vec2(.62,.41),B);float l=dot(c,vec3(.3,.59,.11));
  c+=(1.-smoothstep(.02,.26,l))*e*e*vec3(.06,.18,.27);
  /* la nuit a gauche et en bas, la ou se lit le texte */
  float n=mix(smoothstep(.16,.92,v.x+.10*(1.-v.y)),smoothstep(.62,.05,v.y),C);n*=(1.-smoothstep(.70,1.,v.y))*mix(.16,1.,smoothstep(.03,.24,v.y));
  vec2 d=D-p;float r=dot(d,d)/(T.y*T.y);float la=O*(1.15*exp(-r*26.)+.30*exp(-r*5.));
  c*=.05+.44*n+la*(.10+.90*n);c=mix(c,1.-exp(-c*1.8),smoothstep(.45,1.1,c));c+=vec3(.004,.017,.028)*la*n;
  c=max(c,vec3(.0078,.0118,.0275));c+=(h(p)-.5)/255.*1.6;gl_FragColor=vec4(c,1.);}`;
const FIN = 3840 * 2160;      // jamais plus de points que cela
export async function glace(scene, photo, profondeur, fine) {
  /* la vraie finesse de l'ecran ; sur un petit ecran, 2 suffit a l'oeil. La photo de 2048 suffit jusqu'a 2200 points : au-dela, la 4K */
  const finesse = b => Math.min(devicePixelRatio || 1, b.width < 700 ? 2 : 4, Math.sqrt(FIN / (b.width * b.height)));
  const grand = () => { const b = scene.getBoundingClientRect(); return fine && !navigator.connection?.saveData && Math.max(b.width, b.height * 1.25) * finesse(b) > 2200 };
  const nette = () => R.classList.add('nette');      // les photos posees par la feuille de style passent aussi en 4K
  const c = scene.querySelector('canvas'), g = c.getContext('webgl', { alpha: false, antialias: false }); if (!g) { if (grand()) nette(); return }
  const images = await Promise.all([photo, profondeur].map(u => fetch(u).then(r => r.blob()).then(b => createImageBitmap(b, { colorSpaceConversion: 'none' }))));
  const pr = g.createProgram();
  for (const [t, s] of [[g.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'], [g.FRAGMENT_SHADER, DESSIN]]) { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); g.attachShader(pr, o) }
  g.linkProgram(pr); if (!g.getProgramParameter(pr, g.LINK_STATUS)) return console.warn(g.getProgramInfoLog(pr)); g.useProgram(pr);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); const a = g.getAttribLocation(pr, 'a'); g.enableVertexAttribArray(a); g.vertexAttribPointer(a, 2, g.FLOAT, false, 0, 0);
  const place = i => { const t = g.createTexture(); g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t); for (const w of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, w, g.MIRRORED_REPEAT); return t };
  const reduites = () => { g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR) };
  for (let i = 0; i < 3; i++) g.uniform1i(g.getUniformLocation(pr, 'g' + i), i);
  const legere = images.map((m, i) => { const t = place(i); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, m); m.close(); reduites(); return t })[0];
  place(2); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, 1, 1, 0, g.RGB, g.UNSIGNED_BYTE, new Uint8Array(3)); reduites();
  const U = Object.fromEntries([...'TDOGCNB'].map(k => [k, g.getUniformLocation(pr, k)]));
  let W = 1, H = 1, k = 1, vu = true, actif = false, der = 0, premier = true; const x = { v: .78, c: .78 }, y = { v: .3, c: .3 }, o = { v: calme ? .8 : 0, c: .8 }, s = { v: 0, c: 0 };
  let N = 0, fond = false, frein = 1, repos = false, attente = 0;      // N : le fondu vers la 4K ; frein : ce qu'il faut retirer si l'ordinateur ne suit pas
  const taille = () => { const b = scene.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 1.25), f = finesse(b); k = repos ? f : Math.max(f * frein, Math.min(f, d)); const w = Math.round(b.width * k), h = Math.round(b.height * k); if (!w || !h) return;
    if (w !== W || h !== H) { W = c.width = w; H = c.height = h; g.viewport(0, 0, W, H); g.uniform1f(U.B, .6 + Math.log2(k / Math.min(k, d))); if (!premier) rendre() } affiner(); if (!repos) reveil() };
  const rendre = () => { g.uniform2f(U.T, W, H); g.uniform2f(U.D, x.v * W, y.v * H); g.uniform1f(U.O, o.v); g.uniform1f(U.G, calme ? 0 : s.v * .12); g.uniform1f(U.C, W < H ? 1 : 0); g.uniform1f(U.N, N * N * (3 - 2 * N)); g.drawArrays(g.TRIANGLES, 0, 3) };
  /* la 4K : preparee a part (bandes.js), puis donnee a la carte graphique par bandes, une par image, pour ne jamais bloquer la page */
  let demandee = false;
  function affiner() {
    if (demandee || premier || !grand() || g.getParameter(g.MAX_TEXTURE_SIZE) < 4096) return; demandee = true;
    const w = new Worker(new URL('bandes.js', import.meta.url)), image = f => vu ? requestAnimationFrame(f) : setTimeout(f, 16); let t;
    w.onerror = () => w.terminate(); w.onmessage = ({ data: d }) => image(() => {
      if (d.erreur) { w.terminate(); return console.warn('glace 4K :', d.erreur) }
      if (d.fin) { w.terminate(); g.activeTexture(g.TEXTURE2); reduites(); return image(() => { fond = t; if (!vu) echanger(); reveil() }) }
      if (!t) { t = place(2); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, d.n, d.n, 0, g.RGB, g.UNSIGNED_BYTE, null) }
      g.activeTexture(g.TEXTURE2); g.texSubImage2D(g.TEXTURE_2D, 0, 0, d.j, g.RGB, g.UNSIGNED_BYTE, d.p); d.p.close(); w.postMessage(0);
    });
    w.postMessage(new URL(fine, location).href);
  }
  /* la 4K prend la place de la legere, qui rend sa memoire */
  const echanger = () => { g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, fond); g.deleteTexture(legere); N = 0; fond = false; des = performance.now() + 600; nette() };
  /* si l'ordinateur ne suit pas : moins de points pendant le mouvement, toute la finesse des que rien ne bouge */
  let L = [], lent = 0, juste = 0, des = performance.now() + 3000;
  function juger(dt, t) {
    if (calme || juste < 0 || t < des || dt > 400 || fond) return; L.push(dt); if (L.length < 24) return; const m = L.sort((a, b) => a - b)[12]; L = [];
    if (juste) { if (m > juste * .9) { frein /= .67; juste = -1; return taille() } juste = 0 }      // rien gagne : c'est l'ecran ou le navigateur qui est lent, pas le dessin
    lent = m > 21 ? lent + 1 : 0; if (lent > 1 && k > 1.25) { lent = 0; juste = m; frein *= .67; taille() }
  }
  function dessine(t) {
    juger(t - der, t); const dt = Math.min(.05, (t - der) / 1000); der = t; let bouge = false;
    for (const [r, w] of [[x, 5], [y, 5], [o, 2.2], [s, 9]]) { const d = r.c - r.v; r.v += d * (calme ? 1 : 1 - Math.exp(-w * dt)); if (Math.abs(d) > .0006) bouge = true }
    if (fond) { N = calme ? 1 : Math.min(1, N + dt / .7); bouge = true;
      if (N === 1) echanger() }
    rendre();
    if (premier) { premier = false; scene.classList.add('vive'); affiner() }
    if (bouge && vu) requestAnimationFrame(dessine); else { actif = false; if (frein < 1) attente = setTimeout(() => { repos = true; taille() }, 200) }
  }
  function reveil() { clearTimeout(attente); if (repos) { repos = false; if (frein < 1) taille() } if (!actif && vu) { actif = true; der = performance.now(); requestAnimationFrame(dessine) } }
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
