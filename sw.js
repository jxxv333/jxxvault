// Mi Cartera: keeps the app shell available offline. Prices always come from the network.
const CACHE = "mi-cartera-v2";
const SHELL = ["./", "./index.html", "./manifest.json", "./icon-192.png", "./icon-512.png",
  "./img/acc.webp", "./img/btc.webp", "./img/caja-btc.webp", "./img/caja-dep.webp", "./img/caja-fiat.webp", "./img/caja-gold.webp", "./img/caja-silver.webp", "./img/caja-stock.webp", "./img/caja.webp", "./img/cartera-fondo.webp", "./img/cartera.webp", "./img/casa.webp", "./img/cash.webp", "./img/cifras.webp", "./img/clip.webp", "./img/estuche-cerrado.webp", "./img/estuche.webp", "./img/hucha.webp", "./img/mon.webp", "./img/moneda.webp", "./img/monp.webp", "./img/oro.webp", "./img/plata.webp", "./img/puerta.webp", "./img/sobre.webp", "./img/taco.webp", "./img/tarta.webp", "./img/torres.webp", "./img/tumbona.webp",
  "./img/rel/arca.webp", "./img/rel/bicef.webp", "./img/rel/brit.webp", "./img/rel/buff.webp", "./img/rel/de.webp", "./img/rel/eagle.webp", "./img/rel/eur.webp", "./img/rel/fr.webp", "./img/rel/kang.webp", "./img/rel/koala.webp", "./img/rel/kook.webp", "./img/rel/krug.webp", "./img/rel/lib.webp", "./img/rel/lunar.webp", "./img/rel/maple.webp", "./img/rel/panda.webp", "./img/rel/pes.webp", "./img/rel/phil.webp", "./img/rel/sov.webp"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== self.location.origin) return; // prices, fonts: straight to network
  // network first, so updates you upload show up; cached copy when offline
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request).then((r) => r || caches.match("./index.html")))
  );
});
