import { calme, langues, langue, quandLangue, glace, etapes } from '../commun/site.js?v=40';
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
  en: { brut: 'ok so i need a laptop, its for editing videos and also gaming, budget is *900* *no more than that*, ~uh 13 inch no wait~ *15 inch* screen, and good battery life pls. give me like *3 models* and tell me which one youd pick',
    net: 'I need a laptop for both video editing and gaming with a budget of *no more than 900*. It needs a *15-inch* screen and good battery life. Please give me *three models* and tell me which one you would pick.',
    lu: 'The 13-inch screen is gone. The limit of 900 stays.', verifie: 'Nothing was missing here. The check can be wrong too, so read the text.' },
  fr: { brut: 'salu g besoin dun mail pr le proprio la chaudiere marche pu depuis ~mardi enfin non~ *lundi soir*, on a pas deau chaude avec *2 gosses*, jveu quil vienne avant vendredi mais reste poli stp jai deja *1 mois* de retard sur le loyer donc *parle pas de ca surtout*',
    net: "Rédige un e-mail au propriétaire pour signaler que la chaudière ne fonctionne plus depuis *lundi soir*. Nous n'avons pas d'eau chaude avec *deux enfants*. Je veux qu'il vienne réparer *avant vendredi*, mais garde un ton poli. *Ne mentionne surtout pas* mon retard d'*un mois* sur le loyer.",
    lu: 'Mardi disparaît. « Parle pas de ça » reste.', verifie: 'Ici, il ne manquait rien. La vérification peut se tromper aussi : relis le texte.' }
};
/* chaque mot marque porte son rang (--i) : il s'allume a son tour, dans l'ordre de lecture. mots : le texte se pose mot apres mot, comme dans la fenetre */
const P = (classe, t, mots) => { const p = document.createElement('p'); p.className = classe; let i = 0; if (mots) { t.match(/\S+\s*/g).forEach(m => { const e = document.createElement('span'); e.className = 'mot'; e.style.setProperty('--i', i++); e.textContent = m; p.append(e) }); return p }
  for (const x of t.split(/(~[^~]+~|\*[^*]+\*)/)) { const k = { '~': 'del', '*': 'mark' }[x[0]]; if (k && x.length > 1) { const e = document.createElement(k); e.textContent = x.slice(1, -1); e.style.setProperty('--i', i++); if (x.length < 14) e.style.whiteSpace = 'nowrap'; p.append(e) } else p.append(x) } return p };
const sans = t => t.replace(/[~*]/g, ''); let marche = 0;
const PAGES = [T => [P('brut', T.brut), P('dit', T.lu)], T => [P('ecrit', sans(T.net), true)], T => [P('pale', T.net), P('dit', T.verifie)]];
function montrer(n) { marche = n; const T = TEXTES[langue()], f = $('feuille'); f.setAttribute('aria-labelledby', 't' + n);
  const p = PAGES[n](T); f.style.setProperty('--n', p[0].querySelectorAll('mark,del').length); f.replaceChildren(...p) }
/* la place de l'etape la plus longue, pas plus : rien ne saute, et aucun trou dessous */
function caler() { const f = $('feuille'), t = f.cloneNode(false), T = TEXTES[langue()]; t.removeAttribute('id'); t.style.cssText = `position:absolute;visibility:hidden;min-height:0;width:${f.clientWidth}px`; f.after(t);
  f.style.minHeight = Math.ceil(Math.max(...PAGES.map(q => { t.replaceChildren(...q(T)); return t.offsetHeight }))) + 'px'; t.remove() }
let large = 0; new ResizeObserver(e => { const w = Math.round(e[0].contentRect.width); if (w !== large) { large = w; caler() } }).observe($('feuille')); document.fonts?.ready.then(caler);
new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { $('feuille').classList.add('vue'); o.disconnect() } }, { threshold: .5 }).observe($('feuille'));
/* ---------- les besoins : la lumiere passe une fois a l'arrivee, puis suit la souris ou le doigt ---------- */
const B = [...document.querySelectorAll('.besoin dl>div')];
B.forEach((b, i) => { b.style.setProperty('--i', i % 2); const seul = o => { if (o) b.classList.add('passe'); B.forEach(x => x.classList.toggle('touche', x === b && o)) };      // passe : la lumiere d'arrivee ne rejoue jamais
  b.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') seul(true) }); b.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') seul(false) }); b.addEventListener('click', () => { if (matchMedia('(hover:none)').matches) seul(!b.classList.contains('touche')) }) });
const arrive = new IntersectionObserver(L => L.forEach(e => { if (e.isIntersecting) { e.target.classList.add('vue'); arrive.unobserve(e.target) } }), { threshold: .6 }); B.forEach(b => arrive.observe(b));
/* ---------- depart ---------- */
let parlee = '';      // la langue de la fenetre : l'attribut src, lui, garde la premiere adresse
quandLangue(l => { document.title = l === 'fr' ? 'Torchon. Parle en vrac. Récupère un prompt propre.' : 'Torchon. Talk messy. Get a clean prompt.'; cadre.title = l === 'fr' ? cadre.dataset.frTitle : 'Torchon, recorded demo'; attend = null; neuve = true; const u = `fenetre.html?lang=${l}&habit=${habit}`; if (l !== parlee) { cadre.getAttribute('src') ? cadre.contentWindow.location.replace(u) : cadre.src = u; parlee = l } montrer(marche); caler() });
etapes($('atelier'), montrer); cocher(N, 0); cocher(H, 2); langues();
glace($('scene'), 'glace_photo.webp', 'glace_profondeur.webp', 'glace_4k.webp').catch(e => console.warn('glace :', e.message));
