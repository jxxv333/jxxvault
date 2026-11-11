// Abre una copia cifrada fuera de la app (Node + WebCrypto), para comprobar el formato de forma independiente.
const { webcrypto: { subtle } } = require("crypto"); const zlib = require("zlib");
module.exports = async function (j, pw) {
  const k = j.key, enc = new TextEncoder(), B = (s) => Buffer.from(s, "base64");
  const base = await subtle.importKey("raw", enc.encode(pw), "PBKDF2", false, ["deriveKey"]);
  const kek = await subtle.deriveKey({ name: "PBKDF2", salt: B(k.salt), iterations: k.it, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["unwrapKey"]);
  const dek = await subtle.unwrapKey("raw", B(k.wrap), kek, { name: "AES-GCM", iv: B(k.iv) }, { name: "AES-GCM" }, false, ["decrypt"]);
  const pt = Buffer.from(await subtle.decrypt({ name: "AES-GCM", iv: B(j.iv), additionalData: enc.encode("jxxvault-copia-1") }, dek, B(j.ct)));
  return JSON.parse((j.gz ? zlib.gunzipSync(pt) : pt).toString("utf8"));
};
