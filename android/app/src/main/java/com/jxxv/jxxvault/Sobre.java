package com.jxxv.jxxvault;

import java.security.GeneralSecurityException;
import java.security.KeyFactory;
import java.security.PublicKey;
import java.security.SecureRandom;
import java.security.spec.MGF1ParameterSpec;
import java.security.spec.X509EncodedKeySpec;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.OAEPParameterSpec;
import javax.crypto.spec.PSource;

/**
 * Cierra un texto para que solo pueda abrirlo la app con la contraseña puesta: AES-GCM con una clave nueva cada vez y esa
 * clave cifrada con la clave pública de la app (RSA-OAEP con SHA-256, como WebCrypto). La privada va dentro de los datos
 * cifrados, así que el servicio puede apuntar avisos con el móvil bloqueado pero no puede leer nada de lo apuntado.
 * Sin clases de Android para poder probarlo en el ordenador (tests/sobre.test.cjs).
 */
public final class Sobre {
    private Sobre() {}

    /** Devuelve {clave cifrada, iv, texto cifrado con su etiqueta}. */
    public static byte[][] cerrar(byte[] spki, byte[] texto) throws GeneralSecurityException {
        PublicKey publica = KeyFactory.getInstance("RSA").generatePublic(new X509EncodedKeySpec(spki));
        KeyGenerator kg = KeyGenerator.getInstance("AES");
        kg.init(256);
        SecretKey clave = kg.generateKey();
        byte[] iv = new byte[12];
        new SecureRandom().nextBytes(iv);
        Cipher aes = Cipher.getInstance("AES/GCM/NoPadding");
        aes.init(Cipher.ENCRYPT_MODE, clave, new GCMParameterSpec(128, iv));
        byte[] ct = aes.doFinal(texto);
        Cipher rsa = Cipher.getInstance("RSA/ECB/OAEPWithSHA-256AndMGF1Padding");
        rsa.init(Cipher.ENCRYPT_MODE, publica,
                new OAEPParameterSpec("SHA-256", "MGF1", MGF1ParameterSpec.SHA256, PSource.PSpecified.DEFAULT));
        return new byte[][] { rsa.doFinal(clave.getEncoded()), iv, ct };
    }
}
