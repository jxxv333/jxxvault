package com.jxxv.jxxvault;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ComponentName;
import android.content.Intent;
import android.content.UriPermission;
import android.content.pm.ProviderInfo;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.provider.OpenableColumns;
import android.provider.Settings;
import android.service.notification.NotificationListenerService;
import android.util.Base64;
import android.view.HapticFeedbackConstants;
import android.view.View;
import androidx.activity.result.ActivityResult;
import androidx.core.app.NotificationManagerCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import org.json.JSONObject;

/**
 * Lo que entra en la app desde fuera: los avisos de Revolut apuntados por RevolutListenerService, el extracto que se
 * comparte con Jxxvault y el atajo «Apuntar gasto» del icono. La app lo recoge cuando ya has entrado.
 * Y lo que sale: la copia de seguridad (ya cifrada) al sitio que se elija con el selector de Android (guardar, reescribir).
 * Además abre Revolut para traer el extracto y da los toques de vibración de la app (toque).
 */
@CapacitorPlugin(name = "Captura")
public class CapturaPlugin extends Plugin {
    static final String ATAJO_GASTO = "com.jxxv.jxxvault.GASTO";
    private static final int MAX_BYTES = 8 * 1024 * 1024;
    // estáticos: sobreviven a que la página se recargue (bloqueo automático)
    private static String nombre, datos, aviso, accion;

    @Override
    public void load() {
        Avisos.alLlegar = () -> notifyListeners("avisos", new JSObject());
        Intent i = getActivity().getIntent();
        if (i != null && (i.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) == 0) recibir(i);
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        recibir(intent);
    }

    private void recibir(Intent i) {
        String a = i.getAction();
        if (ATAJO_GASTO.equals(a)) {
            accion = "gasto";
            notifyListeners("accion", new JSObject());
            return;
        }
        Uri uri = null;
        if (Intent.ACTION_SEND.equals(a)) uri = i.getParcelableExtra(Intent.EXTRA_STREAM);
        else if (Intent.ACTION_VIEW.equals(a)) uri = i.getData();
        if (uri == null || !"content".equals(uri.getScheme())) return;
        leer(uri);
        notifyListeners("archivo", new JSObject());
    }

    private void leer(Uri uri) {
        nombre = "extracto";
        datos = null;
        aviso = null;
        try (Cursor c = getContext().getContentResolver().query(uri, new String[] { OpenableColumns.DISPLAY_NAME }, null, null, null)) {
            if (c != null && c.moveToFirst() && c.getString(0) != null) nombre = c.getString(0);
        } catch (Exception ignored) {
            // sin nombre: se queda «extracto»
        }
        try (InputStream in = getContext().getContentResolver().openInputStream(uri)) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[65536];
            int n;
            while ((n = in.read(buf)) > 0) {
                out.write(buf, 0, n);
                if (out.size() > MAX_BYTES) {
                    aviso = "Ese archivo es demasiado grande para ser un extracto.";
                    return;
                }
            }
            datos = Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP);
        } catch (Exception e) {
            aviso = "No se pudo leer el archivo. Ábrelo desde Jxxvault con «Extracto».";
        }
    }

    private boolean permiso() {
        return NotificationManagerCompat.getEnabledListenerPackages(getContext()).contains(getContext().getPackageName());
    }

    private void reconectar() {
        if (permiso() && Build.VERSION.SDK_INT >= 24)
            NotificationListenerService.requestRebind(new ComponentName(getContext(), RevolutListenerService.class));
    }

    @PluginMethod
    public void estado(PluginCall call) {
        JSObject r = new JSObject();
        r.put("permiso", permiso());
        r.put("activo", Avisos.activo(getContext()));
        r.put("ultimo", Avisos.ultimo(getContext()));
        call.resolve(r);
    }

    @PluginMethod
    public void activar(PluginCall call) {
        String clave = call.getString("clave");
        if (clave == null || clave.length() < 100) {
            call.reject("Falta la clave");
            return;
        }
        Avisos.activar(getContext(), clave);
        reconectar();
        call.resolve();
    }

    @PluginMethod
    public void desactivar(PluginCall call) {
        Avisos.desactivar(getContext());
        call.resolve();
    }

    @PluginMethod
    public void leer(PluginCall call) {
        reconectar();
        JSArray l = new JSArray();
        for (String linea : Avisos.leer(getContext())) {
            try {
                l.put(new JSONObject(linea));
            } catch (Exception ignored) {
                l.put(new JSONObject());   // línea dañada: cuenta para borrarla
            }
        }
        JSObject r = new JSObject();
        r.put("avisos", l);
        call.resolve(r);
    }

    @PluginMethod
    public void quitar(PluginCall call) {
        try {
            Avisos.quitar(getContext(), call.getInt("n", 0));
            call.resolve();
        } catch (Exception e) {
            call.reject("No se pudo vaciar la cola");
        }
    }

    @PluginMethod
    public void archivo(PluginCall call) {
        JSObject r = new JSObject();
        if (datos != null) {
            r.put("name", nombre);
            r.put("data", datos);
        }
        if (aviso != null) r.put("error", aviso);
        datos = null;
        aviso = null;
        call.resolve(r);
    }

    @PluginMethod
    public void accion(PluginCall call) {
        JSObject r = new JSObject();
        if (accion != null) r.put("accion", accion);
        accion = null;
        call.resolve(r);
    }

    @PluginMethod
    public void abrirAcceso(PluginCall call) {
        abrir(call, new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS));
    }

    @PluginMethod
    public void abrirFicha(PluginCall call) {
        abrir(call, new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", getContext().getPackageName(), null)));
    }

    /** Abre la app de Revolut, para descargar allí el extracto. Falla si no está instalada. */
    @PluginMethod
    public void abrirRevolut(PluginCall call) {
        Intent i = getContext().getPackageManager().getLaunchIntentForPackage("com.revolut.revolut");
        if (i == null) call.reject("Revolut no está en este móvil");
        else abrir(call, i);
    }

    /** Un toque en el dedo, con los que ya trae el móvil: no pide permiso y no suena si la persona tiene la vibración quitada. */
    @PluginMethod(returnType = PluginMethod.RETURN_NONE)
    public void toque(PluginCall call) {
        String t = call.getString("t", "tecla");
        boolean r = Build.VERSION.SDK_INT >= Build.VERSION_CODES.R;
        int c;
        if ("paso".equals(t)) c = HapticFeedbackConstants.CLOCK_TICK;
        else if ("coge".equals(t)) c = HapticFeedbackConstants.LONG_PRESS;
        else if ("hecho".equals(t)) c = r ? HapticFeedbackConstants.CONFIRM : HapticFeedbackConstants.CONTEXT_CLICK;
        else if ("no".equals(t)) c = r ? HapticFeedbackConstants.REJECT : HapticFeedbackConstants.LONG_PRESS;
        else c = HapticFeedbackConstants.KEYBOARD_TAP;
        getActivity().runOnUiThread(() -> {
            View v = getBridge().getWebView();
            if (v != null) v.performHapticFeedback(c);
        });
    }

    private void abrir(PluginCall call, Intent i) {
        try {
            getActivity().startActivity(i);
            call.resolve();
        } catch (Exception e) {
            call.reject("No se pudieron abrir los ajustes");
        }
    }

    /* ---------- copia de seguridad ---------- */

    /** Pregunta dónde guardar la copia (Drive, una carpeta…) y la escribe. Con «fija», se queda el permiso para actualizar ese archivo. */
    @PluginMethod
    public void guardar(PluginCall call) {
        if (origen(call) == null) {
            call.reject("Falta la copia");
            return;
        }
        Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
        i.addCategory(Intent.CATEGORY_OPENABLE);
        i.setType("application/json");
        i.putExtra(Intent.EXTRA_TITLE, call.getString("name", "jxxvault-copia.json"));
        i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
        try {
            startActivityForResult(call, i, "guardado");
        } catch (ActivityNotFoundException e) {
            call.reject("Este móvil no tiene selector de archivos");
        }
    }

    @ActivityCallback
    private void guardado(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Uri destino = result.getResultCode() == Activity.RESULT_OK && result.getData() != null ? result.getData().getData() : null;
        if (destino == null) {
            call.reject("canceled");
            return;
        }
        int modo = Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION;
        execute(() -> {
            try {
                copiar(origen(call), destino);
                boolean fija = false;
                if (Boolean.TRUE.equals(call.getBoolean("fija", false))) {
                    try {
                        getContext().getContentResolver().takePersistableUriPermission(destino, modo);
                        fija = true;
                        soltarPermisos(destino);
                    } catch (SecurityException ignored) {
                        // ese sitio no deja guardar el permiso: la copia vale, pero no se podrá actualizar sola
                    }
                }
                JSObject r = new JSObject();
                r.put("uri", destino.toString());
                r.put("donde", donde(destino));
                r.put("fija", fija);
                call.resolve(r);
            } catch (Exception e) {
                call.reject("No se pudo escribir la copia");
            }
        });
    }

    /** Vuelve a escribir la copia en el archivo que se eligió con «guardar». */
    @PluginMethod
    public void reescribir(PluginCall call) {
        String destino = call.getString("destino");
        if (destino == null || origen(call) == null) {
            call.reject("Falta la copia");
            return;
        }
        try {
            copiar(origen(call), Uri.parse(destino));
            call.resolve();
        } catch (Exception e) {
            call.reject("No se pudo actualizar la copia");
        }
    }

    // solo se leen archivos de la caché de la app
    private File origen(PluginCall call) {
        String uri = call.getString("uri");
        String ruta = uri == null ? null : Uri.parse(uri).getPath();
        if (ruta == null) return null;
        try {
            File f = new File(ruta).getCanonicalFile();
            return f.isFile() && f.getPath().startsWith(getContext().getCacheDir().getCanonicalPath() + File.separator) ? f : null;
        } catch (IOException e) {
            return null;
        }
    }

    private void copiar(File origen, Uri destino) throws IOException {
        try (InputStream in = new FileInputStream(origen); OutputStream out = getContext().getContentResolver().openOutputStream(destino, "wt")) {
            if (out == null) throw new IOException("sin acceso");
            byte[] buf = new byte[65536];
            int n;
            while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
            out.flush();
        }
    }

    // solo hace falta el permiso del archivo de ahora
    private void soltarPermisos(Uri menos) {
        for (UriPermission p : getContext().getContentResolver().getPersistedUriPermissions()) {
            if (p.getUri().equals(menos)) continue;
            int modo = (p.isReadPermission() ? Intent.FLAG_GRANT_READ_URI_PERMISSION : 0) | (p.isWritePermission() ? Intent.FLAG_GRANT_WRITE_URI_PERMISSION : 0);
            getContext().getContentResolver().releasePersistableUriPermission(p.getUri(), modo);
        }
    }

    private String donde(Uri uri) {
        String a = uri.getAuthority() == null ? "" : uri.getAuthority();
        if (a.startsWith("com.google.android.apps.docs")) return "Google Drive";
        if (a.startsWith("com.android.externalstorage") || a.startsWith("com.android.providers.")) return "este móvil";
        ProviderInfo p = getContext().getPackageManager().resolveContentProvider(a, 0);
        return p == null ? "" : String.valueOf(p.loadLabel(getContext().getPackageManager()));
    }
}
