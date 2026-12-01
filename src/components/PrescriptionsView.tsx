import React, {useEffect, useMemo, useState} from 'react';
import {Activity, Printer, Save, Smile, Trash2} from 'lucide-react';
import {
  formatDate,
  getClinicalAreaLabel,
  getPatientAreaLabel,
  resolveRecordArea,
  today,
  uid,
} from '../lib/utils';
import type {
  ClinicalArea,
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
  const activeArea: ClinicalArea =
    local.area || (patient?.area === 'fisioterapia' ? 'fisioterapia' : 'odontologia');
  const isFisio = activeArea === 'fisioterapia';

  const rxCounts = useMemo(() => {
    if (!patient) return {odontologia: 0, fisioterapia: 0};
    let odonto = 0;
    let fisio = 0;
    for (const rx of patient.rxList || []) {
      if (resolveRecordArea(rx.area, patient.area) === 'fisioterapia') fisio += 1;
      else odonto += 1;
    }
    return {odontologia: odonto, fisioterapia: fisio};
  }, [patient]);

  const areaRxList = useMemo(() => {
    if (!patient) return [];
    return (patient.rxList || []).filter(
      (rx) => resolveRecordArea(rx.area, patient.area) === activeArea,
    );
  }, [patient, activeArea]);

  const headerLine = `${patient ? patient.nom : 'Paciente'} · ${getClinicalAreaLabel(activeArea)} · ${formatDate(today())}`;

  const updateLocal = (next: PrescriptionDraft) => {
    setLocal(next);
    onChangeDraft(next);
  };

  const handleSelectPatient = (nextPid: string) => {
    const nextPatient = patients.find((p) => p.id === nextPid);
    const nextArea: ClinicalArea =
      nextPatient?.area === 'fisioterapia'
        ? 'fisioterapia'
        : nextPatient?.area === 'odontologia'
          ? 'odontologia'
          : activeArea;
    updateLocal({...local, pid: nextPid, area: nextArea});
  };

  const handleSwitchArea = (nextArea: ClinicalArea) => {
    updateLocal({...local, area: nextArea});
  };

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
      area: activeArea,
      dx: local.dx.trim(),
      meds: local.meds.trim(),
      tr: local.tr.trim(),
    };
    const nextList = [entry, ...(patient.rxList || [])];
    await onSavePatient({...patient, rxList: nextList});
    onToast(
      `Receta de ${getClinicalAreaLabel(activeArea)} registrada en la ficha del paciente`,
    );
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
    onChangeDraft({...local, area: activeArea});
    if (
      patient &&
      onSavePatient &&
      (local.dx.trim() || local.meds.trim() || local.tr.trim())
    ) {
      const alreadySaved = (patient.rxList || []).some(
        (r) =>
          resolveRecordArea(r.area, patient.area) === activeArea &&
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

  const focusCls = isFisio ? 'focus:ring-indigo-500' : 'focus:ring-teal-500';
  const btnCls = isFisio
    ? 'bg-indigo-600 hover:bg-indigo-700'
    : 'bg-teal-600 hover:bg-teal-700';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 noprint">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
            Receta · {getClinicalAreaLabel(activeArea)}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Recetario separado para indicaciones odontológicas y fisioterapéuticas
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
            <button
              type="button"
              onClick={() => handleSwitchArea('odontologia')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                !isFisio
                  ? 'bg-teal-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <Smile className="w-3.5 h-3.5" />
              <span>Odontología</span>
              {patient && (
                <span className="font-mono tabular-nums opacity-85">
                  ({rxCounts.odontologia})
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => handleSwitchArea('fisioterapia')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                isFisio
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              <span>Fisioterapia</span>
              {patient && (
                <span className="font-mono tabular-nums opacity-85">
                  ({rxCounts.fisioterapia})
                </span>
              )}
            </button>
          </div>

          {onSavePatient && (
            <button
              type="button"
              onClick={() => void savePrescriptionToPatient(false)}
              className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-500 cursor-pointer"
            >
              <Save
                className={`w-4 h-4 ${
                  isFisio
                    ? 'text-indigo-600 dark:text-indigo-400'
                    : 'text-teal-600 dark:text-teal-400'
                }`}
              />
              <span>Guardar en ficha</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => void handlePrint()}
            className={`min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl text-white text-sm font-semibold cursor-pointer ${btnCls}`}
          >
            <Printer className="w-4 h-4" />
            <span>Imprimir A5</span>
          </button>
        </div>
      </div>

      <div
        className={`rounded-2xl border bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-3 noprint ${
          isFisio
            ? 'border-indigo-200 dark:border-indigo-900/60'
            : 'border-teal-200 dark:border-teal-900/60'
        }`}
      >
        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
          Paciente
          <select
            value={local.pid}
            onChange={(e) => handleSelectPatient(e.target.value)}
            className={`mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 ${focusCls}`}
          >
            <option value="">Seleccionar paciente…</option>
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nom}
                {p.area ? ` (${getPatientAreaLabel(p.area)})` : ''}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
          {isFisio ? 'Diagnóstico kinésico / Zona afectada' : 'Diagnóstico odontológico'}
          <textarea
            rows={2}
            value={local.dx}
            onChange={(e) => updateLocal({...local, area: activeArea, dx: e.target.value})}
            placeholder={
              isFisio
                ? 'Ej. Cervicalgia mecánica / Contractura muscular'
                : 'Ej. Pulpitis irreversible pieza 36'
            }
            className={`mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 ${focusCls}`}
          />
        </label>

        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
          {isFisio ? 'Medicación / Agentes físicos' : 'Medicamentos'}
          <textarea
            rows={3}
            value={local.meds}
            onChange={(e) => updateLocal({...local, area: activeArea, meds: e.target.value})}
            placeholder={
              isFisio
                ? 'Ej. Crioterapia local 15 min c/ 8hs, relajante muscular según indicación…'
                : 'Ej. Amoxicilina 500mg c/ 8hs por 7 días'
            }
            className={`mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 ${focusCls}`}
          />
        </label>

        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
          {isFisio
            ? 'Plan de rehabilitación / Ejercicios e indicaciones'
            : 'Tratamiento / Indicaciones'}
          <textarea
            rows={3}
            value={local.tr}
            onChange={(e) => updateLocal({...local, area: activeArea, tr: e.target.value})}
            placeholder={
              isFisio
                ? 'Ej. Ejercicios de movilidad cervical suave 3x10 rep., evitar cargas…'
                : 'Indicaciones postoperatorias o cuidados…'
            }
            className={`mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 ${focusCls}`}
          />
        </label>

        {!config.rx && (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Podés cargar la imagen membretada de tu receta en Ajustes.
          </p>
        )}
      </div>

      {patient && areaRxList.length > 0 && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-2 noprint">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Recetas de {getClinicalAreaLabel(activeArea)} guardadas de {patient.nom}
          </h3>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {areaRxList.map((rx) => (
              <div
                key={rx.id}
                className="py-2.5 flex flex-wrap items-center justify-between gap-2"
              >
                <button
                  type="button"
                  onClick={() =>
                    updateLocal({
                      pid: patient.id,
                      area: activeArea,
                      dx: rx.dx,
                      meds: rx.meds,
                      tr: rx.tr,
                    })
                  }
                  className="text-left min-w-0 flex-1 cursor-pointer"
                >
                  <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                    {formatDate(rx.date)} · {getClinicalAreaLabel(activeArea)}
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
          [isFisio ? 'Diagnóstico kinésico' : 'Diagnóstico', local.dx],
          [isFisio ? 'Medicación / Agentes' : 'Medicamentos', local.meds],
        ])}
        {renderSheet([
          [isFisio ? 'Plan de rehabilitación' : 'Tratamiento', local.tr],
        ])}
      </div>
    </div>
  );
};
