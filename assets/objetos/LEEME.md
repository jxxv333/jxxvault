# Los objetos de la app

Los dibujos de `img/` (caja fuerte, cartera y estuche) son modelos hechos con
código y dibujados con Blender (Cycles), todos con la misma luz y los mismos materiales: petróleo `#0F5560`, latón `#DDAA45` y marfil `#F2ECDF`.

    pip install bpy pillow numpy          # Python 3.11, en un entorno aparte
    ESC=88 xargs -L1 python < lista.txt   # dibuja los 60 PNG en esta carpeta (unos 20 min; no se suben)
    python pasa.py ../../img              # recorta, suaviza la sombra y los pasa a WebP

`com.py`, `obj.py` y `base.py`: luz, materiales y piezas comunes. `cofre.py`: la caja fuerte por capas (cuerpo, lo de dentro y 14 fotogramas de la
puerta). `ico.py`: los iconos de Activos. `estuche.py`: el estuche de oro y plata (abierto, para `border-image`, y cerrado). `otros.py`: lo demás. `vacas.py`: la tumbona de «Sin trabajar» y las
cifras de latón de «Tu año» (necesitan `Fig800.ttf`: Figtree a 800, sacada de `@fontsource-variable/figtree` con `fontTools.varLib.instancer`). La letra de los billetes es IBM Plex Sans 600 (`Plex600_2.ttf`, de
`@fontsource/ibm-plex-sans`, que no va en el repo).

Desde la versión 43 la app ya no usa la pinza, la hucha, el sobre, el taco, las monedas sueltas, la tumbona, las cifras de latón ni los iconos de Activos:
sus dibujos salieron de `img/` y aquí queda solo cómo se hacían (`ico.py`, `otros.py`, `vacas.py`). Al ejecutar `pasa.py`, no volver a subirlos.
