import React, {useEffect, useState} from 'react';
import {Printer, Save, Trash2} from 'lucide-react';
import {formatDate, today, uid} from '../lib/utils';
import type {
  ClinicConfig,
  Patient,
  PatientPrescription,
  PrescriptionDraft,
} from '../types/dental';

interface Props {
  patients: Patient[];
  config: ClinicConfig;
  draft: PrescriptionDraft;
  onChangeDraft: (next: PrescriptionDraft) => void;
  onSavePatient?: (patient: Patient) => Promise<void>;
  onToast: (msg: string) => void;
}

export const PrescriptionsView: React.FC<Props> = ({
  patients,
  config,
  draft,
  onChangeDraft,
  onSavePatient,
  onToast,
}) => {
  const [local, setLocal] = useState<PrescriptionDraft>(draft);

  useEffect(() => {
    setLocal(draft);
  }, [draft]);

  const patient = patients.find((p) => p.id === local.pid);
  const headerLine = `${patient ? patient.nom : 'Paciente'} · ${formatDate(today())}`;

  const savePrescriptionToPatient = async (silentEmpty = false) => {
    if (!patient || !onSavePatient) {
      if (!silentEmpty) onToast('Seleccioná un paciente para guardar la receta');
      return false;
    }
    if (!local.dx.trim() && !local.meds.trim() && !local.tr.trim()) {
      if (!silentEmpty) onToast('Completá al menos un campo de la receta');
      return false;
    }
    const entry: PatientPrescription = {
      id: uid(),
      date: today(),
      dx: local.dx.trim(),
      meds: local.meds.trim(),
      tr: local.tr.trim(),
    };
    const nextList = [entry, ...(patient.rxList || [])];
    await onSavePatient({...patient, rxList: nextList});
    onToast('Receta registrada en la ficha del paciente');
    return true;
  };

  const handleDeleteSaved = async (rxId: string) => {
    if (!patient || !onSavePatient) return;
    await onSavePatient({
      ...patient,
      rxList: (patient.rxList || []).filter((r) => r.id !== rxId),
    });
    onToast('Receta eliminada de la ficha');
  };

  const handlePrint = async () => {
    onChangeDraft(local);
    if (
      patient &&
      onSavePatient &&
      (local.dx.trim() || local.meds.trim() || local.tr.trim())
    ) {
      const alreadySaved = (patient.rxList || []).some(
        (r) =>
          r.dx === local.dx.trim() &&
          r.meds === local.meds.trim() &&
          r.tr === local.tr.trim(),
      );
      if (!alreadySaved) {
        await savePrescriptionToPatient(true);
      }
    }
    try {
      window.print();
    } catch {
      onToast('Imprimí con Ctrl+P');
    }
  };

  const renderSheet = (sections: Array<[string, string]>) => (
    <div
      className="rx-sheet flex-1 min-w-[280px] max-w-[380px] border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden shadow-sm"
      style={config.rx ? {backgroundImage: `url(${config.rx})`} : undefined}
    >
      <div className="rx-txt" style={{paddingTop: `${config.top || 28}%`}}>
        <p className="rx-meta">{headerLine}</p>
        {sections.map(([title, body]) => (
          <div key={title}>
            <h4>{title}</h4>
            <pre>{body}</pre>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 noprint">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
          Receta doble
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          {onSavePatient && (
            <button
              type="button"
              onClick={() => void savePrescriptionToPatient(false)}
              className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-500 cursor-pointer"
            >
              <Save className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              <span>Guardar en ficha</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => void handlePrint()}
            className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Imprimir A5</span>
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-3 noprint">
        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
          Paciente
          <select
            value={local.pid}
            onChange={(e) => {
              const next = {...local, pid: e.target.value};
              setLocal(next);
              onChangeDraft(next);
            }}
            className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
          >
            <option value="">Seleccionar paciente…</option>
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nom}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
          Diagnóstico
          <textarea
            rows={2}
            value={local.dx}
            onChange={(e) => {
              const next = {...local, dx: e.target.value};
              setLocal(next);
              onChangeDraft(next);
            }}
            className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
        </label>

        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
          Medicamentos
          <textarea
            rows={3}
            value={local.meds}
            onChange={(e) => {
              const next = {...local, meds: e.target.value};
              setLocal(next);
              onChangeDraft(next);
            }}
            className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
        </label>

        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
          Tratamiento / Indicaciones
          <textarea
            rows={3}
            value={local.tr}
            onChange={(e) => {
              const next = {...local, tr: e.target.value};
              setLocal(next);
              onChangeDraft(next);
            }}
            className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
        </label>

        {!config.rx && (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Podés cargar la imagen membretada de tu receta en Ajustes.
          </p>
        )}
      </div>

      {patient && (patient.rxList || []).length > 0 && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-2 noprint">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Recetas guardadas de {patient.nom}
          </h3>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {(patient.rxList || []).map((rx) => (
              <div
                key={rx.id}
                className="py-2.5 flex flex-wrap items-center justify-between gap-2"
              >
                <button
                  type="button"
                  onClick={() => {
                    const next = {pid: patient.id, dx: rx.dx, meds: rx.meds, tr: rx.tr};
                    setLocal(next);
                    onChangeDraft(next);
                  }}
                  className="text-left min-w-0 flex-1 cursor-pointer"
                >
                  <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                    {formatDate(rx.date)}
                  </div>
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                    {rx.dx || rx.meds || rx.tr || 'Receta'}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => void handleDeleteSaved(rx.id)}
                  className="p-1.5 rounded-lg text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                  aria-label="Eliminar receta"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-4 rx-sheets-print">
        {renderSheet([
          ['Diagnóstico', local.dx],
          ['Medicamentos', local.meds],
        ])}
        {renderSheet([['Tratamiento', local.tr]])}
      </div>
    </div>
  );
};
