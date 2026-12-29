# Calculs en Rust

Portage à l'identique de `sources/physique/*.js` et de la partie calcul de `sources/meteo/vagues.js`. Aucune dépendance, aucun réglage nouveau.

- `src/vagues.rs`, `src/physique.rs` : les calculs. `src/lib.rs` : les fonctions vues par la page.
- `sh rust/construire.sh` : compile et écrit `sources/physique/physique_wasm.js` (base64). À refaire après chaque changement dans `src/`.
- `cd rust && cargo test --release` : essais sans navigateur, dont 18 traversées enregistrées avec le JavaScript.
- `node rust/comparer.js` : JavaScript contre Rust, 720 traversées de 5 minutes (environ 1 min 15). Avec `reference`, réécrit `tests/reference.csv`.

## Échange avec la page

`sources/physique/rust.js` donne `PHYSIQUE.pas`, `pasPahi`, `pasHolo` (s, dt) et `meilleurReglage`, `reglagePahi`, `reglageHolo` (va, beta) : mêmes arguments et mêmes résultats que le JavaScript. À chaque pas, il copie l'état et la mer dans la mémoire du module, fait un seul appel, puis relit l'état. L'ordre des nombres est celui de `Etat`, `Mesures` et `Mer`.

`MER.air` reste une fonction JavaScript : l'adaptateur la lit aux cinq points dont la physique a besoin (quatre sous la coque, un au centre). Résultat inchangé.

Si WebAssembly manque, le JavaScript d'origine prend le relais. Si le navigateur refuse la compilation immédiate, le JavaScript tourne en attendant le module.

Un réglage changé d'un côté doit l'être de l'autre tant que les deux versions existent.
