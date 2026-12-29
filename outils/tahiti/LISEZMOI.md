# Côte fine de Tahiti

Fabrique `sources/carte/tahiti_fin.js` : ligne de côte, récif, écume, clarté et couleur, une case tous les 10 m.

Source : Sentinel-2 L2A (données Copernicus Sentinel modifiées), dépôt public `sentinel-cogs`, tuile 6KTF, sans compte. Médiane de 14 passages de 2021 à 2025, choisis pour leur côte sans nuage.

Dans un dossier de travail vide (environ 5 Go), avec Python et `rasterio numpy scipy scikit-image pillow` :

1. `node .../0_exporter.js` puis `python .../1_lister.py TF`, `2_choisir.py`, `3_telecharger.py`
2. `4_mediane.py B02 B03`, puis `4_mediane.py B04 B08`
3. `5_projeter.py`, `6_classer.py`, `7_ecrire.py`, `8_verifier_passes.py`

Pour une autre île : changer la tuile, la fenêtre et les origines dans `grille.py`, et le nom dans les scripts.

Limites : la profondeur est déduite de la couleur, pas mesurée. Récif : fond sombre ou à fleur d'eau, vu du ciel.
