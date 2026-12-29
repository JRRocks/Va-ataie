// Affichage réduit en navigation : deux fils (rame à gauche, voile à droite), la vitesse, et ☰ pour tout le reste.
// Ne calcule rien de la pirogue : jeu.js donne les valeurs, ce fichier montre ou cache.
function creerAffichage($, nuit) {
  const corps = document.body.classList, POIGNEE = 28, REPERES = 7, ATTENTE = 2.5;   // taille de la poignée (px, comme dans page.html) ; durée des repères au départ, délai avant un conseil (s)
  const replier = o => { $('outils').classList.toggle('ouvert', o); $('bPlus').setAttribute('aria-expanded', $('outils').classList.contains('ouvert')); };
  const course = q => q.clientHeight - POIGNEE;

  // Fil : la poignée suit le glissement du doigt, un simple toucher ne la fait pas sauter.
  function fil(q, lire, ecrire, tenir) {
    const bloc = q.closest('.fil'); let y = 0, v = 0, tenu = false; const lacher = () => { tenu = false; tenir(false); bloc.classList.remove('tenu'); };
    q.addEventListener('pointerdown', e => { q.setPointerCapture(e.pointerId); y = e.clientY; v = lire(); tenu = true; tenir(true); bloc.classList.add('tenu'); replier(false); });
    q.addEventListener('pointermove', e => { if (!tenu) return; const w = v + (e.clientY - y) / course(q), b = Math.max(0, Math.min(1, w)); if (w !== b) { y = e.clientY; v = b; } ecrire(b); });
    for (const x of ['pointerup', 'pointercancel', 'lostpointercapture']) q.addEventListener(x, lacher); addEventListener('blur', lacher);
  }
  const poser = (poignee, piste, v) => { poignee.style.transform = `translateY(${v * course(piste)}px)`; };
  const zone = (vert, piste, a, b) => { const h = course(piste); vert.style.cssText = a == null ? 'display:none' : `top:${POIGNEE / 2 + Math.max(0, a) * h}px;height:${Math.max(16, (Math.min(1, b) - Math.max(0, a)) * h)}px`; };

  // Conseil : seulement s'il sert. o : libre (navigation libre, traversée ou nuit), aides, force (manœuvre en cours ou refusée).
  let mal = 0; const banal = /^(Bon réglage|Flotteur à fleur d’eau : vitesse)/;
  function utile(texte, niveau, dt, o) {
    mal = niveau === 1 ? mal + dt : Math.max(0, mal - 2 * dt);
    if (niveau === 2 || o.force) return true; if (!o.aides) return false; return o.libre ? niveau === 1 && mal > ATTENTE : !banal.test(texte);
  }

  // Bouton rond de manœuvre : montré quand elle est possible, gardé un instant pour ne pas clignoter.
  let pret = 0; const manoeuvre = (ok, occupe, dt) => { pret = occupe ? 0 : ok ? 1.2 : pret - dt; $('shunt').classList.toggle('pret', pret > 0); };
  const reperes = (aides, libre, t) => corps.toggle('noms', aides && (!libre || t < REPERES));

  // Compas de nuit (niveau facile) : caché au départ, montré par ☰ puis « Compas ». Les autres niveaux gardent le réglage de traversee.js.
  function brancherCompas(enCours) {
    const b = $('bCompas'), autre = b.onclick;
    b.onclick = () => { if (nuit.O.compas === 2) corps.toggle('compas'); else if (enCours()) { autre(); if (nuit.O.compas === 2) corps.add('compas'); } replier(false); };
  }
  function tiroir(sombre) { corps.toggle('jour', !sombre); if (nuit.O.compas === 2) $('bCompas').setAttribute('aria-pressed', corps.contains('compas')); }

  $('bPlus').onclick = () => replier(); $('vue').addEventListener('pointerdown', () => replier(false)); for (const b of ['bMenu', 'bVue', 'bCarte', 'bMeteo']) $(b).addEventListener('click', () => replier(false));
  return { replier, fil, poser, zone, utile, manoeuvre, reperes, brancherCompas, tiroir, get ouvert() { return $('outils').classList.contains('ouvert'); }, fiche: oui => { corps.toggle('pause', oui); if (oui) replier(false); } };
}
