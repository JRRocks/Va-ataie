"""Assemble le jeu en un seul fichier : python3 outils/assembler.py [sortie.html]   (par défaut : Camakau_jeu.html)"""
import re, sys, pathlib
R = pathlib.Path(__file__).resolve().parent.parent
lire = lambda f: open(f, encoding='utf-8', newline='').read()
page = re.sub(r'@@([\w./]+\.js)@@', lambda m: lire(R / 'sources' / m[1]), lire(R / 'sources/page.html'))
s = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else R / 'Camakau_jeu.html'
s.write_text(page, encoding='utf-8', newline=''); print(s, len(page))
