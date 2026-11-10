# Jxxvault: notas para trabajar en el proyecto

## Plan

- **Ahora:** app Android (.apk) hecha con **Capacitor**, con todos los archivos de la web **dentro** de la APK. El código vive en **Bitbucket** (`jxxv/jxxvault`, privado). Bitbucket Pipelines no se pudo activar, así que **la APK la compila Claude en la sesión** y se la manda a la persona por el chat (`jxxvault-N.apk`). *Downloads* de Bitbucket no sirve: el plan gratuito no deja subir ni descargar archivos (error 402 desde noviembre de 2026). `bitbucket-pipelines.yml` sigue listo por si algún día se activa.
- **La web (PWA)** sigue funcionando con el mismo `index.html` (abierto en un navegador, sin Capacitor). Ya no hay GitHub Pages ni robots de GitHub Actions: en la web, los ETFs europeos y los gráficos de acciones solo tienen los datos que haya en `data/`.

Si algo nuevo choca con estas reglas, se avisa antes de hacerlo.

## Reglas para cada cambio

1. **Todo autocontenido.** La app es `index.html` (más `manifest.json`, `sw.js` e iconos). Nada se carga de un CDN: ni librerías, ni fuentes, ni hojas de estilo. Si hace falta una librería, se copia dentro del proyecto (como `capacitor.js`, que sale de `node_modules`).
2. **Rutas relativas.** Nada de rutas que empiecen por `/` ni que supongan un dominio concreto.
3. **Los datos solo en el dispositivo.** Todo lo personal se guarda cifrado en el almacenamiento local. Nunca un servidor propio ni datos personales en el repo.
4. **Red solo para precios y datos públicos.** Cada servicio externo se llama desde una única función: CoinGecko (`load()`, `coinHist()`), Finnhub (`fhGet()`), Yahoo (`yahooGet()`, solo en la APK) y logos (`logoUrls()`: Parqet, Financial Modeling Prep y el logo de Finnhub, por ese orden).
5. **Guardar archivos con una sola función: `saveFile()`.** En la web descarga; en la APK escribe en la caché y abre «Compartir». Acepta texto o un `Blob` (las fotos de tickets).
6. **La contraseña siempre sirve para entrar** (y para ver los importes). La huella es un extra: en la web, WebAuthn (modos `prf` y `gate`); en la APK, el complemento NativeBiometric (modo `native`).
7. **Enlaces externos.** Los `target="_blank"` se abren en el navegador del sistema en la APK (lo hace un manejador de clics al final del script).
8. **`sw.js` es solo para la web.** En la APK no se registra ni se copia.
9. **Pensado para el móvil.** Respetar los márgenes seguros con `env(safe-area-inset-*)` (en la APK los rellena Capacitor, `SystemBars.insetsHandling: "css"`). La cabecera fija (`.top`) se mete bajo la barra de estado y la cubre, para que al desplazar no se monte encima. **Nada puede salirse por los lados:** si algo es más ancho que la pantalla, Android agranda la pantalla «virtual» y la cabecera y la barra de abajo se descolocan (y salen barras de desplazamiento); `html{overflow-x:hidden}` y `body{overflow-x:clip}` lo recortan y los velos y fondos decorativos se dibujan dentro de la pantalla. La APK no muestra barras de desplazamiento (`MainActivity`). Las hojas y diálogos se cierran con el botón «atrás» de Android (listener `backButton` al final del script).
10. **La copia de seguridad es el puente.** Para pasar de la web a la APK (o a otro móvil) se exporta la copia y se importa. El formato debe seguir siendo compatible con versiones anteriores: se puede añadir campos, nunca romper los que hay.
11. **No cambiar el `appId` (`com.jxxv.jxxvault`) ni la firma (`firma/jxxvault.p12`).** Si cambian, Android no deja instalar la nueva versión encima y habría que desinstalar, que borra los datos.

## Cómo está montada la APK

- `NATIVE` (al principio del script) dice si la app corre dentro de la APK; `plugin(nombre)` da el complemento nativo o `null` en la web.
- `scripts/web.mjs` prepara `www/` (lo que va dentro de la APK): copia la app sin `sw.js`, añade `capacitor.js` y registra los complementos `App`, `Filesystem`, `Share` y `NativeBiometric`. El `index.html` del repo no se toca.
- **Datos de Yahoo en la APK:** `yahooEU()` (precios de los ETFs europeos, como `data/precios.json`), `yahooHist()` (S&P 500 y euro a 10 años y composición de los índices, como `data/historico.json`; se guarda un día en `localStorage` porque es público) y `yahooStock()` (histórico de cada posición, como la antigua rama `datos`). Todo pasa por `yahooGet()` con `CapacitorHttp` (HTTP nativo, sin CORS). Yahoo rechaza los user-agent de navegador completos: se usa `Mozilla/5.0`. La composición de los fondos necesita cookie y «crumb» (`yahooAuth()`).
- **Acciones de EE. UU. en la APK sin clave de Finnhub:** `usSrc()` devuelve `"fh"` (Finnhub, si hay clave), `"yh"` (Yahoo, en la APK) o `""`. Con Yahoo: cotizaciones de todas las posiciones en una llamada (`yahooQuotes()`, `/v7/finance/quote`), buscador (`/v1/finance/search`) y nombre, tipo y sector (`quoteSummary` con `assetProfile`; `sectorOf()` entiende los sectores de Yahoo). La clave de Finnhub es opcional en la APK.
- **En la web** se siguen usando `repoFetch()` (`data/*.json`) y la rama `datos`; ya no se actualizan, porque los robots de `.github/workflows` eran de GitHub Actions.
- **Huella nativa:** se guarda un secreto en el almacén seguro de Android con `accessControl` biométrico; solo sale tras verificar la huella y con él se cifra una copia de la clave de datos (`REC.b`, modo `native`).
- **Versión:** `android/app/build.gradle` usa `BITBUCKET_BUILD_NUMBER` como `versionCode` y `scripts/web.mjs` la escribe en `#appVer`. Al compilar a mano hay que pasar el siguiente número (mira el último `versionCode` en el historial: la versión 22, de noviembre de 2026, unificó el formato de las tarjetas y quitó el desplazamiento lateral; del 14 se saltó al 20 a petición). Nunca repetir ni bajar el número.
- **Firma:** `firma/jxxvault.p12`, con la contraseña en la variable segura de Pipelines `JXX_KEYSTORE_PASSWORD`. Sin ella, el pipeline falla a propósito.

## Datos que guarda la app (todo en `state`, cifrado, y en la copia de seguridad)

Campos añadidos con el tiempo (las copias antiguas siguen funcionando porque todos son opcionales):
- `banks`: cuentas de Efectivo `{id, name, amount, cur}`; `q.fiat`/`fiatCur` guardan la suma para versiones anteriores.
- En cada gasto: `n` (nombre que le pone la persona; `desc` es el del extracto y sirve para reconocer el comercio), `my` (su parte del importe, si pagó también por otros) `t: "MANUAL"` para los apuntados a mano (id `m…`) y `tk`: ids de sus fotos de tickets (máx. 10; ver «Fotos de tickets»).
- `gBud`: presupuesto mensual por categoría, en euros.
- `gLim`: límite de gasto mensual general (euros, 0 = sin límite) y `gLimM`: límite de un mes concreto (`{"2026-11": 800}`), que manda sobre el general. La barra de Gastos se mide contra `gLimFor(mes)`; lo pasado a Revolut solo se muestra como un dato.
- En cada categoría de gastos (`gCats`): `i`, la clave de su icono (`GICONS`). Sin `i`, `gIcon()` usa el de la categoría por defecto o lo adivina por el nombre (`GGUESS`).
- `flows`: aportaciones a inversión y ahorro `{id, d, c, v, n, src, s}`; `c` es el destino (`stock`, `etf`, `gold`, `silver`, `btc`, `fiat`, `otro`), `v` en euros (+ metes, − sacas), `src` `"cartera"` (la app preguntó al cambiar una cantidad en Cartera, `askFlow()`) o `"manual"`. Las compras y ventas del extracto de Revolut no se guardan aquí: se calculan con `txFlows()`; al importar el extracto se borran las de Cartera con símbolo en esas fechas para no contarlas dos veces.
- `mOrder`: orden de las tarjetas de Mi mes (`mes`, `inv`, `gastos`); se cambia manteniendo pulsada la cabecera de la tarjeta (`wireMCards()`, que usa `wireReorder()` con un asa).
- `fold`: tarjetas minimizadas (`{clave: true}`; la clave es el `id` de la tarjeta o su título). Lo gestiona `foldAll()`: toda `.card` con `.card-h` o un `<h2>` al principio se puede minimizar tocando el título o la flecha, y `.fsum` es el resumen que se ve al minimizarla.
- `target`: reparto objetivo en % por tipo de activo (suma 100; sin la fianza).
- `theme`: tema del fondo (ver «Temas»).

## Fotos de tickets

- Cada gasto puede llevar fotos (ficha del gasto y «Apuntar un gasto»: botones **Foto**, que abre la cámara con `capture`, y **Galería**). `tkPut()` las reduce a 1600 px (JPEG) más una miniatura de 240 px y las guarda **cifradas con la clave de datos** (AES-GCM, el id como dato adicional) en IndexedDB `jxxvault-tickets`; en `state` solo van los ids (`g.tk`). En localStorage no cabrían.
- Con los importes ocultos, las miniaturas salen difuminadas: tocarlas pide la huella o la contraseña (`revealAmounts(después)`) y abre el visor. El visor (`#tkv`, `tkView()`) va después de `#sheet` en el HTML para que «atrás» lo cierre antes que la ficha; «Guardar» usa `saveFile()` y «Borrar» quita la foto.
- Las fotos se borran al borrar la foto, el gasto a mano o al cancelar un gasto nuevo. Al importar una copia se sustituyen todas (`tkImport()`).
- En la APK, la cámara deja una copia sin cifrar en `Android/data/…/files/Pictures` (`JPEG_*.jpg`): `tkCleanTmp()` la borra tras cada foto y al entrar (y entonces también los `ticket-*.jpg` compartidos de la caché). Para que «Foto» abra la cámara en Android 11+ el manifiesto declara el intent `IMAGE_CAPTURE` en `<queries>`; no hace falta el permiso `CAMERA`.
- **Copia de seguridad:** con la casilla «Incluir las fotos de los tickets», el archivo lleva `tickets: {id: {f, t}}` (JPEG en base64) junto a `data`. Las copias sin ese campo siguen valiendo: los gastos se quedan sin fotos.

## Temas

- Galería «Temas» (`openThemes()`, diálogo `#thv`, después de `#tkv` para que «atrás» la cierre primero): se abre tocando el logo de la cabecera o desde Evolución → Apariencia. Cada tema es una vista previa con el fondo de verdad y un esqueleto de la pantalla.
- Temas (`THEMES`): **Líneas** (el de por defecto: la app está pensada para él), **Dinámico** (`aura`, los colores según tus datos), y además (Líneas son curvas de nivel en un `canvas` que se deforman: `linesDraw()`, a unos 30 fps, solo mientras se ve y no si lo tapa una ventana a pantalla completa), **Brillo**, **Mínimo**, **Oro**, **Seda** y **Carbono** (CSS en `.aura[data-th]`, con capas `.fx`). Con «reducir movimiento» no se mueven.
- **Fondo de pantalla** (`body.wall`, todos menos el Dinámico): el fondo ocupa toda la pantalla y se ve también donde no hay tarjetas; la app pasa a oscuro aunque el móvil esté en claro; velo oscuro detrás de las cifras del escenario; tarjetas casi opacas; y **nada de `backdrop-filter`** (con el fondo animado se recalcularía en cada fotograma). El Dinámico mantiene la banda de color con borde redondeado y el modo claro.
- Se guarda en `state.theme` (va en la copia de seguridad) y en `localStorage` (`jxxvault.tema`), porque la pantalla de acceso lo usa antes de abrir los datos; no es un dato personal. `themeApply()` lo pone en todas las `.aura`.

## Al abrir la app

`start()` abre siempre **Mi mes** en el mes actual y con los **importes ocultos** (`state.priv=true`). Ocultarlos con el ojo no pide nada; para verlos, `revealAmounts()` pide la huella (nativa: `verifyIdentity`; web: WebAuthn) y, si no hay huella o falla, la contraseña (`checkPw()`).

## Pestaña «Mi mes» (id `tab-gastos`)

Arriba, el escenario: con límite, «Te quedan» (o «Te has pasado») con la barra y el estado («Vas bien», «Vigila»…); sin límite, lo gastado. Lo gastado del mes va también a la derecha del título de la tarjeta Gastos (`#gTotal`). Sin textos de relleno: los recuadros solo llevan el importe y el % de los ingresos. La lista de gastos va de mayor a menor importe (el día va en cada fila). Tocar una categoría en «Por categoría» despliega sus gastos debajo de ella (`gOpenCat`), en un panel compacto con el color de la categoría, una línea por gasto y los 6 primeros con «Ver los N» (`gOpenAll`); la lista de abajo nunca se filtra por categoría (solo enseña, si se pide, lo que «no cuenta como gasto»). «Dónde más gastas» se quitó a petición. «Tu mes» (`renderMes()`): ingresos del mes (pestaña Ingresos) repartidos en **Gastado** (`--spend`, se va), **Invertido** (`--save`, sigue siendo tuyo: `monthFlows()`) y **Sin asignar**. Debajo, «Inversión y ahorro» (`renderFlows()`) y después los gastos. La barra del límite cambia de color con `limColor()`: verde, amarillo (60 %), naranja `--near` (85 %) y rojo (más del 100 %). Gasto e inversión no se mezclan nunca: los gastos de Revolut son gasto; lo que entra en Cartera es inversión o ahorro.

**Extracto de Revolut** (`parseCuenta()`): se ignoran los movimientos cancelados, revertidos o fallidos. De las huchas (columna *Product* «Savings», pockets) solo cuentan los **pagos con tarjeta y sus devoluciones** (se puede pagar con el dinero de una hucha); los traspasos entre la cuenta y las huchas no son gasto (en la cuenta los marca `OWN` como «no cuenta»). El id de cada movimiento es fecha de inicio|concepto|importe, así que volver a importar el mismo extracto solo añade lo que falte.

## Estilo visual y textos

- **Tipografía:** IBM Plex Sans («Plex») para todo el texto, con solo cinco tamaños (`--fs-xs` 11,5, `--fs-sm` 12,5, `--fs-base` 13,5, `--fs-md` 15, `--fs-lg` 17), `--fs-h` (19) para los títulos de tarjeta y `--fs-title` (28) para el título de Análisis y Evolución sobre el aura. La serifa («Ledger», Instrument Serif) es **solo para las cifras grandes** (patrimonio, gastado, ingresos, lo invertido, el precio en las fichas). No usar tamaños en px sueltos para texto: siempre las variables. Los títulos (`h2`) van en Plex, nunca en serifa.
- **Logo y marca:** «J••»: la J de **DM Serif Display** (su trazado, sacado con fontTools) y dos puntos **dorados**, los que tapan las cifras (•••• €). Es el símbolo `i-vault`: la J usa `currentColor` y los puntos `--jdot` (dorado en la cabecera y en el acceso). El nombre, «Jxxvault», va en la misma serifa («Brand», `--brand`), solo en la cabecera (`.brand`, que abre los Temas) y en la pantalla de acceso (`.wordmark`). La fuente está recortada a las letras de «Jxxvault» (licencia OFL; el aviso va junto a su `@font-face`): si hiciera falta otra letra, recortarla de nuevo desde `@fontsource/dm-serif-display` con `pyftsubset`. Icono de la app: el logo sobre un solo color, tinta `#0B0C10`.
- **Diseño (inspirado en Revolut):** arriba de cada pestaña hay un **aura** (`#aura`): fondo oscuro con tres manchas de color que se mueven despacio y acaba en un borde redondeado justo debajo del **escenario** (`.stage`), donde va en blanco la cifra principal, el selector de mes (`.mpill`) y los **botones redondos** de acción (`.acts`; los de `data-act` se reparten en un único manejador). Los colores dependen de los datos: `auraSet()` usa `AURAS` y `auraKey` (Mi mes según el límite: `ok`, `mid`, `near`, `over`, o `calm` sin límite; Cartera según el día: `up`, `down`, `flat`; el resto, uno por pestaña) y ajusta la altura del aura al escenario. La cabecera es transparente sobre el aura y se vuelve opaca al desplazar (`body.scrolled`); en la APK, `sysBars()` pone a juego los iconos de la barra de estado (`SystemBars.setStyle`). Tarjetas de 24 px de radio, sin bordes de color: las de Mi mes llevan un tinte suave arriba y un punto de color en el título (`.sech`). Botones en forma de píldora; iconos de categorías y logos, redondos. Con «reducir movimiento» el aura no se mueve.
- **Formato de tarjeta (igual en todas las pestañas):** cabecera = [punto de color, solo en Mi mes] título · cifra (`.hv`; `.hv.s` para un dato pequeño como «6 gastos») · flecha para plegar. **Nada de botones en la cabecera:** las acciones van abajo, en `.cfoot`, como píldoras `.btn` (con icono si lo hay). Superficies lisas, **sin degradados ni bordes de color**: el color va solo en el punto del título, en las cifras y en las barras. Las subsecciones (Por categoría, Gastos fijos, Todos los gastos) son tarjetas interiores con el mismo formato; las listas dentro de una tarjeta llegan hasta el borde. En Cartera, la línea de estado («En directo · Actualizar») va al pie de la tarjeta del gráfico y los activos en la tarjeta «Activos».
- **Textos:** cortos y directos. Una frase si basta; sin explicar lo que ya se ve en pantalla. Las instrucciones paso a paso van plegadas (`<details class="how">`). Los mensajes de error dicen qué hacer, en una línea.

## Iconos

Los iconos de categorías son de [Lucide](https://lucide.dev) (licencia ISC; el aviso va junto a los `<symbol id="gi-…">` al principio de `index.html`). Para añadir uno: copiar su SVG del paquete `lucide-static` como `<symbol>` con el mismo envoltorio `<g …>` y añadirlo a `GICONS`.

## Compilar

- **En Bitbucket:** `bitbucket-pipelines.yml`. Se lanza solo al cambiar la app en `main` (no con cambios de documentación) y a mano con el pipeline personalizado `apk`. La APK queda en la pestaña *Artifacts* y, si existe `BB_DOWNLOADS_TOKEN`, en *Downloads*.
- **En local (lo habitual):** Node 22+, JDK 21 y Android SDK 36 (`ANDROID_HOME`). `npm ci`, y luego `BITBUCKET_BUILD_NUMBER=<siguiente> JXX_KEYSTORE_PASSWORD=… npm run apk`. La contraseña de firma la guarda la persona; pídesela de forma segura, nunca en el chat. La APK sale en `android/app/build/outputs/apk/release/` y se manda por el chat como `jxxvault-N.apk`.
- Tras cambiar `capacitor.config.json` o los complementos: `npm run sync`.
- Iconos: los dibujos originales son `assets/icono.svg` (icono completo, rejilla de 108: el logo sobre tinta lisa) y `assets/logo.svg` (solo el logo, en blanco). De ellos salen los PNG `assets/icon-only.png`, `icon-foreground.png` (iguales, 512 px), `icon-background.png` (tinta lisa), `splash.png`/`splash-dark.png` (2732 px: fondo liso #0B0C10, logo y «Jxxvault» en DM Serif Display; sin degradados, que en PNG pesan muchísimo) y los de la web `icon-192.png`/`icon-512.png`. Después, `npx @capacitor/assets@4.0.0 generate --android --assetPath assets` crea los de Android en `android/app/src/main/res`.

## Probar sin móvil

La lógica nativa se puede probar en Chromium (Playwright) cargando `www/index.html` con un `window.Capacitor` simulado (`androidBridge`, `PluginHeaders`, `nativePromise`) que implemente `CapacitorHttp.get` haciendo la petición de verdad. `confirm()`, los selectores de archivo, `localStorage`, IndexedDB y `DecompressionStream` funcionan en el WebView de Capacitor.
