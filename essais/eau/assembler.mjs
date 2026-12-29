// npm ci && node assembler.mjs : écrit Essai_eau.html, un seul fichier, à partir des sources du jeu et du nouveau moteur.
import { build } from 'esbuild'; import { readFileSync as lire, writeFileSync } from 'node:fs';
const J = new URL('../../sources/', import.meta.url), ici = n => new URL(n, import.meta.url), F = ['commun/three.min', 'commun/modele', 'physique/inertie', 'physique/simulation', 'physique/simulation_pahi', 'physique/simulation_holopuni', 'physique/physique_wasm', 'physique/rust', 'meteo/vagues', 'commun/monde', 'commun/pirogue'];
const r = await build({ entryPoints: [ici('essai.js').pathname], bundle: true, minify: true, format: 'iife', target: 'es2022', write: false, legalComments: 'inline' });
const s = [...F.map(f => lire(new URL(f + '.js', J), 'utf8')), r.outputFiles[0].text.replaceAll('</script', '<\\/script')].map(t => `<script>${t}</script>`).join('\n');
writeFileSync(ici('Essai_eau.html'), lire(ici('page.html'), 'utf8').replace('<!--SOURCES-->', () => s)); console.log('Essai_eau.html', (s.length / 1e6).toFixed(2), 'Mo, dont moteur neuf', (r.outputFiles[0].text.length / 1e6).toFixed(2));
