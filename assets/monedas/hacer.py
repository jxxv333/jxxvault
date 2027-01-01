"""Esculpe los relieves de las monedas y los deja en img/rel/<motivo>.webp.
   python hacer.py ../../img/rel            # los 19, cuatro a la vez (unos 3 min)
   python hacer.py ../../img/rel krug maple  # solo esos
"""
import os, sys, tempfile
os.environ.setdefault("OMP_NUM_THREADS", "1")
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
from motivos import *; import motivos

TODOS = "krug maple phil kang buff eagle bicef de fr panda kook koala arca lunar pes eur brit lib sov".split()

def hace(a):
    dest, n = a; f = os.path.join(tempfile.gettempdir(), "rel-" + n + ".png")
    guarda(getattr(motivos, n)(), f); Image.open(f).save(os.path.join(dest, n + ".webp"), quality=80, method=6); os.remove(f); return n

if __name__ == "__main__":
    dest = sys.argv[1]; os.makedirs(dest, exist_ok=True)
    with ProcessPoolExecutor(4) as p:
        for n in p.map(hace, [(dest, n) for n in sys.argv[2:] or TODOS]): print(n)
