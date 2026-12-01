import React from 'react';
import {
  Cloud,
  CloudOff,
  Lock,
  LogIn,
  Moon,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sun,
  WifiOff,
} from 'lucide-react';
import {useOnlineStatus} from '../hooks/useOnlineStatus';

interface Props {
  isDark: boolean;
  isBusy: boolean;
  authError: string;
  onToggleDark: () => void;
  onSignInGoogle: () => Promise<void>;
}

export const LoginScreen: React.FC<Props> = ({
  isDark,
  isBusy,
  authError,
  onToggleDark,
  onSignInGoogle,
}) => {
  const isOnline = useOnlineStatus();

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      <header className="h-14 px-5 sm:px-8 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md">
        <div className="flex items-center gap-2.5">
          <img
            src={`${import.meta.env.BASE_URL}icon.svg`}
            alt="SaludMax"
            className="w-7 h-7 rounded-lg shrink-0"
          />
          <span className="font-display font-bold text-base tracking-tight text-slate-900 dark:text-slate-100">
            SaludMax
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleDark}
          className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-teal-500 transition-colors cursor-pointer"
          aria-label="Cambiar tema claro u oscuro"
        >
          {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-md rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-teal-50 dark:bg-teal-950/70 text-teal-700 dark:text-teal-300 flex items-center justify-center">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
              Bienvenido a SaludMax
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Iniciá sesión con tu cuenta de Google para acceder a tu consultorio dental, sincronizar tus dispositivos y habilitar el modo sin conexión.
            </p>
          </div>

          <div className="space-y-3 border-y border-slate-100 dark:border-slate-800 py-4 text-xs text-slate-600 dark:text-slate-300">
            <div className="flex items-center gap-3">
              <RefreshCw className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
              <span>Sincronización en tiempo real en PC, iOS y Android</span>
            </div>
            <div className="flex items-center gap-3">
              <WifiOff className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
              <span>Uso completo sin internet con auto-sincronización al reconectar</span>
            </div>
            <div className="flex items-center gap-3">
              <Lock className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
              <span>Cifrado de extremo a extremo (AES-256-GCM) de historias clínicas</span>
            </div>
            <div className="flex items-center gap-3">
              <Cloud className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
              <span>Respaldos automáticos cifrados en la nube</span>
            </div>
          </div>

          {!isOnline && (
            <div className="rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/40 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
              <CloudOff className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
              <span>
                No detectamos conexión a internet. Necesitás conexión para el primer inicio de sesión con Google; luego podrás usar SaludMax sin conexión.
              </span>
            </div>
          )}

          {authError && (
            <div className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300">
              {authError}
            </div>
          )}

          <button
            type="button"
            disabled={isBusy}
            onClick={() => void onSignInGoogle()}
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white font-semibold text-sm transition-colors cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            <span>{isBusy ? 'Conectando con Google…' : 'Iniciar sesión con Google'}</span>
          </button>

          <p className="text-[11px] text-center text-slate-500 dark:text-slate-400 flex items-center justify-center gap-1.5">
            <Smartphone className="w-3.5 h-3.5" />
            <span>Instalable en PC, Android e iPhone desde Ajustes</span>
          </p>
        </div>
      </main>
    </div>
  );
};
