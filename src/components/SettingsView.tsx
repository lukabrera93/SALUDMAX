import React, {useState} from 'react';
import type {User} from 'firebase/auth';
import {
  Bell,
  CheckCircle2,
  Cloud,
  Download,
  HardDriveUpload,
  Laptop,
  Lock,
  LogIn,
  LogOut,
  Monitor,
  Moon,
  RotateCcw,
  Share,
  ShieldCheck,
  Smartphone,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import type {VaultStatus} from '../hooks/useClinicSync';
import {usePWAInstall} from '../hooks/usePWAInstall';
import type {
  ClinicConfig,
  ClinicData,
  CloudBackupMeta,
  LinkedDeviceInfo,
  NotificationPrefs,
  ThemeMode,
} from '../types/dental';

interface Props {
  data: ClinicData;
  user: User | null;
  vaultStatus: VaultStatus;
  backups: CloudBackupMeta[];
  devices: LinkedDeviceInfo[];
  currentDeviceId: string;
  themeMode: ThemeMode;
  notificationPrefs: NotificationPrefs;
  notificationPermission: NotificationPermission;
  isBusy: boolean;
  onChangeTheme: (mode: ThemeMode) => void;
  onSaveConfig: (cfg: ClinicConfig) => Promise<void>;
  onSignInGoogle: () => Promise<void>;
  onSignOutGoogle: () => Promise<void>;
  onLockVault: () => Promise<void>;
  onCreateBackup: () => Promise<void>;
  onRestoreBackup: (b: CloudBackupMeta) => Promise<void>;
  onDeleteBackup: (id: string) => Promise<void>;
  onImportJson: (raw: Partial<ClinicData>) => Promise<void>;
  onUpdateNotificationPrefs: (next: Partial<NotificationPrefs>) => void;
  onRequestNotificationPermission: () => Promise<NotificationPermission>;
  onSendTestNotification: () => Promise<{ok: boolean; reason?: string}>;
  onToast: (msg: string) => void;
}

export const SettingsView: React.FC<Props> = ({
  data,
  user,
  vaultStatus,
  backups,
  devices,
  currentDeviceId,
  themeMode,
  notificationPrefs,
  notificationPermission,
  isBusy,
  onChangeTheme,
  onSaveConfig,
  onSignInGoogle,
  onSignOutGoogle,
  onLockVault,
  onCreateBackup,
  onRestoreBackup,
  onDeleteBackup,
  onImportJson,
  onUpdateNotificationPrefs,
  onRequestNotificationPermission,
  onSendTestNotification,
  onToast,
}) => {
  const [name, setName] = useState(data.cfg.name || 'SaludMax');
  const [docName, setDocName] = useState(data.cfg.doc);
  const [topPct, setTopPct] = useState(String(data.cfg.top || 28));
  const [autoHours, setAutoHours] = useState(String(data.cfg.autoBackupHours || 12));
  const [installGuide, setInstallGuide] = useState<'pc' | 'android' | 'ios' | null>(null);

  const {isInstallable, isInstalled, install} = usePWAInstall();

  const handleInstallPC = async () => {
    if (isInstallable) {
      const ok = await install();
      if (ok) {
        onToast('SaludMax instalada en tu PC');
        return;
      }
    }
    setInstallGuide('pc');
  };

  const handleInstallAndroid = async () => {
    if (isInstallable) {
      const ok = await install();
      if (ok) {
        onToast('SaludMax instalada en tu móvil');
        return;
      }
    }
    setInstallGuide('android');
  };

  const handleSaveClinic = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSaveConfig({
      ...data.cfg,
      name: name.trim() || 'SaludMax',
      doc: docName.trim(),
      top: Number(topPct) || 28,
      autoBackupHours: Number(autoHours) || 12,
    });
    onToast('Ajustes guardados');
  };

  const handleRxUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const w = Math.min(900, img.width);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = (img.height * w) / img.width;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const rx = canvas.toDataURL('image/jpeg', 0.8);
        void onSaveConfig({
          ...data.cfg,
          rx,
        }).then(() => onToast('Diseño de receta cargado'));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleExportLocal = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `saludmax-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onToast('Respaldo local descargado');
  };

  const handleImportLocal = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<ClinicData>;
        await onImportJson(parsed);
        onToast('Datos importados correctamente');
      } catch {
        onToast('Archivo JSON inválido');
      }
    };
    reader.readAsText(file);
  };

  const handleTestPush = async () => {
    const res = await onSendTestNotification();
    if (res.ok) {
      onToast('Notificación de prueba enviada');
    } else if (res.reason) {
      onToast(res.reason);
    }
  };

  return (
    <div className="space-y-5">
      <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
        Ajustes y seguridad
      </h2>

      {/* Google Account & E2EE Sync */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Cuenta Google, sincronización y cifrado E2EE
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {user
                  ? `${user.email} · Sincronización en tiempo real con Firestore (${
                      vaultStatus === 'unlocked' ? 'Cifrado AES-256-GCM activo' : 'Bóveda bloqueada'
                    })`
                  : 'Conectá Google para sincronizar entre PC, iOS y Android.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!user ? (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => void onSignInGoogle()}
                className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>Conectar con Google</span>
              </button>
            ) : (
              <>
                {vaultStatus === 'unlocked' && (
                  <button
                    type="button"
                    onClick={() => void onLockVault()}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-500 cursor-pointer"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>Bloquear bóveda</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void onSignOutGoogle()}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-red-200 dark:border-red-900/60 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Cerrar sesión</span>
                </button>
              </>
            )}
          </div>
        </div>

        {user && devices.length > 0 && (
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
            <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
              Dispositivos vinculados ({devices.length})
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {devices.map((dev) => (
                <div
                  key={dev.id}
                  className="flex items-center gap-3 rounded-xl border border-slate-200 dark:border-slate-800 px-3 py-2.5"
                >
                  {dev.platform === 'ios' || dev.platform === 'android' ? (
                    <Smartphone className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                  ) : (
                    <Laptop className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {dev.deviceName}
                      {dev.id === currentDeviceId ? ' (Este dispositivo)' : ''}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {dev.platform.toUpperCase()} · Push:{' '}
                      {dev.notificationsEnabled ? 'Activo' : 'Desactivado'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Install on PC & Mobile inside Ajustes */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Instalar SaludMax en PC y Móvil
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Instalá la aplicación en tu computadora o teléfono para trabajar sin internet y sincronizar automáticamente al reconectar.
            </p>
          </div>
          {isInstalled && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-4 h-4" />
              <span>Instalada en este dispositivo</span>
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* Option 1: Install on PC */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 flex items-center justify-center shrink-0">
                <Monitor className="w-4 h-4" />
              </div>
              <div>
                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Versión completa para PC
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Windows, macOS o Linux (Chrome, Edge). Acceso directo de escritorio y modo offline.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void handleInstallPC()}
              className="min-h-[42px] w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>{isInstallable ? 'Instalar en PC ahora' : 'Instalar en PC'}</span>
            </button>
          </div>

          {/* Option 2: Install on Mobile */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 flex items-center justify-center shrink-0">
                <Smartphone className="w-4 h-4" />
              </div>
              <div>
                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Versión móvil (Android e iOS)
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  App simple en pantalla de inicio con modo sin conexión y notificaciones push.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => void handleInstallAndroid()}
                className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-teal-500 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                <span>Android</span>
              </button>
              <button
                type="button"
                onClick={() => setInstallGuide('ios')}
                className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-teal-500 transition-colors cursor-pointer"
              >
                <Share className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                <span>iPhone / iOS</span>
              </button>
            </div>
          </div>
        </div>

        {/* Theme Switch */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Tema de interfaz
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Claro, oscuro o automático según el sistema.
            </p>
          </div>
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
            {(
              [
                ['light', 'Claro', Sun],
                ['dark', 'Oscuro', Moon],
                ['system', 'Sistema', Monitor],
              ] as const
            ).map(([k, label, Icon]) => (
              <button
                key={k}
                type="button"
                onClick={() => onChangeTheme(k)}
                className={`min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  themeMode === k
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Custom Push Notifications */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 flex items-center justify-center shrink-0">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Notificaciones push personalizadas
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Estado del permiso:{' '}
                <strong className="text-slate-700 dark:text-slate-200">
                  {notificationPermission === 'granted'
                    ? 'Concedido'
                    : notificationPermission === 'denied'
                    ? 'Bloqueado'
                    : 'Pendiente'}
                </strong>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {notificationPermission !== 'granted' && (
              <button
                type="button"
                onClick={() => void onRequestNotificationPermission()}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 cursor-pointer"
              >
                Activar notificaciones
              </button>
            )}
            <button
              type="button"
              onClick={() => void handleTestPush()}
              className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-500 cursor-pointer"
            >
              Enviar notificación de prueba
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Recordar citas antes de (minutos)
            <select
              value={notificationPrefs.reminderMinutes}
              onChange={(e) =>
                onUpdateNotificationPrefs({reminderMinutes: Number(e.target.value)})
              }
              className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value={0}>Desactivado</option>
              <option value={15}>15 minutos antes</option>
              <option value={30}>30 minutos antes</option>
              <option value={60}>1 hora antes</option>
              <option value={120}>2 horas antes</option>
            </select>
          </label>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Inicio horario de silencio
            <input
              type="time"
              value={notificationPrefs.quietHoursStart}
              onChange={(e) =>
                onUpdateNotificationPrefs({quietHoursStart: e.target.value})
              }
              className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </label>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Fin horario de silencio
            <input
              type="time"
              value={notificationPrefs.quietHoursEnd}
              onChange={(e) =>
                onUpdateNotificationPrefs({quietHoursEnd: e.target.value})
              }
              className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </label>
        </div>

        <div className="flex flex-wrap gap-5 pt-1">
          <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={notificationPrefs.lowStockAlerts}
              onChange={(e) =>
                onUpdateNotificationPrefs({lowStockAlerts: e.target.checked})
              }
              className="rounded border-slate-300 dark:border-slate-700 text-teal-600"
            />
            <span>Alertas de stock bajo en insumos</span>
          </label>
          <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={notificationPrefs.backupAlerts}
              onChange={(e) =>
                onUpdateNotificationPrefs({backupAlerts: e.target.checked})
              }
              className="rounded border-slate-300 dark:border-slate-700 text-teal-600"
            />
            <span>Avisar al completar respaldos automáticos</span>
          </label>
        </div>
      </section>

      {/* Automated Cloud Backups & Local Export */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 flex items-center justify-center shrink-0">
              <Cloud className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Respaldos automáticos en la nube y copias locales
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Copias comprimidas y cifradas (E2EE) guardadas automáticamente en Firestore.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {user && vaultStatus === 'unlocked' && (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => void onCreateBackup()}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 cursor-pointer"
              >
                <Cloud className="w-3.5 h-3.5" />
                <span>Crear respaldo ahora</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleExportLocal}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-500 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Exportar JSON</span>
            </button>
            <label className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-500 cursor-pointer">
              <HardDriveUpload className="w-3.5 h-3.5" />
              <span>Importar JSON</span>
              <input
                type="file"
                accept="application/json"
                onChange={handleImportLocal}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {user && vaultStatus === 'unlocked' && (
          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            {backups.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-2">
                Todavía no hay respaldos en la nube. Se generará uno automáticamente al registrar datos.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {backups.slice(0, 8).map((b) => (
                  <div
                    key={b.id}
                    className="py-2.5 flex flex-wrap items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {b.label}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                        {new Date(b.createdAt).toLocaleString('es-PY')} · {b.recordCount}{' '}
                        registros · {b.trigger === 'auto' ? 'Automático' : 'Manual'}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void onRestoreBackup(b)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:border-teal-500 cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Restaurar</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void onDeleteBackup(b.id)}
                        className="p-1.5 rounded-lg text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                        aria-label="Eliminar respaldo"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Clinic Settings & Prescription Design */}
      <form
        onSubmit={handleSaveClinic}
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4"
      >
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Consultorio y diseño de receta
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Nombre del consultorio
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </label>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Profesional
            <input
              type="text"
              value={docName}
              onChange={(e) => setDocName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </label>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Margen superior de receta (% desde arriba)
            <input
              type="number"
              value={topPct}
              onChange={(e) => setTopPct(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </label>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Frecuencia de respaldo automático (horas)
            <input
              type="number"
              min="1"
              max="168"
              value={autoHours}
              onChange={(e) => setAutoHours(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </label>
        </div>

        <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Foto de receta membretada (opcional)
            <input
              type="file"
              accept="image/*"
              onChange={handleRxUpload}
              className="mt-1 block w-full text-xs text-slate-600 dark:text-slate-400 file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-teal-50 file:text-teal-700 dark:file:bg-teal-950 dark:file:text-teal-300 hover:file:bg-teal-100 cursor-pointer"
            />
          </label>
          {data.cfg.rx && (
            <div className="flex items-start gap-4 pt-2">
              <img
                src={data.cfg.rx}
                alt="Diseño de receta"
                referrerPolicy="no-referrer"
                className="max-w-[140px] rounded-lg border border-slate-200 dark:border-slate-700"
              />
              <button
                type="button"
                onClick={() => void onSaveConfig({...data.cfg, rx: ''})}
                className="px-3 py-1.5 rounded-xl border border-red-200 dark:border-red-900/60 text-xs font-semibold text-red-600 dark:text-red-400 cursor-pointer"
              >
                Quitar diseño
              </button>
            </div>
          )}
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="min-h-[42px] px-5 py-2 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 cursor-pointer"
          >
            Guardar ajustes
          </button>
        </div>
      </form>

      {/* Install Instructions Modal (PC / Android / iOS) */}
      {installGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {installGuide === 'pc' && 'Instalar SaludMax en PC'}
                {installGuide === 'android' && 'Instalar SaludMax en Android'}
                {installGuide === 'ios' && 'Instalar SaludMax en iPhone / iPad'}
              </h3>
              <button
                type="button"
                onClick={() => setInstallGuide(null)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 min-h-[40px] min-w-[40px] flex items-center justify-center cursor-pointer"
                aria-label="Cerrar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {installGuide === 'pc' && (
              <ol className="mt-3 space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-xs font-semibold text-teal-600 dark:text-teal-400 mt-0.5">
                    01.
                  </span>
                  <span>
                    Abrí SaludMax en una pestaña directa de <strong>Google Chrome</strong> o <strong>Microsoft Edge</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-xs font-semibold text-teal-600 dark:text-teal-400 mt-0.5">
                    02.
                  </span>
                  <span>
                    En la barra de direcciones (arriba a la derecha), hacé clic en el ícono de <strong>Instalar SaludMax</strong> o en el menú ⋮ → <strong>Guardar y compartir → Instalar aplicación</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-xs font-semibold text-teal-600 dark:text-teal-400 mt-0.5">
                    03.
                  </span>
                  <span>
                    Se creará un acceso directo en tu escritorio y podrás abrirla incluso sin conexión a internet.
                  </span>
                </li>
              </ol>
            )}

            {installGuide === 'android' && (
              <ol className="mt-3 space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-xs font-semibold text-teal-600 dark:text-teal-400 mt-0.5">
                    01.
                  </span>
                  <span>
                    Abrí SaludMax en <strong>Google Chrome</strong> desde tu teléfono Android.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-xs font-semibold text-teal-600 dark:text-teal-400 mt-0.5">
                    02.
                  </span>
                  <span>
                    Tocá el menú de tres puntos <strong>⋮</strong> arriba a la derecha y elegí <strong>Instalar aplicación</strong> (o <strong>Agregar a la pantalla principal</strong>).
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-xs font-semibold text-teal-600 dark:text-teal-400 mt-0.5">
                    03.
                  </span>
                  <span>
                    Confirmá la instalación para usar SaludMax sin internet y recibir notificaciones push.
                  </span>
                </li>
              </ol>
            )}

            {installGuide === 'ios' && (
              <ol className="mt-3 space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-xs font-semibold text-teal-600 dark:text-teal-400 mt-0.5">
                    01.
                  </span>
                  <span>
                    Abrí SaludMax en <strong>Safari</strong> en tu iPhone o iPad.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-xs font-semibold text-teal-600 dark:text-teal-400 mt-0.5">
                    02.
                  </span>
                  <span>
                    Tocá el botón <strong className="inline-flex items-center gap-1"><Share className="w-3.5 h-3.5 inline" /> Compartir</strong> en la barra inferior y elegí <strong>Agregar a inicio</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-xs font-semibold text-teal-600 dark:text-teal-400 mt-0.5">
                    03.
                  </span>
                  <span>
                    Abrí SaludMax desde el ícono de tu pantalla de inicio para usarla sin conexión y habilitar notificaciones push (iOS 16.4+).
                  </span>
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setInstallGuide(null)}
              className="mt-5 w-full min-h-[44px] rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 transition-colors cursor-pointer"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
