#!/usr/bin/env bash
# Firma la APK con la firma de siempre y comprueba que lo es. La contraseña llega solo por la variable JXX_KEYSTORE_PASSWORD.
#   scripts/firmar.sh sin-firmar.apk jxxvault-35.apk
# Sin la misma firma, Android no deja instalar la versión encima de la que hay (y desinstalar borra los datos).
set -euo pipefail
ENTRA="$1"; SALE="$2"
HUELLA="${JXX_HUELLA:-5caaa062a933c5894af1469a854bed80072de9621be7fd52373fed5aaba247c3}"   # certificado de las versiones ya instaladas (es público)
BT="$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1)"
[ -n "${JXX_KEYSTORE_PASSWORD:-}" ] || { echo "Falta JXX_KEYSTORE_PASSWORD"; exit 1; }
"$BT/zipalign" -c -P 16 4 "$ENTRA" >/dev/null || { echo "La APK no está alineada"; exit 1; }
"$BT/apksigner" sign --ks "${JXX_KEYSTORE:-firma/jxxvault.p12}" --ks-type PKCS12 --ks-key-alias jxxvault \
  --ks-pass env:JXX_KEYSTORE_PASSWORD --key-pass env:JXX_KEYSTORE_PASSWORD --out "$SALE" "$ENTRA" \
  || { rm -f "$SALE"; echo "No se pudo firmar: la contraseña no es la de firma/jxxvault.p12"; exit 1; }
REAL="$("$BT/apksigner" verify --print-certs "$SALE" | sed -n 's/^Signer #1 certificate SHA-256 digest: //p')"
[ "$REAL" = "$HUELLA" ] || { rm -f "$SALE"; echo "La firma no es la de siempre: $REAL"; exit 1; }
echo "Firmada con la firma de siempre: $SALE"
