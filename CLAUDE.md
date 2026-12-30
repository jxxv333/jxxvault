# Jxxvault: notas para trabajar en el proyecto

## Plan

- **Ahora:** app Android (.apk) hecha con **Capacitor**, con todos los archivos de la web **dentro** de la APK. El código vive en **Bitbucket** (`jxxv/jxxvault`, privado). Bitbucket Pipelines no se pudo activar, así que **la APK la compila Claude en la sesión** y se la manda a la persona por el chat (`jxxvault-N.apk`). *Downloads* de Bitbucket no sirve: el plan gratuito no deja subir ni descargar archivos (error 402 desde noviembre de 2026). `bitbucket-pipelines.yml` sigue listo por si algún día se activa.
- **La web (PWA)** sigue funcionando con el mismo `index.html` (abierto en un navegador, sin Capacitor). Ya no hay GitHub Pages ni robots de GitHub Actions: en la web, los ETFs europeos y los gráficos de acciones solo tienen los datos que haya en `data/`.

Si algo nuevo choca con estas reglas, se avisa antes de hacerlo.

## Reglas para cada cambio

1. **Todo autocontenido.** La app es `index.html` (más `manifest.json`, `sw.js` e iconos). **`index.html` se genera desde `src/`** (`npm run build`, ver «Código fuente»): se edita `src/`, nunca `index.html` a mano, y los dos se suben juntos. Nada se carga de un CDN: ni librerías, ni fuentes, ni hojas de estilo. Si hace falta una librería, se copia dentro del proyecto (como `capacitor.js`, que sale de `node_modules`).
2. **Rutas relativas.** Nada de rutas que empiecen por `/` ni que supongan un dominio concreto.
3. **Los datos solo en el dispositivo.** Todo lo personal se guarda cifrado en el almacenamiento local. Nunca un servidor propio ni datos personales en el repo.
4. **Red solo para precios y datos públicos.** Lo impone además la `Content-Security-Policy` de `src/index.html` (`connect-src`, `img-src`): un servicio nuevo hay que añadirlo ahí. Cada servicio externo se llama desde una única función: CoinGecko (`load()`, `loadSpot()`, `coinHist()`), Finnhub (`fhGet()`), Yahoo (`yahooGet()`, solo en la APK) y logos (`logoUrls()`: Parqet, Financial Modeling Prep y el logo de Finnhub, por ese orden).
5. **Guardar archivos con una sola función: `saveFile()`.** En la web descarga; en la APK escribe en la caché y abre «Compartir» (la copia de seguridad va por `CapturaPlugin.guardar()`, ver «Que no se pierda nada»). Acepta texto o un `Blob` (las fotos de tickets).
6. **La contraseña siempre sirve para entrar** (y para ver los importes). La huella es un extra: en la web, WebAuthn (modos `prf` y `gate`); en la APK, el complemento NativeBiometric (modo `native`).
7. **Enlaces externos.** Los `target="_blank"` se abren en el navegador del sistema en la APK (lo hace un manejador de clics al final del script).
8. **`sw.js` es solo para la web.** En la APK no se registra ni se copia.
9. **Pensado para el móvil.** Respetar los márgenes seguros con `env(safe-area-inset-*)` (en la APK los rellena Capacitor, `SystemBars.insetsHandling: "css"`). La cabecera fija (`.top`) se mete bajo la barra de estado y la cubre, para que al desplazar no se monte encima. **Nada puede salirse por los lados:** si algo es más ancho que la pantalla, Android agranda la pantalla «virtual» y la cabecera y la barra de abajo se descolocan (y salen barras de desplazamiento); `html{overflow-x:hidden}` y `body{overflow-x:clip}` lo recortan y los velos y fondos decorativos se dibujan dentro de la pantalla. La APK no muestra barras de desplazamiento (`MainActivity`). Las hojas y diálogos se cierran con el botón «atrás» de Android (listener `backButton` al final del script).
10. **La copia de seguridad es el puente.** Para pasar de la web a la APK (o a otro móvil) se exporta la copia y se importa. El formato debe seguir siendo compatible con versiones anteriores: se puede añadir campos, nunca romper los que hay. **Desde la versión 23 la copia va cifrada** (`backupSeal()` / `backupOpen()`): `{app, enc:1, version:6, exportedAt, gz, key:{salt,it,iv,wrap}, adm, iv, ct}`. `ct` es `{data, tickets}` en JSON, comprimido con gzip y cifrado con AES-GCM (dato adicional `jxxvault-copia-1`) con la **clave de datos**; `key` es esa clave envuelta con la contraseña (la misma envoltura del móvil, `REC.u`, PBKDF2) y `adm` envuelta con la clave del administrador (`REC.a`). Para importarla se pide la contraseña que se tenía al hacerla (o la del administrador) y los datos se vuelven a cifrar con la clave del móvil nuevo. En el archivo no va nada legible. Las copias antiguas sin cifrar (`data` a la vista) se siguen importando.
11. **No cambiar el `appId` (`com.jxxv.jxxvault`) ni la firma (certificado `5fcc024b…`, desde la versión 35).** Si cambian, Android no deja instalar la nueva versión encima y habría que desinstalar, que borra los datos.

## Cómo está montada la APK

- `NATIVE` (al principio del script) dice si la app corre dentro de la APK; `plugin(nombre)` da el complemento nativo o `null` en la web.
- `scripts/web.mjs` prepara `www/` (lo que va dentro de la APK): copia la app sin `sw.js`, añade `capacitor.js` y registra los complementos `App`, `Filesystem`, `Share`, `NativeBiometric`, `LocalNotifications` y `Captura` (propio, ver «Revolut automático»). El `index.html` del repo no se toca.
- **Datos de Yahoo en la APK:** `yahooEU()` (precios de los ETFs europeos, como `data/precios.json`), `yahooHist()` (S&P 500 y euro a 10 años y composición de los índices, como `data/historico.json`; se guarda un día en `localStorage` porque es público) y `yahooStock()` (histórico de cada posición, como la antigua rama `datos`). Todo pasa por `yahooGet()` con `CapacitorHttp` (HTTP nativo, sin CORS). Yahoo rechaza los user-agent de navegador completos: se usa `Mozilla/5.0`. La composición de los fondos necesita cookie y «crumb» (`yahooAuth()`).
- **Acciones de EE. UU. en la APK sin clave de Finnhub:** `usSrc()` devuelve `"fh"` (Finnhub, si hay clave), `"yh"` (Yahoo, en la APK) o `""`. Con Yahoo: cotizaciones de todas las posiciones en una llamada (`yahooQuotes()`, `/v7/finance/quote`), buscador (`/v1/finance/search`) y nombre, tipo y sector (`quoteSummary` con `assetProfile`; `sectorOf()` entiende los sectores de Yahoo). La clave de Finnhub es opcional en la APK.
- **En la web** se siguen usando `repoFetch()` (`data/*.json`) y la rama `datos`; ya no se actualizan, porque los robots de `.github/workflows` eran de GitHub Actions.
- **Huella nativa:** se guarda un secreto en el almacén seguro de Android con `accessControl` biométrico; solo sale tras verificar la huella y con él se cifra una copia de la clave de datos (`REC.b`, modo `native`).
- **Versión:** `android/app/build.gradle` usa `BITBUCKET_BUILD_NUMBER` como `versionCode` y `scripts/web.mjs` la escribe en `#appVer`. Al compilar a mano hay que pasar el siguiente número (mira el último `versionCode` en el historial: la versión 39 (diciembre de 2026) trae el calendario con el logo de cada comercio y lo que falta por cobrar, «Suscripciones y fijos» y el tarro de monedas; la 38 (diciembre de 2026) rehace «Inversión» (total, año y mes; lo metido y lo sacado por separado; los metales cuentan con su día), deja ordenar las secciones arrastrando en todas las pestañas y guarda la copia donde se elija; la 37 (diciembre de 2026) rehace el diseño (una sola letra, sin tarjetas dentro de tarjetas, color solo cuando dice algo), junta «Apuntar» en el «+» y repasa toda la app; la 36 trae la lista de monedas y lingotes de oro y plata, a precio spot; la 35 protege los datos (deshacer importaciones y borrados, copia automática, aviso si no puede guardar) y va más rápida con años de gastos; la 34 trae «Revolut automático», el gráfico y el calendario del mes y el resumen en historias; la 33 ordena gastos e ingresos por importe o por fecha y apunta el día de cada ingreso; la 32 deja cambiar el día de cualquier gasto (y pasar al mes siguiente lo de los últimos días); la 31 deja apuntar cada activo en euros y elegir el periodo de rentabilidad de cada uno (la 30: redondeos a bitcoin como inversión; la 29: descripción de cada gasto y una categoría por compra; la 28: buscador, CSV, avisos, bloqueo, fondo quieto y `src/`); del 14 se saltó al 20 a petición). Nunca repetir ni bajar el número.
- **Firma:** desde la versión 35, la de `jxxvault-firma.txt`: un archivo de texto con la contraseña y el almacén PKCS12 en base64 que **guarda la persona** (nunca va al repo, que es público, ni se copia su contenido en el chat). `scripts/firmar.sh` la recibe en la variable `JXX_FIRMA` y comprueba el certificado (`5fcc024b…`). `firma/jxxvault.p12` es la firma antigua (`5caaa062…`, hasta la 33): se perdió la contraseña y no sirve. La persona dio permiso para cambiarla en diciembre de 2026; el paso de una a otra es exportar la copia, desinstalar, instalar e importar.

## Datos que guarda la app (todo en `state`, cifrado, y en la copia de seguridad)

Campos añadidos con el tiempo (las copias antiguas siguen funcionando porque todos son opcionales):
- `bkAt`: fecha (ms) de la última copia exportada.
- `lockAfter`: tiempo para el bloqueo automático en ms (`LOCK_OPTS`: 0 «al salir», 1, 5 o 15 min; 5 por defecto).
- `nBk`, `nExt`: avisos activados (copia de seguridad, extracto del día 1).
- `banks`: cuentas de Efectivo `{id, name, amount, cur}`; `q.fiat`/`fiatCur` guardan la suma para versiones anteriores.
- En cada gasto: `n` (nombre que le pone la persona; `desc` es el del extracto y sirve para reconocer el comercio), `nt` (descripción: qué es, hasta 200 letras; sale en la lista, en el panel de la categoría en su propia línea, en el buscador y en el CSV), `inv` (destino si ese movimiento es inversión, o `"no"`), `my` (su parte del importe, si pagó también por otros) `t: "MANUAL"` para los apuntados a mano (id `m…`) y `tk`: ids de sus fotos de tickets (máx. 10; ver «Fotos de tickets»).
- En cada gasto, `d` es el día que cuenta; si se cambia en la ficha («Día», con el atajo «Al mes siguiente»), `d0` guarda el del extracto (el id no cambia: volver a importar no duplica) y la lista lo dice («· del 30 nov»). `dr` marca los que movió la regla `gNext`.
- `gNext`: comercios o personas cuyos movimientos de los 3 últimos días del mes cuentan el día 1 del mes siguiente (`{clave: 1}`; se aplica también al importar).
- `gInvR`: comercios cuyos movimientos son inversión (`{clave: "btc"}`) o que no lo son aunque lo parezcan (`"no"`).
- `gBud`: presupuesto mensual por categoría, en euros.
- `gLim`: límite de gasto mensual general (euros, 0 = sin límite) y `gLimM`: límite de un mes concreto (`{"2026-11": 800}`), que manda sobre el general. La barra de Gastos se mide contra `gLimFor(mes)`; lo pasado a Revolut solo se muestra como un dato.
- En cada categoría de gastos (`gCats`): `i`, la clave de su icono (`GICONS`). Sin `i`, `gIcon()` usa el de la categoría por defecto o lo adivina por el nombre (`GGUESS`).
- `flows`: aportaciones a inversión y ahorro `{id, d, c, v, n, src, s}`; `c` es el destino (`stock`, `etf`, `gold`, `silver`, `btc`, `fiat`, `otro`), `v` en euros (+ metes, − sacas), `src` `"cartera"` (la app preguntó al cambiar una cantidad en Cartera, `askFlow()`) o `"manual"`. Las compras y ventas del extracto de Revolut no se guardan aquí: se calculan con `txFlows()`; al importar el extracto se borran las de Cartera con símbolo en esas fechas para no contarlas dos veces.
- `met`: monedas y lingotes de oro y plata (ver «Oro y plata»). `q.gold`, `q.silver` y `cost` de los metales se calculan de esta lista (`metSync()`).
- `mOrder` (Mi mes: `mes`, `inv`, `gastos`, `cats`, `fijos`, `lista`) y `sOrder` (`{analisis:[…], ingresos:[…]}`): orden de las secciones, ver «Ordenar las secciones». En `wireReorder()`, al arrastrar, el trabajo se hace una vez por fotograma (`drag.dirty`) y la posición base solo se mide cuando cambia el orden (`measure()`), y `body.drag-now` impide seleccionar texto.
- `fold`: tarjetas minimizadas (`{clave: true}`; la clave es el `id` de la tarjeta o su título). Lo gestiona `foldAll()`: toda `.card` con `.card-h` o un `<h2>` al principio se puede minimizar tocando el título o la flecha, y `.fsum` es el resumen que se ve al minimizarla.
- `rng`: periodo de rentabilidad elegido para cada activo (`{btc:"180", spx:"365", "pos:VUAA":"30"}`, ver «Cartera»). `pview` (vista de las posiciones en Acciones y ETFs) admite también `"30"`, `"180"` y `"365"`.
- `gSort`, `iSort`: orden de la lista de gastos y de la de ingresos (`SORTS`: `amt` importe, `new` fecha con lo último arriba, `old` lo primero arriba). Los botones «Importe · Fecha ↓» los pinta `sortChips()` (tocar Fecha otra vez le da la vuelta) y `sortBy()` ordena.
- En cada ingreso, `d`: el día en que entró (opcional). `month` sigue siendo el mes en que cuenta («Cuenta en»; sigue al día salvo que lo cambies), así lo que entra el día 30 puede contar en el mes siguiente.
- `iv`: lo que enseña «Inversión» en Mi mes (`todo`, `ano`, `mes`) e `iGoal`: objetivo de inversión al mes, en euros (0 = sin objetivo).
- `bkTo`: el archivo elegido para la copia que se actualiza sola `{u: uri, n: dónde, at, tk: con fotos, err}`. Es de este móvil: al importar una copia no cambia.
- `gFixR`: lo que es o no es un gasto fijo, si lo ha dicho la persona (`{clave: "no"}` o `{clave: 4.99}`, el importe que se repite), y `gView`: lo que enseña la tarjeta Gastos (`cal`, por defecto, o `rit`).
- `meta`: meta del tarro, en euros (0 = la siguiente cifra redonda) y `metaV`: la última cifra redonda a la que se aspiraba, para celebrar una sola vez al pasarla.
- `target`: reparto objetivo en % por tipo de activo (suma 100; sin la fianza).
- `theme`: tema del fondo (ver «Temas»).
- `lq`: último precio visto de cada posición `{SYM: [precio en USD, ms]}` (`keepQuotes()`), cifrado porque dice qué tienes. Sin conexión, `quoteOf()` lo usa (`old: true`) para que las acciones sigan contando en el total; `snapshot()` no.
- `cAuto`, `cAt`: copia automática activada (por defecto sí) y fecha (ms) de la última.
- `auto`: Revolut automático `{on, pub, priv, hide}` (par RSA; `hide` = no ofrecer más la tarjeta). `inbox`: avisos «Por revisar» `{id, at, title, text}`. Los gastos apuntados por un aviso llevan `t: "NOTIF"` (id `n…`), `at` (ms) y `raw` (el texto del aviso).

## Cartera: cantidad en euros y rentabilidad por periodo

- **En euros o en su unidad:** en la ficha de bitcoin y de cada acción o ETF, y en los gramos de oro y plata, el campo de la cantidad lleva un selector (`qtyMoney()`: `BTC | €`, `g | €`, `Part. | €`). En euros, la cantidad se calcula con el precio de ahora y se enseña debajo («≈ 0,0216 BTC al precio de ahora»); se guarda siempre la cantidad. Sin precio, solo se puede escribir la cantidad.
- **Periodos** (`CRANGES`): 1D, 1S, 1M, 3M, 6M, 1A. Cada gráfico de un activo (`mountChart()` con `o.key`: la clave del activo, `"spx"` para Acciones y ETFs, `"pos:SÍMBOLO"` para una posición) **recuerda el periodo elegido** en `state.rng`, y la píldora de su fila enseña la rentabilidad de ese periodo («+25,0 % 6M»; sin elegir, la de 24 h o la de hoy). `rangeRet()` la calcula con el primer y el último punto de la serie (precio de entonces y de ahora, con la cantidad que tienes hoy) y la guarda 30 min. Dentro de Acciones y ETFs, el selector Total · Hoy · 1M · 6M · 1A cambia lo que enseña cada posición. CoinGecko da como mucho un año de histórico.

## El tarro (`05c-tarro.js`)

Junto al patrimonio, un tarro de monedas que se llena según lo cerca que está la próxima meta: la siguiente cifra redonda (`metaAuto()`) o la que ponga la persona al tocarlo. Las monedas van del color de cada tipo de activo y en su proporción. `T_POS` son las posiciones de las 56 monedas, calculadas dejándolas caer. Caen una vez al abrir Cartera (con «reducir movimiento» o el fondo quieto, no). Al pasar una cifra redonda lo dice una vez, solo si están todos los precios. Con los importes ocultos no lleva cifras y tocarlo pide la huella o la contraseña.

## Oro y plata: monedas y lingotes (`05b-metales.js`)

- Al tocar Oro o Plata en Cartera se abre su panel: gráfico, precio de la onza y del gramo, y la **lista de lo que tienes** (`state.met`). «+ Añadir moneda o lingote» (`openMet()`) deja elegir Moneda (`MET_COINS`: modelo y tamaño), Lingote (`MET_BARS`) o Gramos, cuántas, lo que pagaste y una nota. «Otra» y «Otro peso» son para lo que no está en el catálogo.
- Cada pieza: `{id, k: "gold"|"silver", t: "coin"|"bar"|"g", m (modelo), n (nombre), z (tamaño), g (gramos de metal **fino** de cada una), u (unidades), c y cur (lo pagado en total), d (día de compra), pg (id del pago en la cuenta, si se ha reconocido), nt (nota)}`. Los nombres y los gramos se guardan en la pieza: cambiar el catálogo no cambia lo apuntado. Para añadir una moneda al catálogo, `g` es el fino (peso × ley), no lo que pesa.
- **Se valora siempre a precio spot, sin prima.** `loadSpot()` lo saca de CoinGecko (`/exchange_rates`: lo que vale un bitcoin en dólares, `xau` y `xag`), cada 5 min; `metSpot()` lo da por bueno si tiene menos de 6 h y no se aleja más de un 10 % del token (XAUT, KAG), que es lo que se usa si falta. El histórico es el del token, ajustado al spot de ahora.
- Lo apuntado en gramos en versiones anteriores (o en una copia antigua) entra en la lista como «Sin detallar» (`t: "g"`, `metLoad()`), con lo pagado. Al añadir una pieza, la casilla «Ya está en mis N g sin detallar» la resta de ahí para no contarla dos veces (marcada si cabe).
- **Es inversión del mes de su día de compra** (`metFlows()`): con precio y día cuenta sola, sin preguntar; sin uno de los dos, no cuenta y la hoja lo dice. Si en la cuenta hay un pago de ese importe (±1 %) y ±10 días, `metPago()` lo ofrece («Es el pago a…»): deja de ser gasto (`g.inv`) y no cuenta dos veces (`metPagos()`). Al quitar piezas o bajar unidades se pregunta si se han vendido: la venta cuenta hoy y la compra se queda en su mes como aportación suelta (`vendida()`).
- La ganancia cuenta solo las piezas con precio de compra (`metCost()`, `it.part`).

## Fotos de tickets

- Cada gasto puede llevar fotos (ficha del gasto y «Apuntar un gasto»: botones **Foto**, que abre la cámara con `capture`, y **Galería**). `tkPut()` las reduce a 1600 px (JPEG) más una miniatura de 240 px y las guarda **cifradas con la clave de datos** (AES-GCM, el id como dato adicional) en IndexedDB `jxxvault-tickets`; en `state` solo van los ids (`g.tk`). En localStorage no cabrían.
- Con los importes ocultos, las miniaturas salen difuminadas: tocarlas pide la huella o la contraseña (`revealAmounts(después)`) y abre el visor. El visor (`#tkv`, `tkView()`) va después de `#sheet` en el HTML para que «atrás» lo cierre antes que la ficha; «Guardar» usa `saveFile()` y «Borrar» quita la foto.
- Las fotos se borran al borrar la foto o al cancelar un gasto nuevo; las de un gasto borrado, al volver a entrar (`tkLimpia()`), por si se deshace. Al importar una copia, `tkImport()` añade las suyas y conserva las de este móvil (una copia sin fotos no borra nada).
- En la APK, la cámara deja una copia sin cifrar en `Android/data/…/files/Pictures` (`JPEG_*.jpg`): `tkCleanTmp()` la borra tras cada foto y al entrar (y entonces también los `ticket-*.jpg` compartidos de la caché). Para que «Foto» abra la cámara en Android 11+ el manifiesto declara el intent `IMAGE_CAPTURE` en `<queries>`; no hace falta el permiso `CAMERA`.
- **Copia de seguridad:** con la casilla «Incluir las fotos de los tickets», el archivo lleva `tickets: {id: {f, t}}` (JPEG en base64) junto a `data`. Las copias sin ese campo siguen valiendo: los gastos se quedan sin fotos.

## Que no se pierda nada

- **Importar se puede deshacer:** `guardaAntes()` deja los datos de antes, cifrados con la clave de datos, en IndexedDB (`vaultjxxv`, clave `antes`) durante 30 días; «Deshacer importación» (`#undoImp`) los devuelve, y conserva los gastos que hayan entrado después de importar (`trasAntes()`: los de Revolut automático y los puestos a mano). Al importar no cambian los importes ocultos ni Revolut automático, que son de este móvil.
- **Borrar** un gasto, un ingreso o una aportación no pregunta (bancos y posiciones sí, con `delAsk`, porque después sale `askFlow()`): `borrar()` (en `openSheet`) enseña «Deshacer» 8 s y al deshacer solo devuelve lo quitado.
- **Copia automática** (`copiaAuto()`, solo APK): al entrar, una al día, en `Documentos/Jxxvault/jxxvault-auto-AAAA-MM-DD.json`; es la copia cifrada de siempre, sin fotos; se guardan las 3 últimas y la última de cada mes (6 meses). Queda en el móvil aunque se desinstale la app.
- **Sin espacio:** `putData()` suelta las cachés de precios y reintenta; si no puede, lo dice (`toast`).
- **Nada va a la copia de Google** (`allowBackup="false"` y `data_extraction_rules.xml`); pasar de un móvil a otro por cable o wifi sí se lleva los datos (cifrados). En Android 13+, «recientes» no enseña la pantalla (`setRecentsScreenshotEnabled`).

- **Copia fuera del móvil** («Guardar una copia», `#exportBtn`). En la web se descarga. En la APK, `CapturaPlugin.guardar()` abre el selector de Android (`ACTION_CREATE_DOCUMENT`: Drive, una carpeta…), escribe el archivo y dice **si se ha guardado y dónde**; con «Actualizarla sola» se queda el permiso de ese archivo (`takePersistableUriPermission`) y `copiaFuera()` lo reescribe al entrar una vez al día (con fotos, a la semana). Si lleva 3 días sin poder, lo dicen Ajustes y el engranaje (`bkMal()`). Guardar otra suelta no toca la que se actualiza; «Dejar de actualizarla» la quita. «Enviarla por WhatsApp o correo» usa Compartir: Android puede decir «cancelado» aunque se haya enviado, así que en ese caso se pregunta. El archivo de paso (`copia-tmp.json`, ya cifrado) se borra de la caché.

## Inversión (Mi mes, `10c-inversion.js`)

- **Metido y sacado nunca se restan.** Sacar dinero de una inversión es dinero que vuelve, no «inversión negativa». `monthFlows("2026-11")` (o `"2026"`, el año) junta `state.flows`, el extracto de inversiones (`txFlows()`), la cuenta (`gFlows()`: un apunte por comercio y sentido, «Redondeos y compras» y «De vuelta en tu cuenta») y los metales (`metFlows()`); `sumFlows()` da `{in, out, by}`. En «Tu mes»: Invertido (lo metido), «Sacado de inversión» como dinero que entra, y Libre = entra + sacado − gastado − invertido.
- **Sin contar dos veces:** un cambio en Cartera (`src: "cartera"`) que ya está en la cuenta de Revolut no cuenta (`enCuenta()`: mismo destino y sentido, ±5 %, ±7 días; un movimiento, los de un día o los de esos días juntos).
- Tres vistas (`#iSeg`): **Total** (lo que vale, lo que costó y la ganancia, por tipo, con oro y plata; tocar uno lo abre en Cartera), **el año** (12 barras, lo metido arriba y lo sacado abajo; tocar un mes lo abre) y **el mes** (por tipo; al tocarlo, sus movimientos, y «Objetivo»). El efectivo es ahorro: cuenta en el mes, no en el total.

## Ordenar las secciones

En Mi mes, Análisis e Ingresos, las secciones van en un `.secs[data-secs]` y cada una lleva `data-m`. Se mantiene pulsada en cualquier parte (380 ms en el título, 520 en el resto; no en campos ni gráficos) y se arrastra: mientras tanto solo se ven los títulos (`.compact`), para llegar a cualquier sitio sin desplazar mucho. `SECS` es el orden de fábrica y `cleanSOrder()` completa uno guardado con las secciones nuevas. En la APK se avisa una vez (`tipMover()`). En Cartera, los activos se ordenan igual que antes; el gráfico va fijo arriba.

## Revolut automático (solo APK)

Revolut no tiene una API personal para particulares, y las de bancos (PSD2) obligan a un servidor o a un intermediario: se apunta cada pago leyendo **los avisos de Revolut en el propio móvil**. Nada sale del dispositivo.

- **Nativo** (`android/app/src/main/java/com/jxxv/jxxvault/`): `RevolutListenerService` (NotificationListenerService) solo mira el paquete `com.revolut.revolut`; `Avisos` guarda en `getNoBackupFilesDir()/avisos.jsonl` los que llevan un importe, **cerrados con la clave pública de la app** (`Sobre`: AES-GCM con la clave envuelta en RSA-OAEP SHA-256), así que con la app bloqueada no se pueden leer; máximo 500. `CapturaPlugin` («Captura»): `estado`, `activar({clave})`, `desactivar`, `leer`, `quitar({n})`, `guardar({uri, name, fija})` y `reescribir({uri, destino})` (la copia de seguridad), `abrirAcceso`, `abrirFicha`, `archivo`, `accion` y los eventos `avisos`, `archivo`, `accion`.
- **JS** (`src/js/09b-automatico.js`): al entrar, al volver y con cada aviso, `autoSync()` abre la cola, `parseAviso()` la entiende y `addAviso()` apunta el gasto o la devolución (lo dudoso va a `state.inbox`; ingresos, rechazados, precios y códigos se ignoran); después se guarda y se borra de la cola. Compras de cripto, acciones u oro van como inversión (`g.inv`).
- **Sin duplicados:** al importar el extracto, `matchAvisos()`/`mergeAvisos()` casan el movimiento del banco con el del aviso (mismo importe y moneda, ±3 días): se queda el del extracto con tu nombre, descripción, categoría, fotos y día.
- **Activarlo:** Android pide acceso a notificaciones a mano; con la APK instalada fuera de Play (Android 13+) antes hay que «Permitir ajustes restringidos» en la ficha de la app. La hoja (`openAuto()`) lo explica en tres pasos y dice si ya tiene permiso.
- **Textos de los avisos:** el español no está confirmado. Si un aviso real no se entiende, pedir una captura y añadirlo a `parseAviso()` (y a `tests/revolut.test.cjs`, con datos inventados).
- **Compartir:** en Revolut se puede «Compartir» el extracto (CSV o Excel) con Jxxvault (filtros `SEND`/`VIEW` del manifiesto). Con la cabecera «Ticker» va a inversiones y si no, a la cuenta.
- **Atajo** del icono «Apuntar gasto» (`MainActivity`).
- **APK sin esta función:** `JXX_AVISOS=no npm run apk:beta` (o `apk`) quita el servicio que lee avisos (`src/sinavisos/AndroidManifest.xml`) y esconde la opción (`window.JXX_SIN_AVISOS`). Google Play Protect puede bloquear la instalación a mano de una app que pide leer notificaciones. Compartir el extracto sigue funcionando.

## Temas

- Galería «Temas» (`openThemes()`, diálogo `#thv`, después de `#tkv` para que «atrás» la cierre primero): se abre desde Ajustes → Tema. Cada tema es una vista previa con el fondo de verdad y un esqueleto de la pantalla.
- Temas (`THEMES`): **Líneas** (el de por defecto: la app está pensada para él), **Dinámico** (`aura`, los colores según tus datos), y además (Líneas son curvas de nivel en un `canvas` que se deforman: `linesDraw()`, a unos 30 fps, solo mientras se ve y no si lo tapa una ventana a pantalla completa), **Brillo**, **Mínimo**, **Oro**, **Seda** y **Carbono** (CSS en `.aura[data-th]`, con capas `.fx`). Con «reducir movimiento» no se mueven.
- **Fondo** (`body.wall`, todos menos el Dinámico): se ve **solo arriba, tras la cifra** (`#aura`, tan alto como el escenario: `auraSet()`), y se funde con la tinta lisa donde empieza el contenido; la app va en oscuro aunque el móvil esté en claro. **Nada de `backdrop-filter`** (con el fondo animado se recalcularía en cada fotograma). El Dinámico es una banda de color y respeta el modo claro.
- Se guarda en `state.theme` (va en la copia de seguridad) y en `localStorage` (`jxxvault.tema`), porque la pantalla de acceso lo usa antes de abrir los datos; no es un dato personal. `themeApply()` lo pone en todas las `.aura`.

## Ajustes

Diálogo a pantalla completa `#setv` (clases `thv setv`, después de `#thv` en el HTML); se abre con el logo o con el engranaje de la cabecera (`[data-settings]`, `openSettings()`). La cabecera es: logo · ojo · €/$ · engranaje (el candado pasó a Ajustes → «Bloquear ahora»: con los cuatro no cabía en 360 px). El engranaje lleva un **punto naranja** (`.due`, `bkDue()`) si hay datos y la copia no se ha hecho nunca o tiene más de 30 días.

Grupos de filas `.setr` (icono · nombre · su valor `.sv` · flecha; los interruptores son `.setr.sw` con un checkbox), sin textos de explicación:
- **Apariencia:** Tema y Fondo animado.
- **Cuenta y seguridad:** `#chgPw`, `#bioSet`, Bloqueo automático (`#lockAfterBtn`) y `#lockNow`.
- **Avisos** (`#notifGrp`, solo en la APK): `#nBk` y `#nExt`.
- **Copia de seguridad:** `#exportBtn` («Guardar una copia»), con la fecha de la última (`state.bkAt`, en naranja si está pendiente o no se ha podido actualizar); «Copia en este móvil» (`#cAuto`); en la web, el interruptor de las fotos `#bkTk`; «Cómo funcionan las copias» (`#bkHow`, plegado); `#importBtn`; y «Exportar gastos» (`#csvBtn`, CSV para Excel, sin cifrar).
- **Extractos de Revolut:** inversiones `#impBtn2` y cuenta `data-gimp`, cada uno con su fecha.
- **Mi mes:** límite, presupuestos y categorías.
- **Precios:** `#keyBtn`; las fuentes van plegadas en `#srcInfo`.

`renderSettings()` pone los valores al abrir, al cerrar una hoja y en cada `render()`. Las notas (`#acctInfo`, `#bioInfo`, `#backupMsg`, `#notifMsg`) solo aparecen cuando dicen algo. 

- **Bloqueo automático:** al volver a la app, si ha pasado `state.lockAfter`, se recarga y pide la contraseña. No cuenta lo que abre la propia app (elegir archivo, cámara, Compartir, la huella nativa): `extAt` se marca en esos casos (`saveFile()`, `nbioTxt()`, clic en un `input[type=file]`) y la vuelta en menos de 10 min no bloquea.
- **Avisos** (`notifSync()`, complemento `LocalNotifications`): recordatorio de la copia a los 30 días de la última (a las 10:00; si no hay copia, al día siguiente) y del extracto el día 1 de cada mes. Se reprograman al entrar y al exportar. **El texto nunca lleva datos** (se ve con el móvil bloqueado). Icono pequeño: `res/drawable/ic_stat_jxx.xml` (el logo en un color), en `capacitor.config.json`. Para activarlos se pide el permiso; si se niega, el interruptor vuelve a apagarse.
- **Fondo animado** (`movMode()`: `auto`, `on`, `off`): en `localStorage` (`jxxvault.mov`), como el tema. Quieto (`still()`: «reducir movimiento», `off`, o `auto` con la batería al 20 % o menos y sin cargar, `navigator.getBattery`), `body.still` para las auras y Líneas se dibuja una sola vez.

**Elegir entre opciones** (`openChoice()`): tocar una la elige y cierra, sin «Guardar». **Cambiar la contraseña** pide la de ahora, salvo que se demuestre con la huella o se haya entrado como administrador.

**«Atrás»** cierra la ventana de encima; sin ventanas, vuelve a Mi mes, y desde Mi mes deja la app en segundo plano. **Ventanas apiladas:** cada `dialog` guarda su orden de apertura (`dataset.seq`, se envuelve `showModal`), y «atrás» cierra la de número más alto, no la última del HTML: desde Ajustes se abren hojas y Temas encima. Mientras Ajustes o una ventana a pantalla completa tapan el fondo, Líneas no se dibuja; al cerrarlas, `linesTick()` lo vuelve a poner en marcha.

## Al abrir la app

`start()` abre siempre **Mi mes** en el mes actual y con los **importes ocultos** (`state.priv=true`), salvo en una cuenta sin datos (`hayDatos()`), que no tiene nada que esconder; al importar una copia en ella, quedan ocultos. Ocultarlos con el ojo no pide nada; para verlos, `revealAmounts()` pide la huella (nativa: `verifyIdentity`; web: WebAuthn) y, si no hay huella o falla, la contraseña (`checkPw()`).

## Pestaña «Mi mes» (id `tab-gastos`)

Debajo de la cifra, «Ver el resumen de <mes>» abre las historias (`12b-resumen.js`, diálogo `#story`, después de `#setv`), cada una a un color liso: total frente al mes anterior, categorías, gasto más grande, comercio más repetido, días, lo que sigue siendo tuyo y cómo acabó el límite. Se pasan tocando, avanzan solas (con «reducir movimiento» no) y con los importes ocultos piden huella o contraseña.

En la tarjeta Gastos (`10b-ritmo.js`), dos vistas (se recuerda la elegida): **Calendario** (por defecto) y **Ritmo** (acumulado del mes frente al anterior, el límite y la previsión). Debajo, dos filas (cómo acabarás y frente al mes anterior; lo que puedes gastar al día va arriba, junto a la barra). La previsión (`gForecast()`) suma los fijos pendientes y el ritmo de lo variable (al principio del mes pesan los 3 meses anteriores).

**Calendario** (`ritCal()`): cada día enseña el logo del comercio (o el icono de la categoría) donde más se gastó, el total y cuántos movimientos más hay («+2»). Un día en el que solo entra dinero, lo que entró, en verde. Los días que vienen, con borde y en claro, los gastos fijos que faltan (lo que se retrasa, en hoy). Tocar un día lista lo suyo; lo previsto abre su ficha. Con los importes ocultos no hay cifras.

**Suscripciones y fijos** (`gFixed()`, `renderFixed()`, `openFijo()`): lo que se cobra casi cada mes, una vez, con importe y día parecidos (en suscripciones y facturas basta con que se repita; a una suscripción conocida le bastan dos meses): un bar o un cine al que vas todos los meses no lo es. Dice cuánto suman al mes y al año, qué falta por cobrar y, si el precio era fijo y ha subido, cuánto costaba antes. En su ficha, «No es un gasto fijo»; en la de cualquier gasto, «Se cobra todos los meses» (en tiendas como Amazon, solo lo de ese importe). Con la lista ordenada por fecha, los gastos van separados por días.

**Logos de los comercios** (`src/marcas.svg` y `09a-marcas.js`): van **dentro de la app**; pedirlos por internet diría a otros dónde se compra (regla 4). `MARCAS` dice cómo se reconoce cada uno, su color (`""` = tinta, para los muy oscuros o muy claros) y si suele ser una suscripción; `gIco(gasto, categoría)` da el logo o el icono de la categoría. Una persona (`gKey` con «@») nunca lleva logo. Salen de Simple Icons (CC0) y, los que faltan allí, de Font Awesome Free (CC BY 4.0, con su aviso en el archivo). Si no hay logo libre de un comercio, se queda el icono de la categoría: no se copian de su web.

Arriba, el escenario: con límite, «Te quedan» (o «Te has pasado») con la barra; sin límite, lo gastado. Tocar «Gastado X de Y» (`#mStS`) cambia el límite. Lo gastado del mes va también a la derecha del título de la tarjeta Gastos (`#gTotal`). En «Todos los gastos», un buscador (`#gQ`, `gSearch()`: nombre, concepto o categoría, sin distinguir tildes) busca en **todos los meses**, con el orden elegido; los botones de importe (`#gAmt`: +20, +50, +100 €) filtran la lista. Sin textos de relleno: los recuadros solo llevan el importe y el % de los ingresos. La lista de gastos va de mayor a menor importe (el día va en cada fila) y enseña 15 (40 al buscar) con «Ver los N» (`gTodos`). Tocar una categoría en «Por categoría» despliega sus gastos debajo de ella (`gOpenCat`), en una lista compacta, una línea por gasto y los 6 primeros con «Ver los N» (`gOpenAll`); la lista de abajo nunca se filtra por categoría (solo enseña, si se pide, lo que «no cuenta como gasto»). «Dónde más gastas» se quitó a petición. «Tu mes» (`renderMes()`): ingresos del mes (pestaña Ingresos) repartidos en **Gastado** (`--spend`, se va), **Invertido** (`--save`, sigue siendo tuyo: lo metido, ver «Inversión») y **Libre** (lo que queda; antes «Sin asignar», que no cabía en 360 px). Debajo, «Inversión» (`renderFlows()`) y después los gastos. La barra del límite cambia de color con `limColor()`: verde, amarillo (60 %), naranja `--near` (85 %) y rojo (más del 100 %). Gasto e inversión no se mezclan nunca: los gastos de Revolut son gasto; lo que entra en Cartera es inversión o ahorro.

**Categoría de un gasto:** en la ficha, la casilla «Usar esta categoría para este comercio siempre» guarda una regla (`gRules[gKey(desc)]`) para todos sus gastos; desmarcada, la categoría es solo de ese gasto (`g.cat`, que manda sobre la regla). Viene **desmarcada** en las tiendas donde se compra de todo (`MULTI`: Amazon, AliExpress, Temu, PayPal…) y cuando el comercio ya tiene gastos en categorías distintas; así dos compras de Amazon pueden ir cada una a su categoría.

**Inversión desde la cuenta:** algunos movimientos de la cuenta no son gasto sino inversión. Los redondeos y compras de cripto («Transfer to Revolut Digital Assets…», `INV_AUTO`) van solos a **bitcoin**; cualquier otro se marca en su ficha con «Es una inversión o ahorro» y el destino (para ese movimiento, `g.inv`, o con la casilla «siempre» para el comercio, `gInvR`). `gInv(g)` dice a dónde va. Esos movimientos no salen en los gastos (ni en «no cuentan como gasto», el buscador, los fijos o «sin clasificar»): `gFlows(m)` los suma en «Inversión» en **un apunte por comercio y sentido** («Redondeos y compras», «De vuelta en tu cuenta»); su ficha enseña los movimientos y «No es una inversión» (`gInvR[clave]="no"`).

**Extracto de Revolut** (`parseCuenta()`): se ignoran los movimientos cancelados, revertidos o fallidos. De las huchas (columna *Product* «Savings», pockets) solo cuentan los **pagos con tarjeta y sus devoluciones** (se puede pagar con el dinero de una hucha); los traspasos entre la cuenta y las huchas no son gasto (en la cuenta los marca `OWN` como «no cuenta»). El id de cada movimiento es fecha de inicio|concepto|importe, así que volver a importar el mismo extracto solo añade lo que falte.

**Nombres:** `gDesc()` enseña el del extracto limpio (`gLimpio()`: «Transfer to Ana» → «Ana», sin mayúsculas seguidas); `g.desc` no cambia. `gNorm()`, `gKey()` y `gLimpio()` van con `memo()`: con años de gastos se piden miles de veces.

**Apuntar («+» en la barra de abajo, en todas las pestañas):** `openApuntar(tipo, importe)` es una sola hoja con Gasto · Ingreso · Inversión, que conserva el importe al cambiar. Abre lo que toca según la pestaña (Ingresos → ingreso, Cartera → inversión, el resto → gasto). En un gasto basta con el importe y la categoría. Al guardar no cambia de pestaña: `apuntado()` lo dice, con «Deshacer».

**Extractos:** cualquier botón de importar acepta los dos (`abreExtracto()` mira si es de acciones o de la cuenta). Un extracto de acciones parcial **se suma** a las operaciones de otras fechas (`juntaTx()`) y se puede deshacer.

**Ingresos:** en un mes vacío, «Repetir lo de <mes>» (`#incRep`) copia los del anterior, con «Deshacer». «Entra y sale» compara, en los 6 últimos meses, lo que entró, lo gastado y lo que quedó. **Análisis:** una tarjeta sin datos no sale (sus textos llevan la clase `vac`); `#cMore` dice en una sola qué falta para verlas. Al comparar dos fechas, si hay gastos en todos los meses, separa lo que entró, lo gastado y lo que han hecho el mercado y los intereses. Los pesos en % se escriben con `peso()` (sin decimales; uno si es menos del 10 %).

## Estilo visual y textos

- **Idea (desde la 37): que parezca una app hecha a mano, no una plantilla.** Tinta lisa y texto; el contenido va directamente sobre el fondo, separado por espacio y líneas finas. **No se usa:** tarjetas dentro de tarjetas, degradados, brillos, bordes de color, puntos de color en los títulos, recuadros para cada cifra, píldoras, iconos dentro de círculos teñidos, dos tipos de letra mezclados, textos que expliquen lo que ya se ve.
- **El color dice algo o no está.** Verde y rojo: solo lo que gana o pierde (y las devoluciones). `--spend`, `--save` y `--free`: gastado, invertido y libre. Cada activo y cada categoría, el suyo, en su icono, su barra y su gráfico. La barra del límite, `limColor()`. Lo elegido, los enlaces y los botones van en tinta (`--ink`); el dorado, solo en los puntos del logo.
- **Tipografía:** IBM Plex Sans («Plex») para todo, también las cifras grandes, con cifras tabulares. Tamaños: `--fs-xs` 12, `--fs-sm` 13, `--fs-base` 14, `--fs-row` 15, `--fs-md` 16, `--fs-lg` 18, `--fs-h` 21 (títulos) y `--fs-title` 30. Nunca px sueltos para texto. Los céntimos de las cifras grandes van más pequeños y apagados (`.dec`).
- **Logo y marca:** «J••»: la J de **DM Serif Display** (su trazado, sacado con fontTools) y dos puntos **dorados**, los que tapan las cifras (•••• €). Es el símbolo `i-vault`: la J usa `currentColor` y los puntos `--jdot` (dorado en la cabecera y en el acceso). El nombre, «Jxxvault», va en la misma serifa («Brand», `--brand`), solo en la cabecera (`.brand`, que abre Ajustes) y en la pantalla de acceso (`.wordmark`). La fuente está recortada a las letras de «Jxxvault» (licencia OFL; el aviso va junto a su `@font-face`): si hiciera falta otra letra, recortarla de nuevo desde `@fontsource/dm-serif-display` con `pyftsubset`. Icono de la app: el logo sobre un solo color, tinta `#0B0C10`.
- **Arriba de cada pestaña**, el **escenario** (`.stage`): el mes (`.mpill`), una línea que dice qué es, la cifra y su dato. Los colores del Dinámico dependen de los datos (`auraSet()`, `AURAS`, `auraKey`). La cabecera es transparente y se vuelve opaca al desplazar (`body.scrolled`); en la APK, `sysBars()` pone a juego los iconos de la barra de estado (`SystemBars.setStyle`); con un WebView anterior al 140 la app no llega bajo las barras del sistema: se ve el fondo de la ventana, tinta (`windowBackground` en `styles.xml`; también es lo que se ve al abrir, con `backgroundColor`), y los iconos van en claro.
- **Secciones (`.card`, igual en todas las pestañas):** título · cifra (`.hv`; `.hv.s` para un dato pequeño como «45 gastos») · flecha para plegar, y una línea fina entre una y otra. **Nada de botones en la cabecera:** las acciones van abajo, en `.cfoot`, como `.btn` (radio `--r-ctl` 12 px; `--r-sm` 9 px para lo pequeño). Las listas son filas: icono sin fondo, nombre y detalle, importe a la derecha (`.frow`, `.flist`; `statRow` para un dato con su nota). En Cartera, el gráfico va arriba, pegado a la cifra, y los activos debajo.
- **Hojas:** los botones se quedan abajo, siempre a la vista. El principal (`.btn.primary`) es neutro: `var(--ink)` / `var(--bg)`. Los campos, al escribir, se marcan con un borde neutro.
- **Avisos cortos** (`toast()`): por encima de todo (es un `popover`; con Ajustes abierto se mueve dentro, `toastCasa()`, o no se podría tocar), con «Deshacer» si se puede.
- **Tocar con el dedo:** botones de 36 px o más de alto (los de los selectores, 34); los enlaces de texto tienen una zona invisible alrededor. Contraste de 4,5 en todo el texto.
- **Pantalla de acceso:** siempre oscura (variables propias en `.lock`), con el fondo del tema a pantalla completa, el logo y el formulario directamente sobre el fondo (sin tarjeta): campos oscuros translúcidos y el botón «Entrar» blanco.
- **Fluidez:** mantener pulsado no selecciona texto en la app (`user-select:none`, salvo en los campos). El fondo Líneas **se queda quieto mientras tocas, desplazas o arrastras** (`lnPaused()`: hasta 450 ms después de soltar o de desplazar), porque en un móvil redibujarlo compite con el dedo: con la CPU 6 veces más lenta, el arrastre y el desplazamiento pasaron de ~30 a 60 fps.
- **Animaciones:** pocas. Al cambiar de pestaña, `tabAnim()` la hace entrar 14 px desde el lado hacia el que vas (`--tx`); la clase `.anim-in` se quita al terminar (si se quedara, su `transform` estorbaría al arrastrar tarjetas). Con «reducir movimiento» no hay ninguna (`REDUCED` y la regla `prefers-reduced-motion`).
- **Textos:** cortos y directos. Una frase si basta; sin explicar lo que ya se ve en pantalla. Las instrucciones paso a paso van plegadas (`<details class="how">`). Los mensajes de error dicen qué hacer, en una línea.

## Iconos

Los iconos de categorías son de [Lucide](https://lucide.dev) (licencia ISC; el aviso va junto a los `<symbol id="gi-…">` al principio de `src/iconos.svg`). Para añadir uno: copiar su SVG del paquete `lucide-static` como `<symbol>` con el mismo envoltorio `<g …>` y añadirlo a `GICONS`.

## Código fuente (`src/`)

`index.html` sale de juntar `src/` con `scripts/build.mjs` (`npm run build`): la plantilla `src/index.html` (el HTML de las pantallas y los diálogos) incluye, cada uno en su línea, `/* @include css/… */` o `<!-- @include … -->`:
- `src/css/fuentes.css` (las fuentes en base64) y `src/css/app.css` (todo el estilo).
- `src/iconos.svg` (los `<symbol>` de los iconos y el logo).
- `src/js/01-base.js` … `15-controles-y-acceso.js`: el script, en orden, dentro de un único `(function(){ "use strict"; … })()` que está en la plantilla (todos comparten el mismo ámbito, como antes). Por temas: estado, cifrado, precios, cartera, hoja inferior, análisis, extracto de Revolut, gastos, tickets, ingresos y evolución, interfaz (plegables, aura, temas, Ajustes, avisos), pintar y CoinGecko, copia, controles y acceso.

Se edita en `src/` y se ejecuta `npm run build`; `npm run web`, `sync` y `apk` lo hacen solos. `node scripts/build.mjs --check` falla si `index.html` no coincide con `src/` (lo comprueba `npm test`). `index.html` sigue en el repo porque la web lo abre tal cual.

## Pruebas (`npm test`)

`tests/run.mjs` comprueba que `index.html` está al día, prepara `www/`, levanta un servidor local y ejecuta los `tests/*.test.cjs`, hasta cuatro a la vez, en Chromium con Playwright (uno solo: `npm test -- copia`). Si falta Playwright: `npm i -D playwright && npx playwright install chromium`. Las ayudas están en `tests/lib.cjs`: entrar (`login`, con `demo:true` importa unos datos **inventados** que genera `demo()`, con fechas relativas a hoy), Ajustes, pestañas y la APK simulada (`nativeMock`). **Nunca se meten datos de verdad en las pruebas.**
- `pantalla`: 360 y 412 px, cuatro pestañas, sin desplazamiento lateral, cabecera y «Tu mes» caben.
- `ajustes`: logo y engranaje, valores, hojas y Temas encima, bloqueo, fondo quieto, punto de la copia.
- `gastos`: buscador, filtro por importe, descripción, categoría por compra (Amazon), redondeos a bitcoin como inversión y CSV.
- `copia`: copia cifrada (no se lee nada, se abre fuera con `bkdec.cjs`, otro móvil con otra contraseña, foto del ticket, archivo dañado).
- `apk`: «atrás», guardar la copia (elegir sitio, cancelar, fallo, actualizarse sola), Compartir, avisos (permiso, sin datos personales) y bloqueo al volver.
- `temas`: tema guardado para el acceso, fondo quieto o en movimiento.
- `fecha`: cambiar el día de un gasto, «Al mes siguiente», la regla «siempre» y «Volver» al día del extracto.
- `orden`: gastos e ingresos por importe, Fecha ↓ y Fecha ↑; el día de un ingreso y «Cuenta en».
- `calendario`: logo, importe y cuántos en cada día, ingresos y devoluciones, lo previsto, que no se pide nada por internet, suscripciones y fijos (subida de precio, quitar, deshacer, poner uno) y el final de mes.
- `tarro`: monedas en proporción, meta automática y propia, importes ocultos, celebrar una vez y una cifra de un millón a 360 px.
- `mimes`: gráfico del mes, calendario, gastos fijos (qué lo es y qué no), lista por días y las historias.
- `revolut`: activar, avisos (gastos, inversión, ruido, «Por revisar», duplicados), extracto compartido sin duplicar y atajo.
- `datos`: importar y deshacer (con fotos), importes ocultos, almacenamiento lleno, último precio sin conexión, textos con HTML y la política de red.
- `diario`: apuntar con habituales y categoría adivinada, borrar y deshacer, nombres limpios, «Entra y sale», Análisis sin tarjetas vacías, copia automática y filas de Ajustes.
- `metales`: añadir monedas y lingotes, precio spot (simulado), gramos sin detallar, copia y una copia antigua.
- `inversion`: metido y sacado por separado, sin contar dos veces, la moneda y su pago, objetivo, año y venta.
- `mover`: ordenar las secciones con el dedo en las tres pestañas, y que se recuerde.
- `apuntar`: el «+» en todas las pestañas, cambiar de tipo sin perder el importe, gasto solo con categoría, «Deshacer» y repetir los ingresos del mes anterior.
- `extractos`: extracto de acciones parcial que se suma, deshacer, y cualquier extracto con cualquier botón.
- `comparar`: ingresos, gastos y mercado entre dos fechas.
- `sobre`: lo que cifra `Sobre.java` se abre con WebCrypto (necesita JDK; si no, se salta).
- `cartera`: cantidad en euros (bitcoin y posiciones) y periodo de rentabilidad por activo, con los precios de CoinGecko simulados (`page.route`).

Cada cambio nuevo debería venir con su prueba (o con su línea en una de estas).

## Compilar

- **En Bitbucket:** `bitbucket-pipelines.yml`. Se lanza solo al cambiar la app en `main` (no con cambios de documentación) y a mano con el pipeline personalizado `apk`. La APK queda en la pestaña *Artifacts* y, si existe `BB_DOWNLOADS_TOKEN`, en *Downloads*.
- **En GitHub** (`.github/workflows/apk.yml`, `jxxv333/jxxvault`): al subir una rama `vN` compila la app de verdad con `versionCode` N (sin leer notificaciones, `JXX_AVISOS=no`), la firma con el secreto de Actions `JXX_FIRMA` (el contenido de `jxxvault-firma.txt`) y la deja en un borrador de *Releases* (`apk-N`, no es público). `scripts/firmar.sh` comprueba que la firma es la de la app y si no, se para. Sin el secreto, compila y avisa. La persona guarda la firma en *Settings → Secrets and variables → Actions*; Claude no la puede leer.
- **En local (lo habitual):** Node 22+, JDK 21 y Android SDK 36 (`ANDROID_HOME`). `npm ci`, y luego `BITBUCKET_BUILD_NUMBER=<siguiente> JXX_AVISOS=no npm run apk`, que deja la APK sin firmar en `android/app/build/outputs/apk/release/`, y `JXX_FIRMA=… scripts/firmar.sh <sin firmar> jxxvault-N.apk`, que se manda por el chat. La firma la guarda la persona (`jxxvault-firma.txt`): si no está en la sesión, lo más seguro es que la ponga como secreto `JXX_FIRMA` de GitHub y firmar allí.
- **Beta:** `npm run apk:beta` crea «Jxxvault Beta» (`com.jxxv.jxxvault.beta`, firma de pruebas de esa máquina, sin contraseña) que se instala al lado de la de verdad. Sirve para probar sin tocar la app ni su firma; no guardar nada solo en ella.
- Si Maven Central responde 429, usar la copia de Google (`maven-central.storage-download.googleapis.com`) con un init script en `~/.gradle/init.d/` (no en el repo).
- Tras cambiar `capacitor.config.json` o los complementos: `npm run sync`.
- Iconos: los dibujos originales son `assets/icono.svg` (icono completo, rejilla de 108: el logo sobre tinta lisa) y `assets/logo.svg` (solo el logo, en blanco). De ellos salen los PNG `assets/icon-only.png`, `icon-foreground.png` (iguales, 512 px), `icon-background.png` (tinta lisa), `splash.png`/`splash-dark.png` (2732 px: fondo liso #0B0C10, logo y «Jxxvault» en DM Serif Display; sin degradados, que en PNG pesan muchísimo) y los de la web `icon-192.png`/`icon-512.png`. Después, `npx @capacitor/assets@4.0.0 generate --android --assetPath assets` crea los de Android en `android/app/src/main/res`.

## Probar sin móvil

La lógica nativa se puede probar en Chromium (Playwright) cargando `www/index.html` con un `window.Capacitor` simulado (`androidBridge`, `PluginHeaders`, `nativePromise`) que implemente `CapacitorHttp.get` haciendo la petición de verdad. `confirm()`, los selectores de archivo, `localStorage`, IndexedDB y `DecompressionStream` funcionan en el WebView de Capacitor.
