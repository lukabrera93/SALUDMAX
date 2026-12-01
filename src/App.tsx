import React, {useEffect, useRef, useState} from 'react';
import {
  Bell,
  Calendar,
  ChevronRight,
  CloudOff,
  FileText,
  FlaskConical,
  Home,
  LayoutGrid,
  Lock,
  Monitor,
  Moon,
  Package,
  Receipt,
  RefreshCw,
  Settings,
  ShieldCheck,
  Smartphone,
  Sun,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import {AgendaView} from './components/AgendaView';
import {BalanceView} from './components/BalanceView';
import {BudgetsView} from './components/BudgetsView';
import {ErrorBoundary} from './components/ErrorBoundary';
import {HomeView} from './components/HomeView';
import {LoginScreen} from './components/LoginScreen';
import {PWAInstallButton} from './components/PWAInstallButton';
import {PatientsView} from './components/PatientsView';
import {PrescriptionsView} from './components/PrescriptionsView';
import {SettingsView} from './components/SettingsView';
import {SuppliesView} from './components/SuppliesView';
import {UsageView} from './components/UsageView';
import {VaultGateModal} from './components/VaultGateModal';
import {useClinicSync} from './hooks/useClinicSync';
import {useOnlineStatus} from './hooks/useOnlineStatus';
import {useNotificationPrefs, usePushNotifications} from './hooks/usePushNotifications';
import {useTheme} from './hooks/useTheme';
import type {PrescriptionDraft, TabKey} from './types/dental';

const NAV_ITEMS: Array<{key: TabKey; label: string; icon: React.ComponentType<{className?: string}>}> = [
  {key: 'home', label: 'Inicio', icon: Home},
  {key: 'pts', label: 'Pacientes', icon: Users},
  {key: 'ag', label: 'Agenda', icon: Calendar},
  {key: 'bu', label: 'Presupuestos', icon: Receipt},
  {key: 'rx', label: 'Recetas', icon: FileText},
  {key: 'sup', label: 'Insumos', icon: Package},
  {key: 'us', label: 'Uso de insumos', icon: FlaskConical},
  {key: 'bal', label: 'Balance', icon: Wallet},
  {key: 'cfg', label: 'Ajustes', icon: Settings},
];

function AppShell() {
  useEffect(() => {
    window.__SALUDMAX_MOUNTED__ = true;
  }, []);

  const {mode: themeMode, setMode: setThemeMode, isDark, toggleDark} = useTheme();
  const isOnline = useOnlineStatus();
  const {prefs: notificationPrefs, updatePrefs: updateNotificationPrefs} =
    useNotificationPrefs();

  const [tab, setTab] = useState<TabKey>('home');
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [jumpPatientId, setJumpPatientId] = useState<string>('');
  const [rxDraft, setRxDraft] = useState<PrescriptionDraft>({
    pid: '',
    dx: '',
    meds: '',
    tr: '',
  });
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [forceMobileSimple, setForceMobileSimple] = useState(false);
  const [isNarrowScreen, setIsNarrowScreen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false,
  );

  useEffect(() => {
    const onResize = () => setIsNarrowScreen(window.innerWidth < 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  const pushRef = useRef<(title: string, body: string) => void>(() => {});

  const sync = useClinicSync(notificationPrefs, (title, body) =>
    pushRef.current(title, body),
  );

  const notifications = usePushNotifications(
    sync.data,
    notificationPrefs,
    updateNotificationPrefs,
  );

  useEffect(() => {
    pushRef.current = (title: string, body: string) => {
      void notifications.pushAlert(`bkp_${Date.now()}`, title, body, 'backup');
    };
  }, [notifications]);

  // Notify cleanly when connection is restored after offline edits
  const prevOnlineRef = useRef(isOnline);
  useEffect(() => {
    if (!prevOnlineRef.current && isOnline && sync.user && sync.vaultStatus === 'unlocked') {
      showToast('Conexión restaurada · Sincronizando cambios en la nube');
    }
    prevOnlineRef.current = isOnline;
  }, [isOnline, sync.user, sync.vaultStatus]);

  // 1. Wait for Firebase Auth persistence initialization
  if (!sync.authReady) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center p-6 gap-3">
        <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="SaludMax" className="w-12 h-12 rounded-2xl" />
        <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
          Iniciando SaludMax…
        </p>
      </div>
    );
  }

  // 2. Require Google Login first before showing the application
  if (!sync.user) {
    return (
      <LoginScreen
        isDark={isDark}
        isBusy={sync.isBusy}
        authError={sync.authError}
        onToggleDark={toggleDark}
        onSignInGoogle={sync.signInGoogle}
      />
    );
  }

  const isMobileSimple = isNarrowScreen || forceMobileSimple;
  const lowCount = sync.data.sup.filter((s) => Number(s.q) <= Number(s.min)).length;
  const clinicTitle = sync.data.cfg.name || 'SaludMax';

  const navigateTo = (nextTab: TabKey, patientId?: string) => {
    setTab(nextTab);
    setMobileMoreOpen(false);
    if (nextTab === 'pts') {
      setSelectedPatientId(patientId || null);
    } else if (patientId) {
      setJumpPatientId(patientId);
      if (nextTab === 'rx') {
        setRxDraft((prev) => ({...prev, pid: patientId}));
      }
    }
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const currentTitle =
    NAV_ITEMS.find((n) => n.key === tab)?.label || clinicTitle;

  const renderSyncLabel = () => {
    if (!isOnline) {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-300 whitespace-nowrap">
          <CloudOff className="w-3.5 h-3.5 shrink-0" />
          <span>
            Sin conexión{sync.syncMeta.hasPendingWrites ? ' · Cambios pendientes' : ' · Offline'}
          </span>
        </span>
      );
    }
    if (sync.vaultStatus === 'unlocked') {
      if (sync.syncMeta.hasPendingWrites) {
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-700 dark:text-teal-300 whitespace-nowrap">
            <RefreshCw className="w-3.5 h-3.5 shrink-0 animate-spin" />
            <span>Sincronizando…</span>
          </span>
        );
      }
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-700 dark:text-teal-300 whitespace-nowrap">
          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
          <span>Nube E2EE sincronizada</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
        <Lock className="w-3.5 h-3.5 shrink-0" />
        <span>Bóveda bloqueada</span>
      </span>
    );
  };

  const mainContent = (
    <>
      {tab === 'home' && (
        <HomeView
          data={sync.data}
          isMobileSimple={isMobileSimple}
          onNavigate={navigateTo}
          onMarkAppointmentDone={async (ap) => {
            await sync.saveAppointment({...ap, done: true});
            showToast('Cita marcada como atendida');
          }}
        />
      )}
      {tab === 'pts' && (
        <PatientsView
          patients={sync.data.pts}
          appointments={sync.data.ap}
          budgets={sync.data.bu}
          supplies={sync.data.sup}
          usages={sync.data.us}
          clinicConfig={sync.data.cfg}
          selectedPatientId={selectedPatientId}
          onSelectPatient={setSelectedPatientId}
          onSavePatient={sync.savePatient}
          onDeletePatient={sync.deletePatient}
          onSaveAppointment={sync.saveAppointment}
          onDeleteAppointment={sync.deleteAppointment}
          onSaveBudget={sync.saveBudget}
          onSaveSupply={sync.saveSupply}
          onSaveUsage={sync.saveUsage}
          onDeleteUsage={sync.deleteUsage}
          onJumpTo={(next, pid) => navigateTo(next, pid)}
          onToast={showToast}
        />
      )}
      {tab === 'ag' && (
        <AgendaView
          patients={sync.data.pts}
          appointments={sync.data.ap}
          initialPatientId={jumpPatientId}
          onSaveAppointment={sync.saveAppointment}
          onDeleteAppointment={sync.deleteAppointment}
          onToast={showToast}
        />
      )}
      {tab === 'bu' && (
        <BudgetsView
          patients={sync.data.pts}
          budgets={sync.data.bu}
          initialPatientId={jumpPatientId}
          onSaveBudget={sync.saveBudget}
          onToast={showToast}
        />
      )}
      {tab === 'rx' && (
        <PrescriptionsView
          patients={sync.data.pts}
          config={sync.data.cfg}
          draft={rxDraft}
          onChangeDraft={setRxDraft}
          onSavePatient={sync.savePatient}
          onToast={showToast}
        />
      )}
      {tab === 'sup' && (
        <SuppliesView
          supplies={sync.data.sup}
          onSaveSupply={sync.saveSupply}
          onDeleteSupply={sync.deleteSupply}
          onSaveExpense={sync.saveExpense}
          onToast={showToast}
        />
      )}
      {tab === 'us' && (
        <UsageView
          patients={sync.data.pts}
          supplies={sync.data.sup}
          usages={sync.data.us}
          initialPatientId={jumpPatientId}
          onSaveSupply={sync.saveSupply}
          onSaveUsage={sync.saveUsage}
          onDeleteUsage={sync.deleteUsage}
          onToast={showToast}
        />
      )}
      {tab === 'bal' && (
        <BalanceView
          data={sync.data}
          onSaveExpense={sync.saveExpense}
          onDeleteExpense={sync.deleteExpense}
          onToast={showToast}
        />
      )}
      {tab === 'cfg' && (
        <SettingsView
          data={sync.data}
          user={sync.user}
          vaultStatus={sync.vaultStatus}
          backups={sync.backups}
          devices={sync.devices}
          currentDeviceId={sync.currentDeviceId}
          themeMode={themeMode}
          notificationPrefs={notifications.prefs}
          notificationPermission={notifications.permission}
          isBusy={sync.isBusy}
          onChangeTheme={setThemeMode}
          onSaveConfig={sync.saveConfig}
          onSignInGoogle={sync.signInGoogle}
          onSignOutGoogle={sync.signOutGoogle}
          onLockVault={sync.lockVault}
          onCreateBackup={async () => {
            await sync.createCloudBackup('manual');
            showToast('Respaldo en la nube guardado');
          }}
          onRestoreBackup={async (b) => {
            await sync.restoreCloudBackup(b);
            showToast('Respaldo restaurado y sincronizado');
          }}
          onDeleteBackup={async (id) => {
            await sync.deleteCloudBackup(id);
            showToast('Respaldo eliminado');
          }}
          onImportJson={sync.importJsonData}
          onUpdateNotificationPrefs={notifications.updatePrefs}
          onRequestNotificationPermission={notifications.requestPermission}
          onSendTestNotification={notifications.sendTestNotification}
          onToast={showToast}
        />
      )}
    </>
  );

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Desktop Layout (Full PC Experience) */}
      {!isMobileSimple ? (
        <div className="flex min-h-screen">
          <aside className="w-60 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col sticky top-0 h-screen noprint">
            <div className="h-14 px-5 flex items-center gap-2.5 border-b border-slate-100 dark:border-slate-800">
              <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="SaludMax" className="w-6 h-6 rounded-md shrink-0" />
              <span className="font-display font-bold text-base tracking-tight text-slate-900 dark:text-slate-100 truncate">
                {clinicTitle}
              </span>
            </div>

            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {NAV_ITEMS.map(({key, label, icon: Icon}) => {
                const active = tab === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => navigateTo(key)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-teal-50 dark:bg-teal-950/70 text-teal-700 dark:text-teal-300'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="flex-1 text-left truncate">{label}</span>
                    {key === 'sup' && lowCount > 0 && (
                      <span className="font-mono text-xs font-bold text-red-600 dark:text-red-400 tabular-nums">
                        {lowCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="p-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <div className="px-2 py-1">{renderSyncLabel()}</div>
              <button
                type="button"
                onClick={() => navigateTo('cfg')}
                className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
              >
                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {sync.user.displayName || 'Profesional'}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {sync.user.email}
                </div>
              </button>
            </div>
          </aside>

          <div className="flex-1 min-w-0 flex flex-col">
            <header className="h-14 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md px-6 flex items-center justify-between gap-6 sticky top-0 z-20 noprint">
              <div className="flex items-center gap-3 min-w-0">
                <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                  {currentTitle}
                </span>
                {!isOnline && (
                  <span className="text-xs font-medium text-amber-700 dark:text-amber-300 truncate">
                    Modo sin conexión · Los cambios se sincronizarán al reconectar
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <PWAInstallButton compact />

                <button
                  type="button"
                  onClick={() => setForceMobileSimple((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-teal-500 whitespace-nowrap cursor-pointer"
                  title="Cambiar entre vista completa PC y vista simple móvil"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Vista móvil</span>
                </button>

                <button
                  type="button"
                  onClick={() => setAlertsOpen((v) => !v)}
                  className="relative p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-teal-500 cursor-pointer"
                  aria-label="Notificaciones"
                >
                  <Bell className="w-4 h-4" />
                  {notifications.unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                      {notifications.unreadCount}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={toggleDark}
                  className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-teal-500 cursor-pointer"
                  aria-label="Cambiar tema claro u oscuro"
                >
                  {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                </button>
              </div>
            </header>

            <main className="flex-1 p-6 max-w-6xl w-full mx-auto">
              {mainContent}
            </main>
          </div>
        </div>
      ) : (
        /* Simplified Mobile Layout (iOS & Android) */
        <div
          className={`min-h-screen flex flex-col ${
            forceMobileSimple && !isNarrowScreen
              ? 'max-w-md mx-auto border-x border-slate-200 dark:border-slate-800 shadow-lg'
              : ''
          }`}
        >
          <header className="h-12 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-3.5 flex items-center justify-between gap-2 sticky top-0 z-20 noprint">
            <div className="flex items-center gap-2 min-w-0">
              <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="SaludMax" className="w-5 h-5 rounded shrink-0" />
              <span className="font-display font-bold text-sm text-slate-900 dark:text-slate-100 truncate">
                {clinicTitle}
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {!isOnline && (
                <CloudOff className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              )}
              {!isNarrowScreen && (
                <button
                  type="button"
                  onClick={() => setForceMobileSimple(false)}
                  className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-medium flex items-center gap-1 cursor-pointer"
                >
                  <Monitor className="w-3 h-3" />
                  <span>PC</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setAlertsOpen((v) => !v)}
                className="relative min-w-[38px] min-h-[38px] rounded-xl flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Alertas"
              >
                <Bell className="w-4 h-4" />
                {notifications.unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-3.5 h-3.5 rounded-full bg-red-600 text-white text-[9px] font-bold flex items-center justify-center">
                    {notifications.unreadCount}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={toggleDark}
                className="min-w-[38px] min-h-[38px] rounded-xl flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Modo oscuro"
              >
                {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>
          </header>

          <main className="flex-1 p-4 pb-24">{mainContent}</main>

          <nav className="fixed bottom-0 left-0 right-0 z-30 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md pb-safe noprint">
            <div
              className={`grid grid-cols-4 h-16 ${
                forceMobileSimple && !isNarrowScreen ? 'max-w-md mx-auto' : ''
              }`}
            >
              {[
                {key: 'home' as const, label: 'Inicio', icon: Home},
                {key: 'ag' as const, label: 'Agenda', icon: Calendar},
                {key: 'pts' as const, label: 'Pacientes', icon: Users},
              ].map(({key, label, icon: Icon}) => {
                const active = tab === key && !mobileMoreOpen;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => navigateTo(key)}
                    className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] cursor-pointer ${
                      active
                        ? 'text-teal-600 dark:text-teal-400 font-semibold'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span className="text-[11px]">{label}</span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setMobileMoreOpen(true)}
                className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[44px] cursor-pointer ${
                  mobileMoreOpen || !['home', 'ag', 'pts'].includes(tab)
                    ? 'text-teal-600 dark:text-teal-400 font-semibold'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <LayoutGrid className="w-5 h-5" />
                <span className="text-[11px]">Más</span>
                {lowCount > 0 && (
                  <span className="absolute top-2 right-6 w-2 h-2 rounded-full bg-red-600" />
                )}
              </button>
            </div>
          </nav>

          {/* Mobile "Más" Bottom Sheet */}
          {mobileMoreOpen && (
            <div className="fixed inset-0 z-40 flex items-end justify-center bg-slate-950/60 backdrop-blur-sm">
              <div className="w-full max-w-md rounded-t-3xl bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 p-5 pb-8 space-y-4 max-h-[85vh] overflow-y-auto">
                <div className="w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto" />
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                      {clinicTitle}
                    </h3>
                    <div className="mt-0.5">{renderSyncLabel()}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileMoreOpen(false)}
                    className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                    aria-label="Cerrar menú"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {NAV_ITEMS.filter((i) => !['home', 'ag', 'pts'].includes(i.key)).map(
                    ({key, label, icon: Icon}) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => navigateTo(key)}
                        className="w-full min-h-[50px] py-2.5 px-2 flex items-center gap-3 text-left text-sm font-medium text-slate-800 dark:text-slate-100"
                      >
                        <Icon className="w-5 h-5 text-teal-600 dark:text-teal-400 shrink-0" />
                        <span className="flex-1">{label}</span>
                        {key === 'sup' && lowCount > 0 && (
                          <span className="font-mono text-xs font-bold text-red-600 dark:text-red-400">
                            {lowCount}
                          </span>
                        )}
                        <ChevronRight className="w-4 h-4 text-slate-400" />
                      </button>
                    ),
                  )}
                </div>

                <div className="pt-2 flex flex-wrap items-center justify-between gap-2">
                  <PWAInstallButton />
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Alerts Popover Drawer */}
      {alertsOpen && (
        <div className="fixed inset-0 z-40 flex items-start justify-end bg-slate-950/40 p-4 pt-16 noprint">
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-2xl space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Alertas y notificaciones
              </h3>
              <div className="flex items-center gap-2">
                {notifications.alerts.length > 0 && (
                  <button
                    type="button"
                    onClick={notifications.markAllRead}
                    className="text-xs font-medium text-teal-600 dark:text-teal-400 cursor-pointer"
                  >
                    Marcar leídas
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setAlertsOpen(false)}
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  aria-label="Cerrar alertas"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            {notifications.alerts.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
                No hay alertas recientes. Podés configurar recordatorios en Ajustes.
              </p>
            ) : (
              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                {notifications.alerts.map((al) => (
                  <div key={al.id} className="py-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {al.title}
                      </span>
                      <span className="font-mono text-[10px] text-slate-400">
                        {al.createdAt}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                      {al.body}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* E2EE Vault Gate */}
      <VaultGateModal
        vaultStatus={sync.vaultStatus}
        userEmail={sync.user?.email || null}
        isBusy={sync.isBusy}
        onSetupVault={sync.setupVault}
        onUnlockVault={sync.unlockVault}
        onSignOut={sync.signOutGoogle}
      />

      {/* Toast Feedback */}
      {toastMsg && (
        <div
          role="status"
          className="fixed left-1/2 -translate-x-1/2 bottom-20 md:bottom-6 z-50 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold shadow-lg noprint"
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppShell />
    </ErrorBoundary>
  );
}
