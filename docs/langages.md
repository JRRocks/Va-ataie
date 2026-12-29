# Langages par domaine (décidé le 2026-12-29)

Demande de l'utilisateur : Rust pour les calculs comme la physique, ce qui se fait de mieux pour le visuel.
À garder : un seul fichier HTML, sans connexion, PC et téléphone.

| Partie | Aujourd'hui | Choix |
|---|---|---|
| Physique, vagues, moteur météo, astres | JavaScript | **Rust**, compilé en WebAssembly et inclus dans le HTML |
| Eau, ciel, îles, pirogues, étoiles à l'écran | JavaScript, Three.js r159, shaders GLSL (WebGL 2) | **TypeScript + Three.js récent, WebGPU**, shaders en TSL, repli automatique en WebGL 2 |
| Leçons, menus, cartes à l'écran | JavaScript, canvas 2D | **TypeScript**, canvas 2D gardé |
| Préparation des îles et des étoiles, hors du jeu | Python | Python gardé |

## Mesures (0.15, Chromium du cloud, sans carte graphique)

- Processeur, navigation libre : environ 4 ms par image, dont 2,6 pour Three.js. Un pas de physique du camakau : 3,4 µs, soit moins de 0,01 ms par image. Le reste du temps va au dessin.
- Hauteur de l'eau refaite en Rust, dans le vrai jeu ouvert en `file://` : même résultat (écart 1e-15 m sur 20 000 points), module de 30 Ko, démarrage 3,5 ms. Vitesse : 0,49 µs contre 0,37 en JavaScript.
- Donc Rust ne rendra pas le jeu plus fluide. Il apporte un calcul séparé de l'affichage, des essais sans navigateur et de la place pour une physique plus poussée. La fluidité et la beauté se gagnent côté dessin.
- Non mesuré : vrai téléphone, vraie carte graphique, WebGPU.

## Règles du passage en Rust

- Un seul module, dossier `rust/`, un fichier par domaine (`physique`, `vagues`, `meteo`, `astres`) : la physique lit les vagues à chaque pas, elles doivent être du même côté.
- Un appel par image pour avancer la simulation, pas un appel par point. Échange par mémoire partagée.
- Portage à l'identique d'abord : comparer avec le JavaScript sur de longues traversées, puis seulement améliorer. Le JavaScript reste jusqu'à ce que la comparaison passe.
- Ordre : physique et vagues, puis moteur météo, puis astres.

## Visuel

- Écartés : Godot, Unity et Bevy. Il faudrait tout refaire, avec un fichier de départ plus lourd ou, pour Bevy, sans mesure trouvée sur téléphone.
- WebGPU n'est pas sur tous les téléphones : le repli WebGL 2 est obligatoire, et les calculs sur carte graphique doivent avoir une solution de repli.
- Fixer la version de Three.js. Commencer par l'eau seule, comparer l'image et la fluidité sur PC et téléphone, puis décider pour le reste.

## Eau : décision
L'utilisateur garde la nouvelle eau (essai : branche `essai/eau-webgpu`). Elle est dans le jeu depuis la 0.16, dans `sources/commun/eau.js`, écrite pour le moteur actuel (Three.js r159, WebGL 2) : l'essai donnait la même image avec ou sans WebGPU, et le jeu garde ainsi nuit, météo et vrais récifs sans tout réécrire. Le passage du reste à WebGPU n'est pas décidé.

Coût, sans carte graphique, une image de 960 x 540 : navigation libre 470 ms avant, 899 après ; Grande traversée 548 avant, 688 après. Ces durées ne valent que pour comparer. Fluidité sur de vrais appareils : non mesurée. Différence avec l'essai : la coque et les plages ne se voient pas à travers l'eau.
