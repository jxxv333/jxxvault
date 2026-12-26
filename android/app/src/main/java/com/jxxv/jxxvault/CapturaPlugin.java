package com.jxxv.jxxvault;

import android.content.ComponentName;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.provider.OpenableColumns;
import android.provider.Settings;
import android.service.notification.NotificationListenerService;
import android.util.Base64;
import androidx.core.app.NotificationManagerCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import org.json.JSONObject;

/**
 * Lo que entra en la app desde fuera: los avisos de Revolut apuntados por RevolutListenerService, el extracto que se
 * comparte con Jxxvault y el atajo «Apuntar gasto» del icono. La app lo recoge cuando ya has entrado.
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

    private void abrir(PluginCall call, Intent i) {
        try {
            getActivity().startActivity(i);
            call.resolve();
        } catch (Exception e) {
            call.reject("No se pudieron abrir los ajustes");
        }
    }
}
