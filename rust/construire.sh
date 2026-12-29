#!/bin/sh
# Compile la physique et l'écrit en base64 pour le jeu : sh rust/construire.sh   (une fois : rustup target add wasm32-unknown-unknown)
set -e
cd "$(dirname "$0")"
cargo build --release --target wasm32-unknown-unknown
{ printf '\n// Produit par rust/construire.sh depuis rust/src/. Ne pas modifier à la main.\nconst PHYSIQUE_WASM = "'; base64 -w0 target/wasm32-unknown-unknown/release/camakau.wasm; printf '";\n'; } > ../sources/physique/physique_wasm.js
wc -c target/wasm32-unknown-unknown/release/camakau.wasm ../sources/physique/physique_wasm.js
