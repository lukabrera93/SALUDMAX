import React, {useState} from 'react';
import {Eye, EyeOff, KeyRound, Lock, LogOut, ShieldCheck} from 'lucide-react';
import type {VaultStatus} from '../hooks/useClinicSync';

interface Props {
  vaultStatus: VaultStatus;
  userEmail: string | null;
  isBusy: boolean;
  onSetupVault: (passphrase: string, remember: boolean, importLocal: boolean) => Promise<void>;
  onUnlockVault: (passphrase: string, remember: boolean) => Promise<void>;
  onSignOut: () => Promise<void>;
}

export const VaultGateModal: React.FC<Props> = ({
  vaultStatus,
  userEmail,
  isBusy,
  onSetupVault,
  onUnlockVault,
  onSignOut,
}) => {
  const [passphrase, setPassphrase] = useState('');
  const [confirmPassphrase, setConfirmPassphrase] = useState('');
  const [remember, setRemember] = useState(true);
  const [importLocal, setImportLocal] = useState(true);
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');

  if (vaultStatus !== 'needs_setup' && vaultStatus !== 'locked') {
    return null;
  }

  const isSetup = vaultStatus === 'needs_setup';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (passphrase.trim().length < 6) {
      setError('Ingresá una clave de al menos 6 caracteres.');
      return;
    }
    if (isSetup && passphrase !== confirmPassphrase) {
      setError('Las claves no coinciden.');
      return;
    }
    try {
      if (isSetup) {
        await onSetupVault(passphrase, remember, importLocal);
      } else {
        await onUnlockVault(passphrase, remember);
      }
      setPassphrase('');
      setConfirmPassphrase('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo desbloquear la bóveda.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 flex items-center justify-center shrink-0">
            {isSetup ? <ShieldCheck className="w-6 h-6" /> : <Lock className="w-6 h-6" />}
          </div>
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              {isSetup ? 'Configurar cifrado E2EE' : 'Desbloquear consultorio cifrado'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {userEmail}
            </p>
          </div>
        </div>

        <p className="mt-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          {isSetup
            ? 'Tus datos de pacientes, odontogramas, recetas y finanzas se cifran con AES-256-GCM en tu dispositivo antes de sincronizarse con Firestore. Solo vos tenés la clave.'
            : 'Ingresá tu clave maestra de cifrado para descifrar tus registros sincronizados en este dispositivo.'}
        </p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Clave maestra de cifrado
            </label>
            <div className="relative">
              <input
                type={showPass ? 'text' : 'password'}
                value={passphrase}
                onChange={(e) => setPassphrase(e.target.value)}
                placeholder="Mínimo 6 caracteres"
                autoFocus
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 pr-10 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1"
                aria-label="Mostrar u ocultar clave"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {isSetup && (
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Confirmar clave maestra
              </label>
              <input
                type={showPass ? 'text' : 'password'}
                value={confirmPassphrase}
                onChange={(e) => setConfirmPassphrase(e.target.value)}
                placeholder="Repetí la clave"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
          )}

          <label className="flex items-center gap-2.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer select-none pt-1">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="rounded border-slate-300 dark:border-slate-700 text-teal-600 focus:ring-teal-500"
            />
            <span>Recordar clave de forma segura en este dispositivo</span>
          </label>

          {isSetup && (
            <label className="flex items-center gap-2.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={importLocal}
                onChange={(e) => setImportLocal(e.target.checked)}
                className="rounded border-slate-300 dark:border-slate-700 text-teal-600 focus:ring-teal-500"
              />
              <span>Migrar y cifrar los datos locales existentes en este navegador</span>
            </label>
          )}

          {error && (
            <p className="text-xs font-medium text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <div className="flex items-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => void onSignOut()}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Salir</span>
            </button>
            <button
              type="submit"
              disabled={isBusy}
              className="flex-1 inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 disabled:opacity-60 transition-colors cursor-pointer"
            >
              <KeyRound className="w-4 h-4" />
              <span>{isBusy ? 'Procesando…' : isSetup ? 'Crear bóveda cifrada' : 'Desbloquear'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
