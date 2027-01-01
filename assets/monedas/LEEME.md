# Los relieves de las monedas

El dibujo de cada modelo de moneda (`img/rel/*.webp`) está esculpido con código: `talla.py` tiene las herramientas (ramas, bolas, planchas, hojas,
trazos, pelo) y `motivos.py`, un motivo por función (`krug`: la gacela del Krugerrand; `maple`: la hoja; `phil`: la orquesta…). Son dibujos propios
del motivo de cada moneda, no una copia exacta de su cuño. Las leyendas, el año y el valor los escribe la app (`letras()` en `src/js/05d-relieve.js`).

Cada archivo son cuatro cuadros en gris, uno al lado del otro: la pendiente a lo ancho, la pendiente a lo alto, la altura y la sombra de los huecos.
La app los ilumina con WebGL, así que la misma imagen sirve en oro y en plata, de frente o girada.

    pip install pillow numpy scipy        # Python 3.11, en un entorno aparte
    python hacer.py ../../img/rel         # todos; o solo algunos: python hacer.py ../../img/rel krug maple
