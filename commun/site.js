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
/* le relief et la lumiere varient lentement : ils se calculent aux noeuds d'une grille, une fois par image. Chaque point n'a plus qu'a lire la photo */
const NOEUDS = `precision highp float;attribute vec2 a;uniform vec2 T,D;uniform float O,G,C;uniform sampler2D g1;varying vec4 uw;varying vec2 nl;
void main(){vec2 v=a,p=a*T;float m=max(T.x,T.y*1.25);
  vec2 q=(p-T*vec2(.5,.5))/m*.92,o=(D/T-.5)*O+vec2(0.,G*.55);vec2 u=q+vec2(.5,.47);float z=texture2DLod(g1,u,0.).r;
  for(int i=0;i<3;i++){u=q/(1.+.10*z)+vec2(.5,.47)-o*(.014+(z-.25)*.05);z=mix(z,texture2DLod(g1,u,0.).r,.75);}
  /* la nuit a gauche et en bas, la ou se lit le texte */
  float n=mix(smoothstep(.16,.92,v.x+.10*(1.-v.y)),smoothstep(.62,.05,v.y),C);n*=(1.-smoothstep(.70,1.,v.y))*mix(.16,1.,smoothstep(.03,.24,v.y));
  vec2 d=D-p;float r=dot(d,d)/(T.y*T.y);nl=vec2(n,O*(1.15*exp(-r*26.)+.30*exp(-r*5.)));
  uw=vec4(u,q*2.1+o*.06+vec2(.62,.41));gl_Position=vec4(a.x*2.-1.,1.-a.y*2.,0.,1.);}`;
/* g0 : la photo legere ; g2 : la meme en 4K, fondue par-dessus quand elle est prete (N de 0 a 1) */
const DESSIN = `precision highp float;uniform float N,B;uniform sampler2D g0,g2;varying vec4 uw;varying vec2 nl;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec3 c=N<1.?texture2D(g0,uw.xy,-.4).rgb:vec3(0.);if(N>0.)c=mix(c,texture2D(g2,uw.xy).rgb,N);
  vec3 e=texture2D(g0,uw.zw,B).rgb;float l=dot(c,vec3(.3,.59,.11)),n=nl.x,la=nl.y;
  c+=(1.-smoothstep(.02,.26,l))*e*e*vec3(.06,.18,.27);
  c*=.05+.44*n+la*(.10+.90*n);c=mix(c,1.-exp(-c*1.8),smoothstep(.45,1.1,c));c+=vec3(.004,.017,.028)*la*n;
  c=max(c,vec3(.0078,.0118,.0275));c+=(h(gl_FragCoord.xy)-.5)/255.*1.6;gl_FragColor=vec4(c,1.);}`;
const FIN = 3840 * 2160;      // jamais plus de points que cela
/* un ressort sans rebond : il garde son elan, donc il part et s'arrete en douceur. Calcul exact, le meme mouvement a 60 ou a 144 images par seconde */
const ressort = (x, w) => ({ x, c: x, v: 0, pas(dt) { const d = this.x - this.c, k = this.v + w * d, e = Math.exp(-w * dt); this.x = this.c + (d + k * dt) * e; this.v = (this.v - w * k * dt) * e; return Math.abs(d) > .0005 || Math.abs(this.v) > .002 }, saute() { this.x = this.c; this.v = 0 } });
/* rend la main quand tout est en place, 4K comprise : la page peut alors charger le reste sans gener l'arrivee */
export async function glace(scene, photo, profondeur, fine) {
  /* la vraie finesse de l'ecran ; sur un petit ecran, 2 suffit a l'oeil. La photo de 2048 suffit jusqu'a 2200 points : au-dela, la 4K */
  const finesse = b => Math.min(devicePixelRatio || 1, b.width < 700 ? 2 : 4, Math.sqrt(FIN / (b.width * b.height)));
  const besoin = () => { const b = scene.getBoundingClientRect(); return Math.max(b.width, b.height * 1.25) * finesse(b) }, grand = () => fine && !navigator.connection?.saveData && besoin() > 2200;
  const fixe = () => { scene.classList.remove('vive'); scene.classList.add('fixe'); if (grand()) R.classList.add('nette') };      // sans carte graphique : la photo simple
  try {
    const c = scene.querySelector('canvas'), g = c.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false }); if (!g || !g.getParameter(g.MAX_VERTEX_TEXTURE_IMAGE_UNITS)) return fixe();
    const images = await Promise.all([photo, profondeur].map(u => fetch(u).then(r => { if (!r.ok) throw Error(u); return r.blob() }).then(b => createImageBitmap(b, { colorSpaceConversion: 'none' }))));
    const pr = g.createProgram();
    for (const [t, s] of [[g.VERTEX_SHADER, NOEUDS], [g.FRAGMENT_SHADER, DESSIN]]) { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); g.attachShader(pr, o) }
    g.linkProgram(pr); if (!g.getProgramParameter(pr, g.LINK_STATUS)) throw Error(g.getProgramInfoLog(pr)); g.useProgram(pr);
    /* la grille */
    const X = 224, Y = 160, S = new Float32Array((X + 1) * (Y + 1) * 2), I = new Uint16Array(X * Y * 6); let n = 0;
    for (let j = 0; j <= Y; j++) for (let i = 0; i <= X; i++) { S[n++] = i / X; S[n++] = j / Y } n = 0;
    for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) { const a = j * (X + 1) + i, b = a + X + 1; I.set([a, b, a + 1, a + 1, b, b + 1], n); n += 6 }
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, S, g.STATIC_DRAW); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ELEMENT_ARRAY_BUFFER, I, g.STATIC_DRAW);
    const a = g.getAttribLocation(pr, 'a'); g.enableVertexAttribArray(a); g.vertexAttribPointer(a, 2, g.FLOAT, false, 0, 0);
    const place = i => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, g.createTexture()); for (const w of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, w, g.MIRRORED_REPEAT); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR) };
    for (let i = 0; i < 3; i++) g.uniform1i(g.getUniformLocation(pr, 'g' + i), i);
    images.forEach((m, i) => { place(i); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, m); m.close(); if (!i) { g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR) } });
    place(2); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, 1, 1, 0, g.RGB, g.UNSIGNED_BYTE, new Uint8Array(3));
    const U = Object.fromEntries([...'TDOGCNB'].map(k => [k, g.getUniformLocation(pr, k)]));
    let W = 0, H = 0, boite = [0, 0, 1, 1], vu = true, actif = false, der = 0, premier = true, frein = 1, fondu = -1, part = 1;      // fondu : -1 pas encore de 4K, puis de 0 a 1 ; part : ce que la 4K apporte a cette taille
    const x = ressort(.35, 10), y = ressort(.75, 10), o = ressort(0, 4.5), s = ressort(0, 15), Q = [x, y, o, s]; x.c = .78; y.c = .3; o.c = .8;      // au depart la lumiere traverse la glace une fois, puis attend la souris
    const rendre = () => { const f = Math.max(0, fondu); g.uniform2f(U.T, W, H); g.uniform2f(U.D, x.x * W, y.x * H); g.uniform1f(U.O, o.x); g.uniform1f(U.G, calme ? 0 : s.x * .12); g.uniform1f(U.C, W < H ? 1 : 0); g.uniform1f(U.N, f * f * (3 - 2 * f) * part); g.drawElements(g.TRIANGLES, X * Y * 6, g.UNSIGNED_SHORT, 0) };
    /* la place de la scene se mesure ici, jamais pendant que la souris bouge */
    const taille = () => { const b = scene.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 1.25), k = Math.max(finesse(b) * frein, Math.min(finesse(b), d)), w = Math.round(b.width * k), h = Math.round(b.height * k); if (!w || !h) return; boite = [b.left + scrollX, b.top + scrollY, b.width, b.height];
      if (w !== W || h !== H) { W = c.width = w; H = c.height = h; g.viewport(0, 0, W, H); g.uniform1f(U.B, .6 + Math.log2(k / Math.min(k, d)));
        const trop = Math.log2(.92 * 4096 / Math.max(W, H * 1.25)) - .4; part = trop < .15 ? 1 : Math.max(0, 1 - trop);      // quand la 4K a plus de points que l'ecran, la photo de 2048 sert d'etage du dessous : pas de scintillement
        if (!premier) rendre() } if (!premier) reveil() };
    function dessine(t) {
      const dt = der ? Math.min(.05, Math.max(.001, (t - der) / 1000)) : 1 / 60; if (der) cadence.push(t - der); der = t; let bouge = false;
      for (const r of Q) if (calme) r.saute(); else if (r.pas(dt)) bouge = true;
      if (fondu >= 0 && fondu < 1) { fondu = calme ? 1 : Math.min(1, fondu + dt / .9); bouge = true; if (fondu === 1) finir() }
      mesurer(rendre);
      if (premier) { premier = false; scene.classList.add('vive'); setTimeout(affiner, calme ? 0 : 1500) }
      if (bouge && vu) requestAnimationFrame(dessine); else actif = false;
    }
    const reveil = () => { if (!actif && vu) { actif = true; der = 0; requestAnimationFrame(dessine) } };
    /* la finesse se choisit une seule fois, pendant l'arrivee et avant la 4K, d'apres le temps que prend la carte graphique. Ensuite elle ne change plus : aucun a-coup */
    const chrono = g.getExtension('EXT_disjoint_timer_query'), attend = [], couts = [], cadence = []; let choisi = false;
    function mesurer(f) {
      if (!chrono || choisi) return f(); const q = chrono.createQueryEXT(); chrono.beginQueryEXT(chrono.TIME_ELAPSED_EXT, q); f(); chrono.endQueryEXT(chrono.TIME_ELAPSED_EXT); attend.push(q);
      while (attend.length && chrono.getQueryObjectEXT(attend[0], chrono.QUERY_RESULT_AVAILABLE_EXT)) { const z = attend.shift(); if (!g.getParameter(chrono.GPU_DISJOINT_EXT)) couts.push(chrono.getQueryObjectEXT(z, chrono.QUERY_RESULT_EXT) / 1e6); chrono.deleteQueryEXT(z) }
    }
    function choisir() { choisi = true; const m = L => L.sort((a, b) => a - b)[L.length >> 1], v = couts.length > 9 ? m(couts) / 11 : cadence.length > 29 ? m(cadence) / 30 : 0; if (v > 1) { frein = Math.max(.67, 1 / Math.sqrt(v)); taille() } }
    /* la 4K : preparee a part (bandes.js), puis donnee a la carte graphique par petites bandes, une par image */
    let demandee = false, finir; const posee = new Promise(r => finir = r);
    function affiner() {
      if (!choisi) choisir(); if (demandee) return; if (!grand() || g.getParameter(g.MAX_TEXTURE_SIZE) < 4096) return finir(); demandee = true;
      const w = new Worker(new URL('bandes.js', import.meta.url)), image = f => vu ? requestAnimationFrame(f) : setTimeout(f, 16), rate = m => { w.terminate(); console.warn('glace 4K :', m); finir() }; let pret = false;
      w.onerror = () => rate('bandes.js'); w.onmessage = ({ data: d }) => image(() => {
        if (d.erreur) return rate(d.erreur);
        if (d.fin) { w.terminate(); fondu = vu ? 0 : 1; if (!vu) finir(); return reveil() }
        if (!pret) { pret = true; place(2); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, d.n, d.n, 0, g.RGBA, g.UNSIGNED_BYTE, null) }
        g.activeTexture(g.TEXTURE2); g.texSubImage2D(g.TEXTURE_2D, 0, 0, d.j, g.RGBA, g.UNSIGNED_BYTE, d.p); d.p.close(); w.postMessage(0);
      });
      w.postMessage(new URL(fine, location).href);
    }
    scene.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; x.c = (e.pageX - boite[0]) / boite[2]; y.c = (e.pageY - boite[1]) / boite[3]; o.c = 1; reveil() }, { passive: true });
    scene.addEventListener('pointerleave', () => { x.c = .78; y.c = .3; o.c = .8; reveil() });
    addEventListener('scroll', () => { s.c = Math.min(1, scrollY / innerHeight); reveil() }, { passive: true });
    c.addEventListener('webglcontextlost', () => { vu = false; fixe(); finir() });
    new IntersectionObserver(e => { vu = e[0].isIntersecting && !g.isContextLost(); if (!vu && fondu >= 0 && fondu < 1) { fondu = 1; finir() } reveil() }).observe(scene); new ResizeObserver(() => { taille(); if (demandee || choisi) affiner() }).observe(scene); taille(); reveil();
    return posee;
  } catch (e) { console.warn('glace :', e.message); fixe() }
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
