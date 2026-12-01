import {useCallback, useEffect, useRef, useState} from 'react';
import type {ClinicData, InAppAlert, NotificationPrefs} from '../types/dental';
import {today} from '../lib/utils';

const PREFS_KEY = 'dental_notif_prefs';

export const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  notificationsEnabled: true,
  reminderMinutes: 30,
  lowStockAlerts: true,
  backupAlerts: true,
  quietHoursStart: '21:00',
  quietHoursEnd: '07:00',
};

function isInQuietHours(start: string, end: string): boolean {
  const now = new Date();
  const cur = now.getHours() * 60 + now.getMinutes();
  const [sh, sm] = start.split(':').map(Number);
  const [eh, em] = end.split(':').map(Number);
  const sMin = (sh || 0) * 60 + (sm || 0);
  const eMin = (eh || 0) * 60 + (em || 0);
  if (sMin === eMin) return false;
  if (sMin < eMin) return cur >= sMin && cur < eMin;
  return cur >= sMin || cur < eMin;
}

async function dispatchSystemNotification(title: string, body: string, tag: string) {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
  try {
    const iconUrl = `${import.meta.env.BASE_URL}pwa-192x192.png`;
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.ready;
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, {
          body,
          tag,
          icon: iconUrl,
          badge: iconUrl,
        });
        return;
      }
    }
    new Notification(title, {body, tag, icon: iconUrl});
  } catch {
    // Notification blocked by OS policy
  }
}

export function useNotificationPrefs() {
  const [prefs, setPrefs] = useState<NotificationPrefs>(() => {
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      if (raw) return {...DEFAULT_NOTIFICATION_PREFS, ...JSON.parse(raw)};
    } catch {
      // Ignore
    }
    return DEFAULT_NOTIFICATION_PREFS;
  });

  const updatePrefs = useCallback((next: Partial<NotificationPrefs>) => {
    setPrefs((prev) => {
      const updated = {...prev, ...next};
      try {
        localStorage.setItem(PREFS_KEY, JSON.stringify(updated));
      } catch {
        // Ignore
      }
      return updated;
    });
  }, []);

  return {prefs, updatePrefs};
}

export function usePushNotifications(
  data: ClinicData,
  prefs: NotificationPrefs,
  updatePrefs: (next: Partial<NotificationPrefs>) => void,
) {
  const [permission, setPermission] = useState<NotificationPermission>(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'default',
  );

  const [alerts, setAlerts] = useState<InAppAlert[]>([]);
  const firedKeysRef = useRef<Set<string>>(new Set());

  const requestPermission = useCallback(async () => {
    if (typeof Notification === 'undefined') return 'denied' as NotificationPermission;
    const res = await Notification.requestPermission();
    setPermission(res);
    if (res === 'granted') {
      updatePrefs({notificationsEnabled: true});
    }
    return res;
  }, [updatePrefs]);

  const pushAlert = useCallback(
    async (
      key: string,
      title: string,
      body: string,
      kind: InAppAlert['kind'],
      forceNotify = false,
    ) => {
      if (!forceNotify && firedKeysRef.current.has(key)) return;
      firedKeysRef.current.add(key);

      setAlerts((prev) => [
        {
          id: `${key}_${Date.now()}`,
          title,
          body,
          kind,
          createdAt: new Date().toLocaleTimeString('es-PY', {hour: '2-digit', minute: '2-digit'}),
          read: false,
        },
        ...prev.slice(0, 29),
      ]);

      const quiet = isInQuietHours(prefs.quietHoursStart, prefs.quietHoursEnd);
      if (prefs.notificationsEnabled && (!quiet || forceNotify)) {
        await dispatchSystemNotification(title, body, key);
      }
    },
    [prefs.notificationsEnabled, prefs.quietHoursEnd, prefs.quietHoursStart],
  );

  const sendTestNotification = useCallback(async () => {
    if (typeof Notification === 'undefined') {
      return {ok: false, reason: 'Este navegador no soporta notificaciones push.'};
    }
    let perm = Notification.permission;
    if (perm === 'default') {
      perm = await requestPermission();
    }
    if (perm !== 'granted') {
      return {
        ok: false,
        reason: 'Permiso denegado. Habilitalo en los ajustes del navegador o sistema.',
      };
    }
    await pushAlert(
      `test_${Date.now()}`,
      'SaludMax — Prueba de notificación',
      'Las notificaciones push personalizadas están activas en este dispositivo.',
      'system',
      true,
    );
    return {ok: true};
  }, [pushAlert, requestPermission]);

  const markAllRead = useCallback(() => {
    setAlerts((prev) => prev.map((a) => ({...a, read: true})));
  }, []);

  // Periodic scheduler for appointment reminders & low stock alerts
  useEffect(() => {
    const evaluate = () => {
      const dToday = today();
      const nowMs = Date.now();
      const patientName = (pid: string) =>
        data.pts.find((p) => p.id === pid)?.nom || 'Paciente';

      if (prefs.reminderMinutes > 0) {
        for (const ap of data.ap) {
          if (ap.done || ap.date !== dToday || !ap.time) continue;
          const apTime = new Date(`${ap.date}T${ap.time}:00`).getTime();
          if (Number.isNaN(apTime)) continue;
          const diffMin = Math.round((apTime - nowMs) / 60000);
          if (diffMin >= 0 && diffMin <= prefs.reminderMinutes) {
            void pushAlert(
              `ap_${ap.id}_${ap.date}`,
              `Cita próxima en ${diffMin === 0 ? 'unos momentos' : `${diffMin} min`}`,
              `${patientName(ap.pid)} · ${ap.time} · ${ap.mot || 'Control'}`,
              'appointment',
            );
          }
        }
      }

      if (prefs.lowStockAlerts) {
        const lowItems = data.sup.filter((s) => Number(s.q) <= Number(s.min));
        for (const s of lowItems) {
          void pushAlert(
            `low_${s.id}_${s.q}`,
            `Stock bajo: ${s.n}`,
            `Quedan ${s.q} unidades (mínimo configurado: ${s.min}).`,
            'stock',
          );
        }
      }
    };

    evaluate();
    const timer = window.setInterval(evaluate, 60000);
    return () => window.clearInterval(timer);
  }, [data.ap, data.pts, data.sup, prefs.lowStockAlerts, prefs.reminderMinutes, pushAlert]);

  const unreadCount = alerts.filter((a) => !a.read).length;

  return {
    prefs,
    updatePrefs,
    permission,
    requestPermission,
    alerts,
    unreadCount,
    markAllRead,
    pushAlert,
    sendTestNotification,
  };
}
