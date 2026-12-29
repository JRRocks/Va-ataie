# Essai : eau en WebGPU

`Essai_eau.html` s'ouvre d'un double-clic, sans connexion. Même pirogue, même mer et même physique que le jeu ; on passe de l'eau actuelle (Three.js r159, WebGL 2) à la nouvelle (Three.js 0.187, shaders TSL, WebGPU, repli WebGL 2). Le jeu n'est pas touché.

- `eau.js` : l'eau (grandes vagues de `MER`, petites vagues par deux carreaux de 40 ondes, reflet plan, fond, corail, absorption, écume).
- `scene.js` : copie du décor et de la pirogue de `sources/commun/` vers le nouveau moteur.
- `essai.js`, `page.html` : la page d'essai. Adresse : `?eau=actuelle|nouvelle&lieu=lagon|large&vent=3|6|9`, `&gl=1` pour le repli.
- Reconstruire : `npm ci && node assembler.mjs`.

Limites : vérifié seulement avec un rendu logiciel, donc fluidité inconnue sur de vrais appareils. Le fond du lagon est inventé pour l'essai. Nuit, météo, vrais récifs, passes et ombres de grain ne sont pas repris. Les deux Three.js sont embarqués le temps de comparer.
