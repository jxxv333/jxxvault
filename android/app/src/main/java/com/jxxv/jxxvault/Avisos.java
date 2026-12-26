package com.jxxv.jxxvault;

import android.content.Context;
import android.content.SharedPreferences;
import android.util.Base64;
import java.io.BufferedReader;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.OutputStreamWriter;
import java.io.Writer;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;
import org.json.JSONObject;

/**
 * La cola de avisos de Revolut: lo que el servicio apunta y la app recoge al entrar. Cada aviso va cerrado (ver Sobre) en
 * una línea de noBackupFilesDir/avisos.jsonl, que Android no copia a ninguna parte. Solo se guardan los avisos que llevan
 * un importe: publicidad, códigos de acceso y demás se descartan aquí mismo.
 */
final class Avisos {
    static final String REVOLUT = "com.revolut.revolut";
    private static final String PREFS = "avisos", FILE = "avisos.jsonl";
    private static final int MAX = 500;
    private static final Pattern IMPORTE = Pattern.compile("(€|\\$|£|\\bEUR\\b|\\bUSD\\b|\\bGBP\\b|\\bCHF\\b)\\s?\\d|\\d\\s?(€|\\$|£|EUR\\b|USD\\b|GBP\\b|CHF\\b)");
    static volatile Runnable alLlegar;   // la app abierta se entera al momento

    private Avisos() {}

    private static SharedPreferences prefs(Context c) { return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE); }
    private static File cola(Context c) { return new File(c.getNoBackupFilesDir(), FILE); }

    static boolean activo(Context c) { return prefs(c).getString("clave", null) != null; }
    static long ultimo(Context c) { return prefs(c).getLong("ultimo", 0); }

    static void activar(Context c, String claveBase64) { prefs(c).edit().putString("clave", claveBase64).apply(); }

    static synchronized void desactivar(Context c) {
        prefs(c).edit().clear().apply();
        //noinspection ResultOfMethodCallIgnored
        cola(c).delete();
    }

    static synchronized void apuntar(Context c, String id, long cuando, String titulo, String texto) {
        String clave = prefs(c).getString("clave", null);
        if (clave == null) return;
        String todo = titulo + "\n" + texto;
        if (!IMPORTE.matcher(todo).find()) return;
        try {
            // el mismo aviso puede llegar dos veces (actualización, reconexión del servicio)
            String huella = huella(id + "|" + todo);
            String vistos = prefs(c).getString("vistos", "");
            if (vistos.contains(huella)) return;
            JSONObject o = new JSONObject().put("at", cuando).put("title", titulo).put("text", texto);
            byte[][] s = Sobre.cerrar(Base64.decode(clave, Base64.DEFAULT), o.toString().getBytes(StandardCharsets.UTF_8));
            JSONObject linea = new JSONObject().put("k", b64(s[0])).put("iv", b64(s[1])).put("ct", b64(s[2]));
            List<String> lineas = leer(c);
            lineas.add(linea.toString());
            while (lineas.size() > MAX) lineas.remove(0);
            escribir(c, lineas);
            vistos = huella + "," + vistos;
            if (vistos.length() > 4000) vistos = vistos.substring(0, 4000);
            prefs(c).edit().putString("vistos", vistos).putLong("ultimo", cuando).apply();
        } catch (Exception e) {
            android.util.Log.w("Jxxvault", "No se pudo guardar un aviso", e);
            return;
        }
        Runnable r = alLlegar;
        if (r != null) r.run();
    }

    static synchronized List<String> leer(Context c) {
        List<String> out = new ArrayList<>();
        File f = cola(c);
        if (!f.exists()) return out;
        try (BufferedReader r = new BufferedReader(new InputStreamReader(new FileInputStream(f), StandardCharsets.UTF_8))) {
            String l;
            while ((l = r.readLine()) != null) if (!l.isEmpty()) out.add(l);
        } catch (IOException e) {
            android.util.Log.w("Jxxvault", "No se pudo leer la cola de avisos", e);
        }
        return out;
    }

    /** Quita los n primeros: los que la app ya ha guardado (lo llegado mientras tanto se queda). */
    static synchronized void quitar(Context c, int n) throws IOException {
        List<String> l = leer(c);
        escribir(c, l.subList(Math.min(Math.max(n, 0), l.size()), l.size()));
    }

    private static void escribir(Context c, List<String> lineas) throws IOException {
        File f = cola(c), tmp = new File(f.getPath() + ".tmp");
        try (Writer w = new OutputStreamWriter(new FileOutputStream(tmp), StandardCharsets.UTF_8)) {
            for (String l : lineas) w.write(l + "\n");
        }
        if (!tmp.renameTo(f)) throw new IOException("No se pudo guardar la cola de avisos");
    }

    private static String b64(byte[] b) { return Base64.encodeToString(b, Base64.NO_WRAP); }

    private static String huella(String s) throws Exception {
        byte[] d = MessageDigest.getInstance("SHA-256").digest(s.getBytes(StandardCharsets.UTF_8));
        return Base64.encodeToString(d, 0, 9, Base64.NO_WRAP);
    }
}
