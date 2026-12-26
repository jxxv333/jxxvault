// Sobre.java (lo que cierra los avisos en Android) tiene que abrirse con WebCrypto, como lo hace la app.
// Se compila con el JDK si está; si no, la prueba se salta (la APK no se puede compilar sin él).
const { execFileSync } = require("child_process");
const fs = require("fs"), path = require("path"), { webcrypto: { subtle } } = require("crypto");
const { ok, tmp } = require("./lib.cjs");
(async () => {
  try { execFileSync("javac", ["-version"], { stdio: "ignore" }); } catch (e) { console.log("OK    sin JDK: se salta"); return; }
  fs.writeFileSync(path.join(tmp, "Prueba.java"), `
import com.jxxv.jxxvault.Sobre;
import java.util.Base64;
public class Prueba {
  public static void main(String[] a) throws Exception {
    byte[][] s = Sobre.cerrar(Base64.getDecoder().decode(a[0]), a[1].getBytes("UTF-8"));
    for (byte[] x : s) System.out.println(Base64.getEncoder().encodeToString(x));
  }
}`);
  const src = path.join(__dirname, "../android/app/src/main/java/com/jxxv/jxxvault/Sobre.java");
  execFileSync("javac", ["-encoding", "utf8", "-d", tmp, src, path.join(tmp, "Prueba.java")]);
  const kp = await subtle.generateKey({ name: "RSA-OAEP", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["encrypt", "decrypt"]);
  const spki = Buffer.from(await subtle.exportKey("spki", kp.publicKey)).toString("base64");
  const msg = JSON.stringify({ title: "Panadería", text: "Has pagado 3,20 € en Panadería Ñ" });
  const [k, iv, ct] = execFileSync("java", ["-cp", tmp, "Prueba", spki, msg], { env: { ...process.env, LC_ALL: "C.UTF-8" } }).toString().trim().split("\n").map((l) => Buffer.from(l, "base64"));
  const raw = await subtle.decrypt({ name: "RSA-OAEP" }, kp.privateKey, k);
  const aes = await subtle.importKey("raw", raw, "AES-GCM", false, ["decrypt"]);
  const out = new TextDecoder().decode(await subtle.decrypt({ name: "AES-GCM", iv }, aes, ct));
  ok(out === msg, "lo que cierra Java lo abre WebCrypto");
})();
