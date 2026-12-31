package com.jxxv.jxxvault;

import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.webkit.WebView;
import androidx.core.content.ContextCompat;
import androidx.core.content.pm.ShortcutInfoCompat;
import androidx.core.content.pm.ShortcutManagerCompat;
import androidx.core.graphics.drawable.IconCompat;
import com.getcapacitor.BridgeActivity;
import java.util.Collections;

/** Además de la app: registra CapturaPlugin (avisos de Revolut y extractos compartidos) y el atajo del icono. */
public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(CapturaPlugin.class);
        super.onCreate(savedInstanceState);
        // Sin barras de desplazamiento, como en las apps nativas: el WebView las dibuja al desplazar y la app no las necesita.
        if (getBridge() != null && getBridge().getWebView() != null) {
            WebView wv = getBridge().getWebView();
            wv.setVerticalScrollBarEnabled(false);
            wv.setHorizontalScrollBarEnabled(false);
            wv.setBackgroundColor(ContextCompat.getColor(this, R.color.fondo));   // hasta que se pinta la app, el mismo fondo que la ventana
        }
        // Al cambiar de app, la miniatura de «recientes» no enseña tus importes (las capturas de pantalla siguen funcionando).
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) setRecentsScreenshotEnabled(false);
        atajos();
    }

    // Mantener pulsado el icono: «Apuntar gasto» (pide la contraseña o la huella antes, como siempre)
    private void atajos() {
        try {
            ShortcutInfoCompat gasto = new ShortcutInfoCompat.Builder(this, "gasto")
                    .setShortLabel("Apuntar gasto")
                    .setIcon(IconCompat.createWithResource(this, R.drawable.ic_sc_gasto))
                    .setIntent(new Intent(this, MainActivity.class).setAction(CapturaPlugin.ATAJO_GASTO))
                    .build();
            ShortcutManagerCompat.setDynamicShortcuts(this, Collections.singletonList(gasto));
        } catch (Exception e) {
            android.util.Log.w("Jxxvault", "Sin atajos en el icono", e);
        }
    }
}
