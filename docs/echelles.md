# Échelle des îles : trois voies comparées

**Essai en cours : les trois voies sont jouables** en Grande traversée (menu, « Taille des îles »), à côté de l'échelle d'aujourd'hui, qui reste le choix par défaut jusqu'à la décision de l'utilisateur. Code : `sources/carte/echelle.js`. L'étape 3 (détail de près) et l'étape 4 (allègement) ne sont pas faites.

Limites connues de l'essai : houle et abri des vagues calculés comme au 1/10 ; côte à facettes de 60 m ; en A, pendant que l'île grandit, l'eau et la terre dessinées sont décalées de la vraie position (nul à moins de 200 m) ; grandes profondeurs peu précises en B, et en C près des côtes ; phénomènes et navigation libre gardent l'échelle d'origine.

L'analyse qui suit a été faite avant l'essai. Chiffres : `node outils/echelles.js`, qui utilise le vrai moteur météo et les vraies îles. Poids et images : mesurés à part dans Chromium, sans carte graphique ni vrai téléphone.

## En bref

**Conseil : la voie C.** Les calculs gardent la vraie position et la vraie taille. Seul le dessin est réduit au loin, autour de l'œil du joueur, puis passe à 1/1 avant la côte. La traversée est accélérée en continu selon la distance à la terre.

| | Aujourd'hui | A. taille dynamique | B. tout à 1/1 | **C. les deux** |
|---|---|---|---|---|
| Illusion au loin | bonne | mauvaise si l'île grossit sur place | bonne | bonne |
| Près de la côte | île 10 fois trop petite pour la pirogue | juste à la fin | juste | juste |
| Tahiti-Rangiroa | 28 min | comme aujourd'hui | 30 min, accélération jusqu'à 50 | 30 min |
| Passe de 1 km | 25 s | environ 4 min | environ 4 min | environ 4 min |
| Météo | fiable | fausse si elle lit la taille dessinée | fiable après adaptation | fiable |
| Affichage lointain | sans souci | sans souci | imprécis au-delà de 9 km | sans souci |
| Poids | 7,5 Mo | pareil | pareil | pareil, puis environ 1,3 Mo de moins possible |

## 1. L'illusion

**Une réduction faite autour de l'œil ne se voit pas.** Une île dix fois plus petite et dix fois plus proche donne la même image. C'est pour cela que l'île au 1/10 d'aujourd'hui a déjà la bonne taille à l'horizon.

![Moorea à 10 km (haut) et 3 km (bas) : à gauche dessinée à 1/10, à droite à 1/1](images/echelles_moorea.jpg)

Essai dans le vrai jeu : à gauche 1/10, à droite 1/1. Le relief et la côte se superposent. Ce qui change, ce sont les nuages : laissés au 1/10, ils passent devant la montagne. **Nuages, pluie, arbres et brume doivent donc suivre la même échelle que l'île.**

**L'île qui grossit sur place (voie A simple) ne marche pas.** Moorea a environ 6,5 km de rayon. Si elle passe de 1/10 à 1/1 entre 10 et 1 km de la côte sans que la distance change, elle avale la pirogue dès 8 km : rayon dessiné 1 950 m, pirogue à 1 450 m du centre. Il faut étirer la distance en même temps, et on arrive à la voie C.

**Courbure de la Terre** (œil à 3 m, réfraction comprise) :

| Distance à Moorea | Hauteur vue en vrai | Dans le jeu | Écart à l'écran |
|---|---|---|---|
| 60 km | 0,83° | 1,04° | 3 pixels |
| 20 km | 2,55° | 2,61° | moins de 1 |
| 10 km | 4,17° | 4,19° | moins de 1 |

- Limite théorique où le sommet apparaît : Tahiti 188 km, Moorea 140 km, Bora Bora 110 km, atoll et ses cocotiers 21 km. En pratique, brume et nuages cachent souvent avant.
- Enfoncer un peu les îles lointaines suffit pour la courbure. Surtout utile aux atolls, qui doivent surgir tard.
- Défaut restant : la ligne d'eau d'une côte réduite est un peu trop basse, 2 pixels à 10 km, 4 à 5 km, 11 à 2 km. Il faut donc finir le passage à 1/1 vers 2 km.
- **De nuit**, le principe est le même pour la silhouette et les feux. Aujourd'hui, l'arrivée de nuit double la hauteur de l'île pour qu'on la voie. Pas essayé.

## 2. Le jeu

Durées à 4 m/s (8 nœuds), de 200 m d'une côte à 200 m de l'autre. La vitesse réelle varie avec le vent et la route.

| Trajet, côte à côte | En vrai | Aujourd'hui | B ou C, jusqu'à 50 | B ou C, jusqu'à 100 |
|---|---|---|---|---|
| Tahiti-Moorea, 14 km | 1 h | 4 min | 6 min | 6 min |
| Tahiti-Bora Bora, 246 km | 17 h | 24 min | 25 min | 16 min |
| Tahiti-Rangiroa, 303 km | 21 h | 28 min | 30 min | 19 min |

- **Règle d'accélération proposée** : distance à la terre ou au récif, en mètres, divisée par 200, entre 1 et 50. À 200 m, vitesse normale ; à 2 km, 10 fois ; à 10 km, 50 fois. Une côte sur le côté défile alors à environ 1° par seconde : le mouvement reste doux.
- Aujourd'hui, la pirogue va déjà 50 fois trop vite au large par rapport au réel, et encore 10 fois près des côtes.
- **Passe de 1 km** : 25 s aujourd'hui, 4 min à 1/1. **Lagon de 5 km** : 2 min aujourd'hui, 21 min à 1/1 sans aide, environ 6 min avec la règle.
- **Vitesse affichée, sillage, vagues** : ils restent ceux de la pirogue sur l'eau, comme aujourd'hui. Seule la position sur la carte avance plus vite.
- **Collisions et passes** : calculées sur la vraie position. Le dessin est à 1/1 avant 2 km, donc ce qu'on voit est ce qu'on touche.
- **Étoiles** : position et cap restent justes, car ils viennent de la vraie position. L'horloge devrait avancer au même rythme que le trajet. Aujourd'hui, le ciel tourne 30 fois plus vite, quelle que soit la vitesse.

## 3. Le poids

| Partie | Dans le fichier |
|---|---|
| Relief et côtes (`carte_donnees.js`) | 2,0 Mo |
| Lagons (`lagons_donnees.js`) | 2,9 Mo |
| Fichier complet | 7,5 Mo |

- **Retirer la carte de la navigation libre n'allège pas le fichier**, mais la mémoire si : 31 Mo au lieu de 57 après l'ouverture, plus environ 40 Mo de cartes d'îles en moins. En revanche, la page s'ouvre 0,3 s plus tard (3,3 s au lieu de 3,0) dans mon essai.
- **Passer à 1/1 ne demande pas plus de données.** Mais les données actuelles deviennent grossières de près : un point de relief tous les 60 m, un point de récif tous les 30 m. Le détail (rochers, plage, corail, bord de côte) peut être fabriqué par calcul. Une passe de 200 m fait environ 7 points : suffisant.
- **Gain mesuré** : diviser par deux la finesse de la couleur des lagons, en gardant les récifs entiers, enlève environ 1,3 Mo. L'effet à l'écran n'est pas vérifié.
- **Charger seulement en Grande traversée** : chaque île est déjà ouverte seulement quand on s'en approche (Tahiti 55 ms, Rangiroa 44 ms sur cette machine). Les sortir du fichier demanderait un second fichier à garder à côté du jeu, donc de renoncer au fichier unique.
- **Mémoire d'une grande île** : Rangiroa prend 21 Mo sur la carte graphique et 11 Mo à côté. Pareil à 1/1.
- **Précision de la carte graphique** : à 1 000 km de l'origine, une position est arrondie à 6 cm : ça tremblerait. Le jeu calcule déjà autour de la pirogue, il faut garder cela. Le vrai problème de la voie B est la profondeur : au-delà de 9 km, l'ordre des objets lointains devient imprécis (16 m à 9 km, 2 km à 100 km). La voie C l'évite pour les îles lointaines. Près d'une grande île, le fond (sommets, autre bout d'un atoll) demandera un dessin en deux passes.

## 4. La météo reste fiable

Ombre de vent de Moorea par alizé : vent restant derrière l'île, en part du vent du large. Moyenne sur 60 s, sans la brise.

| Distance réelle | Aujourd'hui | C, vraie taille | A, taille dessinée | 1/1 sans adapter le moteur |
|---|---|---|---|---|
| 2 km | 35 % | 35 % | 28 % | 69 % |
| 5 km | 31 % | 31 % | 37 % | 79 % |
| 10 km | 23 % | 23 % | 23 % | 32 % |
| 20 km | 54 % | 54 % | 54 % | 82 % |
| 40 km | 88 % | 88 % | 88 % | 100 % |

- Si la météo lit la taille dessinée, le vent change quand le dessin change : c'est faux.
- Si on agrandit tout par 10 sans toucher au moteur, l'abri est faux aussi : certaines longueurs du moteur sont écrites en mètres du 1/10.
- **Solution : garder un repère de calcul au 1/10, égal à la vraie position divisée par 10**, et en séparer le dessin. Le vent, les nuages accrochés et le courant des passes gardent alors exactement les valeurs d'aujourd'hui.
- **À corriger avec la session Météo** : la houle a déjà sa vraie longueur (120 m) autour d'îles 10 fois trop petites. Elle contourne donc trop facilement les îles aujourd'hui. Avec la vraie taille, l'ombre de houle devient plus juste, mais il faut revoir ce calcul. Les rafales et le bord des grains, dessinés sur l'eau, sont aussi à régler.
- Ce tableau vérifie la fidélité au moteur actuel, pas à des mesures faites en mer.

## 5. Conseil et coût

Faire la voie C, en quatre étapes, chacune jouable et vérifiable :

1. **Séparer** la vraie position de l'échelle dessinée (`monde_reel.js`), sans rien changer à l'écran. Petit.
2. **Dessiner autour de l'œil** : île, lagon, arbres, nuages et brume à la même échelle, à 1/1 avant 2 km, avec l'accélération continue. C'est le gros morceau. Touche Carte, Météo (`ciel.js`), `monde.js` et `jeu.js`.
3. **Détail de près** fabriqué par calcul : côte, plage, corail. Moyen, Carte seule.
4. **Allègement** des lagons, puis réglage de la houle avec la Météo. Petit à moyen.

Risques : fluidité sur téléphone, raccord entre côte et eau pendant le changement d'échelle, passes et lagons plus longs à traverser. S'arrêter après l'étape 2 pour juger sur un vrai téléphone.

À décider par l'utilisateur : accepter environ 4 min pour franchir une passe de 1 km, ou garder une petite accélération dans les passes et les lagons.
