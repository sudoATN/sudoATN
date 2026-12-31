import { calme, langues, langue, quandLangue, glace, etapes } from '../commun/site.js?v=91';
import CASSE from './casse.js?v=91';
const $ = i => document.getElementById(i), cadre = $('fenetre'), N = [...document.querySelectorAll('.niveaux button')], H = [...document.querySelectorAll('.habits button')];
/* ---------- la vraie fenetre, dans son cadre ---------- */
let habit = 2, etat = {}, attend = null, neuve = true;   // habit : l'apparence choisie ici ou dans la fenetre
const dire = m => cadre.contentWindow?.postMessage(m, location.origin);
const cocher = (L, i) => L.forEach(b => { const o = +b.dataset.i === i; b.setAttribute('aria-checked', o); b.tabIndex = o ? 0 : -1 });
const vers = () => { if (matchMedia('(max-width:940px)').matches) cadre.scrollIntoView({ block: 'center', behavior: calme ? 'auto' : 'smooth' }) };
function suivre(e) {
  etat = e; cocher(N, e.niveau); if (neuve) { neuve = false; if (e.habit !== habit) dire({ fais: 'habit', i: habit }) } else habit = e.habit;      // un choix fait pendant que la fenetre s'ouvrait n'est pas perdu
  cocher(H, habit);
  if (attend && e.montre && !e.travaille) { const f = attend; attend = null; f() }
}
addEventListener('message', e => { if (e.source === cadre.contentWindow && e.origin === location.origin && e.data?.torchon) suivre(e.data.torchon) });
$('transformer').onclick = () => { attend = null; dire({ fais: 'transformer' }); vers() };
/* repondre n'a de sens qu'avec un texte pret, a un niveau qui pose des questions : on y va, puis on ouvre */
$('repondre').onclick = () => { vers(); const ouvrir = () => { if (!etat.niveau) dire({ fais: 'niveau', i: 1 }); setTimeout(() => dire({ fais: 'repondre' }), 60) };
  if (etat.montre && !etat.travaille) ouvrir(); else { attend = ouvrir; if (!etat.travaille) dire({ fais: 'transformer' }) } };
const groupe = (L, f) => L.forEach((b, k) => { b.onclick = () => f(+b.dataset.i); b.onkeydown = e => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); const c = L[(k + d + L.length) % L.length]; c.focus(); c.click() } } });
groupe(N, i => { cocher(N, i); dire({ fais: 'niveau', i }); if (!etat.montre && !etat.travaille) dire({ fais: 'transformer' }); vers() });   // le premier choix donne tout de suite un resultat
 groupe(H, i => { habit = i; cocher(H, i); dire({ fais: 'habit', i }) });
new IntersectionObserver(e => dire({ visible: e[0].isIntersecting })).observe(cadre);
/* ---------- le meme message, vu a chaque etape. ~ barre ~ , * garde * . Les mots viennent des deux vraies sorties de la fenetre ---------- */
const TEXTES = {
  en: { brut: "ok so basically i want a landing page for my dog walking thing, like not too corporate, prices are *15 for 30 min* and ~25 for an hour, no wait~ *22 for an hour*, and people should be able to book but *NOT pay online* i dont wanna deal with that",
    net: "I need a landing page for my dog walking business that is not too corporate. The prices are *15 for 30 minutes* and *22 for an hour*. People should be able to book appointments, but they *shouldn't be able to pay online*.",
    lu: "Bye, 25. “NOT pay online” stays.", verifie: "No note this time. The check can be wrong too, so read the text." },
  fr: { brut: 'salu g besoin dun mail pr le proprio la chaudiere marche pu depuis ~mardi enfin non~ *lundi soir*, on a pas deau chaude avec *2 gosses*, jveu quil vienne avant vendredi mais reste poli stp jai deja *1 mois* de retard sur le loyer donc *parle pas de ca surtout*',
    net: "Rédige un e-mail au propriétaire pour signaler que la chaudière ne fonctionne plus depuis *lundi soir*. Nous n'avons pas d'eau chaude avec *deux enfants*, et j'aimerais qu'il vienne réparer *avant vendredi*. Reste poli, et *ne mentionne absolument pas* mon retard d'*un mois* sur le loyer.",
    lu: 'Adieu mardi. « Parle pas de ça » reste.', verifie: 'Rien ne manquait, cette fois. La vérification peut se tromper aussi : relis le texte.' }
};
/* chaque mot marque porte son rang (--i) : il s'allume a son tour, dans l'ordre de lecture. mots : le texte se pose mot apres mot, comme dans la fenetre */
const P = (classe, t, mots) => { const p = document.createElement('p'); p.className = classe; let i = 0; if (mots) { t.match(/\S+\s*/g).forEach(m => { const e = document.createElement('span'); e.className = 'mot'; e.style.setProperty('--i', i++); e.textContent = m; p.append(e) }); return p }
  for (const x of t.split(/(~[^~]+~|\*[^*]+\*)/)) { const k = { '~': 'del', '*': 'mark' }[x[0]]; if (k && x.length > 1) { const e = document.createElement(k); e.textContent = x.slice(1, -1); e.style.setProperty('--i', i++); if (x.length < 14) e.style.whiteSpace = 'nowrap'; p.append(e) } else p.append(x) } return p };
const sans = t => t.replace(/[~*]/g, ''); let marche = 0;
const PAGES = [T => [P('brut', T.brut), P('dit', T.lu)], T => [P('ecrit', sans(T.net), true)], T => [P('pale', T.net), P('dit', T.verifie)]];
/* d'une etape a l'autre : l'ancien texte s'efface, puis le nouveau arrive */
let efface = null;
function passer(n) { const f = $('feuille'); marche = n; if (calme || !f.classList.contains('vue')) return montrer(n); if (efface) return; efface = f.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: 'ease-in-out', fill: 'forwards' }); efface.onfinish = () => { montrer(marche); efface.cancel(); efface = null } }
function montrer(n) { marche = n; const T = TEXTES[langue()], f = $('feuille'); f.setAttribute('aria-labelledby', 't' + n);
  const p = PAGES[n](T); f.style.setProperty('--n', p[0].querySelectorAll('mark,del').length); f.replaceChildren(...p) }
/* la place de l'etape la plus longue, pas plus : rien ne saute, et aucun trou dessous */
function caler() { const f = $('feuille'), t = f.cloneNode(false), T = TEXTES[langue()]; t.removeAttribute('id'); t.style.cssText = `position:absolute;visibility:hidden;min-height:0;width:${f.clientWidth}px`; f.after(t);
  f.style.minHeight = Math.ceil(Math.max(...PAGES.map(q => { t.replaceChildren(...q(T)); return t.offsetHeight }))) + 'px'; t.remove() }
let large = 0; new ResizeObserver(e => { const w = Math.round(e[0].contentRect.width); if (w !== large) { large = w; caler() } }).observe($('feuille')); document.fonts?.ready.then(caler);
new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { $('feuille').classList.add('vue'); o.disconnect() } }, { threshold: .5 }).observe($('feuille'));
/* ---------- casse-le : le visiteur fausse un passage. La lumiere part sur la ligne : elle s'arrete la ou le code a vu la faute, sinon elle passe tout droit et laisse un trou.
   Les notes viennent de casse.js, rejouees sur le vrai code. Ecrits a la main ici : les cas sans note, et la fin ---------- */
const MUETS = {
  en: { metier: 'Dog walking is now dog grooming. No note.', ton: 'Hello, corporate. No note.', chiens: 'The dogs now book their own walks. No note.', fin: 'Three caught, three missed. So no note does not mean no mistake.' },
  fr: { plombier: 'L’e-mail part chez le plombier. Aucune note.', diner: 'Le proprio vient dîner. Aucune note.', loyer: 'Oups, ton retard de loyer est dans l’e-mail. Aucune note.', fin: 'Trois attrapées, trois ratées. Donc pas de note ne veut pas dire pas d’erreur.' }
};
const zone = $('casse'), texte = zone.querySelector('.texte'), points = [...zone.querySelectorAll('.score i')], lueur = zone.querySelector('.score span'), verdict = zone.querySelector('.verdict');
let casse = -1, course = null; const essayes = new Set(), cas = () => CASSE[langue()].cas;
const el = (n, t, c) => { const e = document.createElement(n); e.textContent = t; if (c) e.className = c; return e };
const poser = (b, k, faux) => { b.setAttribute('aria-pressed', faux); b.replaceChildren(faux ? k.b ? el('ins', k.b) : el('del', k.a.trim()) : k.a.trim()) };
const dit = (k, fin) => [el('p', k.note || MUETS[langue()][k.id], k.note ? 'vu' : 'rate'), ...(fin ? [el('p', MUETS[langue()].fin, 'bilan')] : [])];
function casser(i) {
  const B = texte.children, C = cas(); course?.cancel(); course = null; verdict.replaceChildren(); if (casse >= 0) poser(B[casse], C[casse], false);
  if (casse === i) { casse = -1; return } casse = i; poser(B[i], C[i], true);
  const k = C[i], juger = () => { course = null; essayes.add(i); points[i].className = k.note ? 'vu' : 'rate'; verdict.replaceChildren(...dit(k, essayes.size === C.length)) };
  if (calme) return juger(); const ou = k.note ? (i + .5) / C.length : 1;
  course = lueur.animate([{ transform: 'none', opacity: 0 }, { opacity: 1, offset: .15 }, { opacity: 1, offset: .8 }, { transform: `translateX(${ou * 100}%)`, opacity: k.note ? 1 : 0 }], { duration: 420 + ou * 480, delay: 160, easing: 'cubic-bezier(.45,.05,.3,1)' }); course.onfinish = juger }
function dresser() { const { texte: t, cas: C } = CASSE[langue()], M = []; let p = 0; course?.cancel(); course = null; casse = -1; essayes.clear(); verdict.replaceChildren(); points.forEach(x => x.className = '');
  C.forEach((k, i) => { const d = k.de + k.a.search(/\S/), b = document.createElement('span'); b.setAttribute('role', 'button'); b.tabIndex = 0; poser(b, k, false); b.onclick = () => casser(i);      // un vrai bouton ne se coupe pas entre deux lignes
    b.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!e.repeat) casser(i) } }; M.push(t.slice(p, d), b); p = k.de + k.a.length });
  texte.replaceChildren(...M, t.slice(p)); tenir() }
/* la place du cas le plus long : rien ne saute en dessous */
function tenir() { const C = cas(), haut = (e, F) => { const t = e.cloneNode(true); t.removeAttribute('role'); t.style.cssText = `position:absolute;visibility:hidden;min-height:0;width:${e.clientWidth}px`; e.after(t); e.style.minHeight = Math.ceil(Math.max(...F.map(f => { f(t); return t.getBoundingClientRect().height }))) + 'px'; t.remove() };
  haut(texte, [-1, ...C.keys()].map(i => t => C.forEach((k, j) => poser(t.children[j], k, i === j)))); haut(verdict, C.map(k => t => t.replaceChildren(...dit(k, true)))) }
zone.hidden = false; quandLangue(dresser); let ample = 0; new ResizeObserver(e => { const w = Math.round(e[0].contentRect.width); if (w !== ample && texte.firstChild) { ample = w; tenir() } }).observe(texte); document.fonts?.ready.then(() => texte.firstChild && tenir());
/* ---------- les besoins : la lumiere passe une fois a l'arrivee, puis suit la souris ou le doigt ---------- */
const B = [...document.querySelectorAll('.besoin dl>div')];
B.forEach((b, i) => { b.style.setProperty('--i', i % 2); const seul = o => { if (o) b.classList.add('passe'); B.forEach(x => x.classList.toggle('touche', x === b && o)) };      // passe : la lumiere d'arrivee ne rejoue jamais
  b.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') seul(true) }); b.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') seul(false) }); b.addEventListener('click', () => { if (matchMedia('(hover:none)').matches) seul(!b.classList.contains('touche')) }) });
const arrive = new IntersectionObserver(L => L.forEach(e => { if (e.isIntersecting) { e.target.classList.add('vue'); arrive.unobserve(e.target) } }), { threshold: .6 }); B.forEach(b => arrive.observe(b));
/* ---------- installer : copier une ligne. Si le navigateur refuse, elle est selectionnee et le bouton dit Ctrl+C ---------- */
document.querySelectorAll('.copier').forEach(b => { let fin; b.onclick = async () => {
  const c = b.parentElement.querySelector('code'), lu = document.querySelector('.installer [role=status]'), fr = langue() === 'fr'; let ok = true;
  try { await navigator.clipboard.writeText(c.textContent.trim()) } catch { ok = false; getSelection().selectAllChildren(c) }
  b.classList.toggle('fait', ok); b.classList.toggle('refus', !ok); lu.textContent = ok ? (fr ? 'Copié' : 'Copied') : fr ? 'Ligne sélectionnée. Appuie sur Ctrl+C.' : 'Line selected. Press Ctrl+C.';
  clearTimeout(fin); fin = setTimeout(() => { b.classList.remove('fait', 'refus'); lu.textContent = '' }, ok ? 1800 : 6000) } });
/* ---------- depart ---------- */
/* le travail lourd ne se fait que quand rien ne bouge */
let geste = 0; for (const e of ['pointermove', 'scroll', 'keydown']) addEventListener(e, () => { geste = performance.now() }, { passive: true });
const auCalme = (ms, f, si = () => true) => { const v = setInterval(() => { if (performance.now() - geste > ms && si()) { clearInterval(v); f() } }, 200) };
/* la petite fenetre prepare sa propre glace : elle attend que l'ouverture soit en place, ou qu'on descende vers elle. Ses autres apparences attendent encore, ou la souris qui s'en approche */
const sombre = () => dire({ fais: 'sombre' }); cadre.addEventListener('load', () => { if (prete) auCalme(1200, sombre, () => scrollY > innerHeight * .4) }); for (const e of ['pointerenter', 'focusin', 'touchstart']) document.querySelector('.habits').addEventListener(e, sombre, { passive: true });
let prete = false, adresse = ''; const preparer = () => { if (!prete) { prete = true; cadre.src = adresse; removeEventListener('scroll', preparer) } };
let parlee = '';      // la langue de la fenetre : l'attribut src, lui, garde la premiere adresse
quandLangue(l => { document.title = l === 'fr' ? 'Torchon. Parle en vrac. Récupère un prompt propre.' : 'Torchon. Talk messy. Get a clean prompt.'; cadre.title = l === 'fr' ? cadre.dataset.frTitle : 'Torchon, recorded demo'; attend = null; neuve = true; const u = `fenetre.html?lang=${l}&habit=${habit}`; if (l !== parlee) { cadre.getAttribute('src') ? cadre.contentWindow.location.replace(u) : prete && (cadre.src = u); parlee = l; adresse = u } montrer(marche); caler() });
etapes($('atelier'), passer); cocher(N, 0); cocher(H, 2); langues();
addEventListener('scroll', preparer, { passive: true });
glace($('scene'), 'glace_photo.webp', 'glace_profondeur.webp', 'glace_4k.webp').then(() => auCalme(700, () => { preparer();
  /* la photo du bas, a la taille de cette bande : dechiffree avant qu'on y arrive */
  if (innerWidth >= 1100 && innerWidth * devicePixelRatio > 2200) { const i = new Image(); i.src = 'glace_bas.webp'; i.decode().then(() => document.documentElement.classList.add('bas'), () => {}) } }));
