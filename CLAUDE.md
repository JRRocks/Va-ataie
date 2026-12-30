# Camakau

Jeu de navigation polynésienne, un seul fichier HTML, sans connexion, PC et téléphone. Répondre en français simple.

- Base : version 0.17 (`versions/`, ne jamais modifier une version livrée).
- Sources : `sources/<domaine>/`. Assembler : `python3 outils/assembler.py` (écrit `Camakau_jeu.html`, non suivi par git).
- Ces sources ont été extraites de la 0.15. Les outils, données d'origine et documents cités dans les commentaires (`docs/poids.md`, `outils/8_lagons.py`...) sont restés sur le PC de l'utilisateur.
- Fichiers « produit par », « ne pas modifier à la main » : ne pas les éditer sans le dire.

- Langages choisis par domaine : `docs/langages.md`.
- Principe de l'utilisateur : le jeu reproduit le réel. Une pirogue fragile en vrai reste fragile en jeu ; on corrige le moteur physique s'il est faux, pas la conception de la pirogue.
- Modes : la Polynésie complète (109 îles, cartes à l'écran) sert seulement au mode « Grande traversée » ; la navigation libre garde le lagon d'origine. Analyse des échelles d'îles : `docs/echelles.md` (voie C conseillée, l'utilisateur n'a pas encore choisi).
- Les effets météo d'une île dépendent de sa vraie taille et de sa vraie distance, quelle que soit l'échelle dessinée.
- La physique tourne en Rust (`rust/README.md`) ; les `simulation*.js` restent en secours. Tout changement de calcul dans `sources/physique/*.js` ou `sources/meteo/vagues.js` doit être fait aussi dans `rust/src/` ; `node rust/comparer.js` le vérifie.

## Domaines

Chaque session ne modifie que son dossier, sur sa branche. Une retouche nécessaire ailleurs se signale à la session principale.

| Domaine | Dossier | Branche |
|---|---|---|
| Carte | `sources/carte/` | `domaine/carte` |
| Météo | `sources/meteo/` | `domaine/meteo` |
| Étoiles | `sources/etoiles/` | `domaine/etoiles` |
| Physique | `sources/physique/` | `domaine/physique` |
| Interface (UI/UX) : écrans, menus, commandes, textes, lisibilité, téléphone | `sources/page.html`, `sources/interface/`, parties d'interface de `sources/commun/jeu.js` (voir dessous) | `domaine/interface` |
| Session principale : jeu, leçons, modèles, eau, réunion, numéro de version | `sources/commun/` | `main` |

Interface dans `jeu.js` : `habiller`, `menuMeteo`, `presenter`, `menu`, `reussir`, `chavire`, `conseil*`, `cadran*`, `afficher`, les écouteurs de boutons, touches et gestes. Pas la boucle, la caméra, la physique ni le dessin 3D. Les écrans rangés dans un autre dossier (`carte/carte_ecran.js`, `etoiles/traversee.js`) restent à leur domaine : Interface propose, le domaine ou la session principale applique.

`docs/taches.md` : ce qui reste à faire par domaine.

## Règle de la session principale

Demandé par l'utilisateur : à chaque message de sa part, contrôler d'abord l'avancée de toutes les sous-sessions, puis répondre.

- Pour chacune : état et dernier bilan de la session, commits de `origin/domaine/*` absents de `main`, conflits éventuels (`git merge-tree`).
- Les sous-sessions ne peuvent pas écrire à la session principale : lire leurs bilans, sans attendre que l'utilisateur les recopie.
- Dans la réponse : une ligne par sous-session qui a du nouveau ou attend une décision ; sinon une seule phrase « rien de nouveau ».
- Contrôler n'est pas réunir : on réunit quand l'utilisateur le demande.

## Vérifier

Playwright et Chromium sont installés dans le cloud. Accès d'essai dans la page : `window.essai` (`commencer(7, false)` = navigation libre au lagon, `commencer(7, true)` = Grande traversée, sans second argument on garde le mode ; 7 camakau, 8 pahi, 9 holopuni, 0 à 6 leçons ; `calcul(dt)` avance sans dessiner ; `arret = true` arrête la boucle). Regarder des captures en 1280 x 720, 844 x 390 et 390 x 844, et les erreurs de console.

## Dépendances à surveiller
- `sources/carte/echelle.js` adapte au démarrage le dessin des nuages de `sources/meteo/ciel.js`. Si `ciel.js` change, vérifier qu'aucune erreur « echelle.js » n'apparaît dans la console.
- Taille des îles : option C par défaut depuis la 0.18 (`lire('tailleIles', 'C')` dans `jeu.js`), les autres restent dans le menu.
- `sources/commun/eau.js` prend la couleur du lagon de Tahiti dans `sources/carte/tahiti_fin.js` (images Sentinel-2).
- Affichage de navigation : `sources/interface/affichage.js`. De nuit, la conduite simple de `sources/etoiles/traversee.js` a son propre affichage : revoir les deux à l'écran quand l'un change.
