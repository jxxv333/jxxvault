#!/usr/bin/env bash
# Firma la APK con la firma de la app y comprueba que lo es.
#   JXX_FIRMA="$(cat jxxvault-firma.txt)" scripts/firmar.sh sin-firmar.apk jxxvault-36.apk
# JXX_FIRMA es el contenido de jxxvault-firma.txt, el archivo que guarda la persona: «contraseña.almacén PKCS12 en base64».
# Nunca va al repo. Sin la misma firma, Android no deja instalar la versión encima de la que hay (y desinstalar borra los datos).
set -euo pipefail
ENTRA="$1"; SALE="$2"
HUELLA="5fcc024b8a340c0802650b49b2632dbb163f2a0192ad7b02c740d6245d35a321"   # certificado desde la versión 35 (es público); hasta la 33, 5caaa062…
BT="$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1)"
[ -n "${JXX_FIRMA:-}" ] || { echo "Falta JXX_FIRMA"; exit 1; }
"$BT/zipalign" -c -P 16 4 "$ENTRA" >/dev/null || { echo "La APK no está alineada"; exit 1; }
umask 077; TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
DATO="$(printf '%s\n' "$JXX_FIRMA" | grep -v '^#' | tr -d ' \r\n')"
export JXX_CLAVE="${DATO%%.*}"
printf '%s' "${DATO#*.}" | base64 -d > "$TMP/firma.p12" 2>/dev/null || { echo "JXX_FIRMA no está completa"; exit 1; }
"$BT/apksigner" sign --ks "$TMP/firma.p12" --ks-type PKCS12 --ks-key-alias jxxvault \
  --ks-pass env:JXX_CLAVE --key-pass env:JXX_CLAVE --out "$SALE" "$ENTRA" \
  || { rm -f "$SALE"; echo "No se pudo firmar: JXX_FIRMA no es la de la app"; exit 1; }
REAL="$("$BT/apksigner" verify --print-certs "$SALE" | sed -n 's/^Signer #1 certificate SHA-256 digest: //p')"
[ "$REAL" = "$HUELLA" ] || { rm -f "$SALE"; echo "La firma no es la de la app: $REAL"; exit 1; }
echo "Firmada con la firma de la app: $SALE"
