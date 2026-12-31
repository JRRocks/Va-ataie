# Côte fine : Tahiti, Moorea, Bora Bora

Fabrique `sources/carte/tahiti_fin.js`, `moorea_fin.js` et `bora_bora_fin.js` : ligne de côte, récif, écume, clarté et couleur, une case tous les 10 m.

Source : Sentinel-2 L2A (données Copernicus Sentinel modifiées), dépôt public `sentinel-cogs`, sans compte. Médiane de 14 passages par île, choisis pour leur côte sans nuage : 2021 à 2025 pour Tahiti (tuile 6KTF), 2021 à 2026 pour Moorea (5KRA) et Bora Bora (5KPB).

L'île se choisit par la variable `ILE` (`export ILE="Bora Bora"`, défaut Tahiti). Dans un dossier de travail vide par île (jusqu'à 5 Go), avec Python et `rasterio numpy scipy scikit-image pillow` :

1. `node .../0_exporter.js` puis `python .../1_lister.py`, `2_choisir.py`, `3_telecharger.py`
2. `4_mediane.py B02 B03`, puis `4_mediane.py B04 B08`
3. `5_projeter.py`, `6_classer.py`, `7_ecrire.py`, `8_verifier_passes.py`

Pour une autre île : ajouter une ligne dans `ILES` (`grille.py`), le script dans `page.html` et l'île dans la liste `fines` de `monde_reel.js`.

`platier=True` (Moorea, Bora Bora) : le platier découvert derrière les vagues est classé récif et non terre. Pas appliqué à Tahiti, livrée sans.

Limites : la profondeur est déduite de la couleur, pas mesurée. Récif : fond sombre ou à fleur d'eau, vu du ciel.
