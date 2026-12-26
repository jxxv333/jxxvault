package com.jxxv.jxxvault;

import android.app.Notification;
import android.os.Bundle;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;

/**
 * Lee los avisos de la app de Revolut (y de ninguna otra) y apunta los que llevan un importe. Solo funciona si la persona
 * le da «Acceso a notificaciones» en los ajustes del móvil y activa la opción en Jxxvault.
 */
public class RevolutListenerService extends NotificationListenerService {
    @Override
    public void onListenerConnected() {
        // lo que llegó mientras el servicio no estaba conectado y aún está en la barra
        try {
            StatusBarNotification[] hay = getActiveNotifications();
            if (hay != null) for (StatusBarNotification s : hay) apuntar(s);
        } catch (Exception e) {
            android.util.Log.w("Jxxvault", "No se pudieron leer los avisos pendientes", e);
        }
    }

    @Override
    public void onNotificationPosted(StatusBarNotification sbn) { apuntar(sbn); }

    private void apuntar(StatusBarNotification sbn) {
        if (sbn == null || !Avisos.REVOLUT.equals(sbn.getPackageName())) return;
        Notification n = sbn.getNotification();
        if (n == null || (n.flags & Notification.FLAG_GROUP_SUMMARY) != 0 || n.extras == null) return;
        Bundle x = n.extras;
        CharSequence titulo = x.getCharSequence(Notification.EXTRA_TITLE);
        CharSequence texto = x.getCharSequence(Notification.EXTRA_BIG_TEXT);
        if (texto == null) texto = x.getCharSequence(Notification.EXTRA_TEXT);
        long cuando = n.when > 0 ? n.when : sbn.getPostTime();
        Avisos.apuntar(getApplicationContext(), sbn.getKey() + "|" + n.when, cuando,
                titulo == null ? "" : titulo.toString(), texto == null ? "" : texto.toString());
    }
}
