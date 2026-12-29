"""Sépare une version livrée en sources par domaine. Usage unique : python3 outils/separer.py versions/Camakau_0.15.html"""
import re, sys, pathlib
R = pathlib.Path(__file__).resolve().parent.parent
NOMS = """commun/three.min commun/modele commun/modele_pahi commun/modele_holopuni physique/inertie physique/simulation physique/simulation_pahi
physique/simulation_holopuni carte/position carte/carte_donnees carte/lagons_donnees carte/passes_courants carte/passes_carte meteo/vagues meteo/meteo
meteo/phenomenes commun/monde carte/fare carte/monde_reel meteo/iles_meteo carte/carte_ecran meteo/ciel etoiles/etoiles_donnees etoiles/astres
etoiles/nuit etoiles/traversee commun/pirogue commun/pahi commun/holopuni commun/jeu""".split()
t = open(sys.argv[1], encoding='utf-8', newline='').read()
it = iter(NOMS)
def un(m):
    n = next(it); f = R / 'sources' / (n + '.js'); f.parent.mkdir(parents=True, exist_ok=True)
    f.write_text(m[1], encoding='utf-8', newline=''); return f'<script>@@{n}.js@@</script>'
page = re.sub(r'<script>(.*?)</script>', un, t, flags=re.S)
assert next(it, None) is None
(R / 'sources/page.html').write_text(page, encoding='utf-8', newline='')
