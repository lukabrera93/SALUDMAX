import React, {useEffect, useMemo, useState} from 'react';
import {
  Activity,
  AlertTriangle,
  CalendarPlus,
  CheckCircle2,
  FlaskConical,
  Plus,
  Printer,
  Save,
  Smile,
  Trash2,
} from 'lucide-react';
import {
  formatDate,
  formatGs,
  getClinicalAreaLabel,
  resolveRecordArea,
  today,
  uid,
} from '../lib/utils';
import type {
  Appointment,
  ClinicalArea,
  ClinicConfig,
  FisioSession,
  Patient,
  PatientPrescription,
  Supply,
  SupplyUsage,
} from '../types/dental';

interface AgendaPanelProps {
  patient: Patient;
  appointments: Appointment[];
  defaultArea?: ClinicalArea;
  onSaveAppointment: (ap: Appointment) => Promise<void>;
  onDeleteAppointment: (id: string) => Promise<void>;
  onToast: (msg: string) => void;
}

export const PatientAgendaPanel: React.FC<AgendaPanelProps> = ({
  patient,
  appointments,
  defaultArea,
  onSaveAppointment,
  onDeleteAppointment,
  onToast,
}) => {
  const initialArea: ClinicalArea =
    defaultArea || (patient.area === 'fisioterapia' ? 'fisioterapia' : 'odontologia');
  const [activeArea, setActiveArea] = useState<ClinicalArea>(initialArea);

  useEffect(() => {
    if (defaultArea) {
      setActiveArea(defaultArea);
    }
  }, [defaultArea]);

  const defaultMotivoFor = (area: ClinicalArea) =>
    area === 'fisioterapia' ? 'Sesión de fisioterapia' : 'Control odontológico';

  const [date, setDate] = useState(today());
  const [time, setTime] = useState('09:00');
  const [mot, setMot] = useState(defaultMotivoFor(initialArea));
  const [filter, setFilter] = useState<'pending' | 'all'>('pending');

  const isFisio = activeArea === 'fisioterapia';

  const pendingCounts = useMemo(() => {
    let odonto = 0;
    let fisio = 0;
    for (const a of appointments) {
      if (a.pid !== patient.id || a.done) continue;
      if (resolveRecordArea(a.area, patient.area) === 'fisioterapia') fisio += 1;
      else odonto += 1;
    }
    return {odontologia: odonto, fisioterapia: fisio};
  }, [appointments, patient.id, patient.area]);

  const patientAppointments = useMemo(() => {
    return appointments
      .filter(
        (a) =>
          a.pid === patient.id &&
          resolveRecordArea(a.area, patient.area) === activeArea,
      )
      .filter((a) => (filter === 'pending' ? !a.done : true))
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  }, [appointments, patient.id, patient.area, activeArea, filter]);

  const handleSwitchArea = (nextArea: ClinicalArea) => {
    setActiveArea(nextArea);
    if (
      !mot.trim() ||
      mot === 'Control odontológico' ||
      mot === 'Control' ||
      mot === 'Sesión de fisioterapia'
    ) {
      setMot(defaultMotivoFor(nextArea));
    }
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!date) {
      onToast('Elegí la fecha de la cita');
      return;
    }
    const fallbackMot = defaultMotivoFor(activeArea);
    await onSaveAppointment({
      id: uid(),
      pid: patient.id,
      area: activeArea,
      date,
      time,
      mot: mot.trim() || fallbackMot,
      done: false,
    });
    setMot(fallbackMot);
    onToast(`Visita de ${getClinicalAreaLabel(activeArea)} agendada para ${patient.nom}`);
  };

  const focusCls = isFisio ? 'focus:ring-indigo-500' : 'focus:ring-teal-500';
  const btnCls = isFisio
    ? 'bg-indigo-600 hover:bg-indigo-700'
    : 'bg-teal-600 hover:bg-teal-700';

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Agenda separada
          </span>
          <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Turnos de {getClinicalAreaLabel(activeArea)} · {patient.nom}
          </div>
        </div>
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
          <button
            type="button"
            onClick={() => handleSwitchArea('odontologia')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              !isFisio
                ? 'bg-teal-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <Smile className="w-3.5 h-3.5" />
            <span>Odontología</span>
            <span className="font-mono tabular-nums opacity-85">
              ({pendingCounts.odontologia})
            </span>
          </button>
          <button
            type="button"
            onClick={() => handleSwitchArea('fisioterapia')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              isFisio
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>Fisioterapia</span>
            <span className="font-mono tabular-nums opacity-85">
              ({pendingCounts.fisioterapia})
            </span>
          </button>
        </div>
      </div>

      <form
        onSubmit={handleAdd}
        className={`rounded-2xl border bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-3 ${
          isFisio
            ? 'border-indigo-200 dark:border-indigo-900/60'
            : 'border-teal-200 dark:border-teal-900/60'
        }`}
      >
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Agendar visita de {getClinicalAreaLabel(activeArea)} para {patient.nom}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Fecha
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className={`mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 ${focusCls}`}
            />
          </label>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Hora
            <input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className={`mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 ${focusCls}`}
            />
          </label>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            {isFisio ? 'Tratamiento / Sesión' : 'Motivo dental'}
            <input
              type="text"
              value={mot}
              onChange={(e) => setMot(e.target.value)}
              className={`mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 ${focusCls}`}
            />
          </label>
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            className={`min-h-[42px] inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-white text-sm font-semibold transition-colors cursor-pointer ${btnCls}`}
          >
            <CalendarPlus className="w-4 h-4" />
            <span>Agendar en {getClinicalAreaLabel(activeArea)}</span>
          </button>
        </div>
      </form>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Citas de {getClinicalAreaLabel(activeArea)} · {patient.nom}
          </h3>
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
            {(
              [
                ['pending', 'Pendientes'],
                ['all', 'Todas'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setFilter(k)}
                className={`px-3 py-1 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                  filter === k
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {patientAppointments.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-3">
            No hay citas de {getClinicalAreaLabel(activeArea).toLowerCase()} para este paciente en este filtro.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {patientAppointments.map((x) => (
              <div
                key={x.id}
                className="py-3 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div
                    className={`w-11 h-11 rounded-xl font-mono text-xs font-bold flex flex-col items-center justify-center shrink-0 tabular-nums ${
                      isFisio
                        ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                        : 'bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300'
                    }`}
                  >
                    <span>{formatDate(x.date).slice(0, 5)}</span>
                    <span className="text-[10px] opacity-80">{x.time || '--:--'}</span>
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {x.mot}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 flex-wrap">
                      <span>{formatDate(x.date)}</span>
                      <span>·</span>
                      <span>{x.time || '--:--'}</span>
                      {x.done && (
                        <>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Atendido
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {!x.done && (
                    <button
                      type="button"
                      onClick={async () => {
                        await onSaveAppointment({...x, done: true});
                        onToast('Cita marcada como atendida');
                      }}
                      className={`min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer ${
                        isFisio
                          ? 'hover:border-indigo-500 hover:text-indigo-700 dark:hover:text-indigo-300'
                          : 'hover:border-teal-500 hover:text-teal-700 dark:hover:text-teal-300'
                      }`}
                    >
                      Atendido
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={async () => {
                      await onDeleteAppointment(x.id);
                      onToast('Cita quitada');
                    }}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                  >
                    Quitar
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export interface PatientRxDraft {
  area?: ClinicalArea;
  dx: string;
  meds: string;
  tr: string;
}

interface RxPanelProps {
  patient: Patient;
  config: ClinicConfig;
  defaultArea?: ClinicalArea;
  draft: PatientRxDraft;
  onChangeDraft: (next: PatientRxDraft) => void;
  onSavePatient: (patient: Patient) => Promise<void>;
  onToast: (msg: string) => void;
}

export const PatientPrescriptionPanel: React.FC<RxPanelProps> = ({
  patient,
  config,
  defaultArea,
  draft,
  onChangeDraft,
  onSavePatient,
  onToast,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const activeArea: ClinicalArea =
    draft.area ||
    defaultArea ||
    (patient.area === 'fisioterapia' ? 'fisioterapia' : 'odontologia');
  const isFisio = activeArea === 'fisioterapia';

  const rxList = patient.rxList || [];
  const rxCounts = useMemo(() => {
    let odonto = 0;
    let fisio = 0;
    for (const r of rxList) {
      if (resolveRecordArea(r.area, patient.area) === 'fisioterapia') fisio += 1;
      else odonto += 1;
    }
    return {odontologia: odonto, fisioterapia: fisio};
  }, [rxList, patient.area]);

  const areaRxList = useMemo(
    () =>
      rxList.filter(
        (r) => resolveRecordArea(r.area, patient.area) === activeArea,
      ),
    [rxList, patient.area, activeArea],
  );

  const headerLine = `${patient.nom} · ${getClinicalAreaLabel(activeArea)} · ${formatDate(today())}`;

  const handleSwitchArea = (nextArea: ClinicalArea) => {
    setEditingId(null);
    onChangeDraft({...draft, area: nextArea});
  };

  const handleSaveRx = async (silentIfEmpty = false) => {
    const dx = draft.dx.trim();
    const meds = draft.meds.trim();
    const tr = draft.tr.trim();
    if (!dx && !meds && !tr) {
      if (!silentIfEmpty) onToast('Completá al menos un campo de la receta');
      return;
    }

    if (editingId) {
      const nextList = rxList.map((item) =>
        item.id === editingId ? {...item, area: activeArea, dx, meds, tr} : item,
      );
      await onSavePatient({...patient, rxList: nextList});
      setEditingId(null);
      onToast(`Receta de ${getClinicalAreaLabel(activeArea)} actualizada`);
    } else {
      const created: PatientPrescription = {
        id: uid(),
        date: today(),
        area: activeArea,
        dx,
        meds,
        tr,
      };
      await onSavePatient({...patient, rxList: [created, ...rxList]});
      onToast(
        `Receta de ${getClinicalAreaLabel(activeArea)} guardada en la ficha`,
      );
    }
  };

  const handleDeleteRx = async (rxId: string) => {
    await onSavePatient({
      ...patient,
      rxList: rxList.filter((r) => r.id !== rxId),
    });
    if (editingId === rxId) {
      setEditingId(null);
    }
    onToast('Receta quitada');
  };

  const handlePrint = async () => {
    const dx = draft.dx.trim();
    const meds = draft.meds.trim();
    const tr = draft.tr.trim();
    if (dx || meds || tr) {
      const alreadyExists = rxList.some(
        (r) =>
          resolveRecordArea(r.area, patient.area) === activeArea &&
          r.dx === dx &&
          r.meds === meds &&
          r.tr === tr,
      );
      if (!alreadyExists) {
        await handleSaveRx(true);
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
      className="rx-sheet flex-1 min-w-[260px] max-w-[380px] border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden shadow-sm"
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
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3 noprint">
        <div>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Recetario separado
          </span>
          <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Receta de {getClinicalAreaLabel(activeArea)} · {patient.nom}
          </div>
        </div>
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
          <button
            type="button"
            onClick={() => handleSwitchArea('odontologia')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              !isFisio
                ? 'bg-teal-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <Smile className="w-3.5 h-3.5" />
            <span>Odontología</span>
            <span className="font-mono tabular-nums opacity-85">
              ({rxCounts.odontologia})
            </span>
          </button>
          <button
            type="button"
            onClick={() => handleSwitchArea('fisioterapia')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              isFisio
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>Fisioterapia</span>
            <span className="font-mono tabular-nums opacity-85">
              ({rxCounts.fisioterapia})
            </span>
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
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {editingId
              ? `Editando receta de ${getClinicalAreaLabel(activeArea)}`
              : `Nueva receta de ${getClinicalAreaLabel(activeArea)}`}
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  onChangeDraft({area: activeArea, dx: '', meds: '', tr: ''});
                }}
                className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
              >
                Nueva receta
              </button>
            )}
            <button
              type="button"
              onClick={() => void handleSaveRx(false)}
              className={`min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-white text-xs sm:text-sm font-semibold cursor-pointer ${btnCls}`}
            >
              <Save className="w-4 h-4" />
              <span>{editingId ? 'Actualizar receta' : 'Guardar receta'}</span>
            </button>
            <button
              type="button"
              onClick={() => void handlePrint()}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-500 cursor-pointer"
            >
              <Printer
                className={`w-4 h-4 ${
                  isFisio
                    ? 'text-indigo-600 dark:text-indigo-400'
                    : 'text-teal-600 dark:text-teal-400'
                }`}
              />
              <span>Imprimir A5</span>
            </button>
          </div>
        </div>

        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
          {isFisio ? 'Diagnóstico kinésico / Zona afectada' : 'Diagnóstico odontológico'}
          <textarea
            rows={2}
            value={draft.dx}
            onChange={(e) =>
              onChangeDraft({...draft, area: activeArea, dx: e.target.value})
            }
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
            value={draft.meds}
            onChange={(e) =>
              onChangeDraft({...draft, area: activeArea, meds: e.target.value})
            }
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
            value={draft.tr}
            onChange={(e) =>
              onChangeDraft({...draft, area: activeArea, tr: e.target.value})
            }
            placeholder={
              isFisio
                ? 'Ej. Ejercicios de movilidad cervical suave 3x10 rep., evitar cargas…'
                : 'Indicaciones postoperatorias o cuidados…'
            }
            className={`mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 ${focusCls}`}
          />
        </label>
      </div>

      {areaRxList.length > 0 && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-2 noprint">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Recetas de {getClinicalAreaLabel(activeArea)} registradas ({areaRxList.length})
          </h3>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {areaRxList.map((rx) => (
              <div
                key={rx.id}
                className="py-2.5 flex items-center justify-between gap-3"
              >
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(rx.id);
                    onChangeDraft({
                      area: activeArea,
                      dx: rx.dx,
                      meds: rx.meds,
                      tr: rx.tr,
                    });
                  }}
                  className="text-left min-w-0 flex-1 cursor-pointer"
                >
                  <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                    {formatDate(rx.date)} · {getClinicalAreaLabel(activeArea)}
                    {editingId === rx.id ? ' · Editando' : ''}
                  </div>
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                    {rx.dx || rx.meds || rx.tr || 'Receta'}
                  </div>
                  {rx.meds && rx.dx && (
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {rx.meds}
                    </div>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => void handleDeleteRx(rx.id)}
                  className="p-2 rounded-lg text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer shrink-0"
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
          [isFisio ? 'Diagnóstico kinésico' : 'Diagnóstico', draft.dx],
          [isFisio ? 'Medicación / Agentes' : 'Medicamentos', draft.meds],
        ])}
        {renderSheet([
          [isFisio ? 'Plan de rehabilitación' : 'Tratamiento', draft.tr],
        ])}
      </div>
    </div>
  );
};

interface UsagePanelProps {
  patient: Patient;
  supplies: Supply[];
  usages: SupplyUsage[];
  onSaveSupply: (s: Supply) => Promise<void>;
  onSaveUsage: (u: SupplyUsage) => Promise<void>;
  onDeleteUsage: (id: string) => Promise<void>;
  onOpenSuppliesCatalog?: () => void;
  onToast: (msg: string) => void;
}

export const PatientSupplyUsagePanel: React.FC<UsagePanelProps> = ({
  patient,
  supplies,
  usages,
  onSaveSupply,
  onSaveUsage,
  onDeleteUsage,
  onOpenSuppliesCatalog,
  onToast,
}) => {
  const [date, setDate] = useState(today());
  const [sid, setSid] = useState('');
  const [qty, setQty] = useState('1');

  const low = supplies.filter((s) => Number(s.q) <= Number(s.min));
  const patientUsages = useMemo(
    () =>
      usages
        .filter((u) => u.pid === patient.id)
        .sort((a, b) => b.d.localeCompare(a.d)),
    [usages, patient.id],
  );
  const totalCost = patientUsages.reduce((t, x) => t + x.q * x.c, 0);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const s = supplies.find((x) => x.id === sid);
    const q = Number(qty);
    if (!s || !(q > 0)) {
      onToast('Elegí insumo y cantidad válida');
      return;
    }
    if (q > Number(s.q)) {
      onToast(`Stock insuficiente: quedan ${s.q}`);
      return;
    }
    const nextQ = Number(s.q) - q;
    await onSaveSupply({...s, q: nextQ});
    await onSaveUsage({
      id: uid(),
      d: date || today(),
      pid: patient.id,
      sid: s.id,
      n: s.n,
      q,
      c: Number(s.c) || 0,
    });
    setSid('');
    setQty('1');
    onToast(
      nextQ <= Number(s.min)
        ? `Salida registrada. Stock bajo de ${s.n}`
        : 'Salida de insumo registrada',
    );
  };

  const handleRevert = async (u: SupplyUsage) => {
    const s = supplies.find((x) => x.id === u.sid);
    if (s) {
      await onSaveSupply({...s, q: Number(s.q) + Number(u.q)});
    }
    await onDeleteUsage(u.id);
    onToast('Salida anulada y stock restaurado');
  };

  return (
    <div className="space-y-4">
      {low.length > 0 && (
        <div className="rounded-2xl border border-amber-200 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-sm text-amber-900 dark:text-amber-200">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>
              <strong>Stock bajo:</strong> {low.map((s) => `${s.n} (${s.q})`).join(', ')}
            </span>
          </div>
          {onOpenSuppliesCatalog && (
            <button
              type="button"
              onClick={onOpenSuppliesCatalog}
              className="text-xs font-semibold underline underline-offset-2 cursor-pointer"
            >
              Ver catálogo de insumos
            </button>
          )}
        </div>
      )}

      <form
        onSubmit={handleAdd}
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Registrar salida de insumos · {patient.nom}
          </h3>
          {supplies.length === 0 && onOpenSuppliesCatalog && (
            <button
              type="button"
              onClick={onOpenSuppliesCatalog}
              className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Cargar insumos</span>
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Fecha
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </label>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Insumo
            <select
              value={sid}
              onChange={(e) => setSid(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              <option value="">Seleccionar insumo…</option>
              {supplies.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.n} (stock {s.q})
                </option>
              ))}
            </select>
          </label>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Cantidad
            <input
              type="number"
              min="1"
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </label>
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            className="min-h-[42px] inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 cursor-pointer"
          >
            <FlaskConical className="w-4 h-4" />
            <span>Dar salida</span>
          </button>
        </div>
      </form>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5">
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-3">
          Insumos utilizados en {patient.nom}
        </h3>
        {patientUsages.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-2">
            Todavía no hay salidas de insumos registradas para este paciente.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-2 pr-3">Fecha</th>
                  <th className="py-2 pr-3">Insumo</th>
                  <th className="py-2 pr-3 text-right">Cant.</th>
                  <th className="py-2 pr-3 text-right">Costo</th>
                  <th className="py-2 text-right"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {patientUsages.map((x) => (
                  <tr key={x.id}>
                    <td className="py-2.5 pr-3 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400">
                      {formatDate(x.d)}
                    </td>
                    <td className="py-2.5 pr-3 text-slate-900 dark:text-slate-100 font-medium">
                      {x.n}
                    </td>
                    <td className="py-2.5 pr-3 text-right font-mono tabular-nums">
                      {x.q}
                    </td>
                    <td className="py-2.5 pr-3 text-right font-mono tabular-nums">
                      {formatGs(x.q * x.c)}
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => void handleRevert(x)}
                        className="text-xs font-medium text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                      >
                        Anular
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {patientUsages.length > 0 && (
          <p className="mt-3 text-xs font-medium text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            Costo acumulado en este paciente: {formatGs(totalCost)}
          </p>
        )}
      </div>
    </div>
  );
};

interface FisioPanelProps {
  patient: Patient;
  onSavePatient: (patient: Patient) => Promise<void>;
  onToast: (msg: string) => void;
}

export const PatientFisioPanel: React.FC<FisioPanelProps> = ({
  patient,
  onSavePatient,
  onToast,
}) => {
  const [date, setDate] = useState(today());
  const [zona, setZona] = useState('');
  const [dolor, setDolor] = useState('5/10');
  const [tratamiento, setTratamiento] = useState('');
  const [evolucion, setEvolucion] = useState('');

  const sessions = patient.fisioHist || [];

  const handleAddSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!zona.trim() || !tratamiento.trim()) {
      onToast('Indicá la zona tratada y la terapia aplicada');
      return;
    }
    const entry: FisioSession = {
      id: uid(),
      date: date || today(),
      zona: zona.trim(),
      dolor: dolor.trim() || '—',
      tratamiento: tratamiento.trim(),
      evolucion: evolucion.trim(),
    };
    const nextList = [entry, ...sessions].sort((a, b) =>
      b.date.localeCompare(a.date),
    );
    await onSavePatient({...patient, fisioHist: nextList});
    setZona('');
    setTratamiento('');
    setEvolucion('');
    onToast('Sesión de fisioterapia registrada');
  };

  const handleDeleteSession = async (id: string) => {
    await onSavePatient({
      ...patient,
      fisioHist: sessions.filter((s) => s.id !== id),
    });
    onToast('Sesión quitada');
  };

  return (
    <div className="space-y-4">
      <form
        onSubmit={handleAddSession}
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-3"
      >
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Registro de fisioterapia / evaluación kinésica
          </h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Fecha
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </label>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 lg:col-span-2">
            Zona afectada / Diagnóstico kinésico
            <input
              type="text"
              value={zona}
              onChange={(e) => setZona(e.target.value)}
              placeholder="Ej. Columna cervical, ATM derecha, rodilla…"
              className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </label>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Escala de dolor (EVA)
            <select
              value={dolor}
              onChange={(e) => setDolor(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {[
                '0/10 (Sin dolor)',
                '1/10',
                '2/10',
                '3/10 (Leve)',
                '4/10',
                '5/10 (Moderado)',
                '6/10',
                '7/10 (Intenso)',
                '8/10',
                '9/10',
                '10/10 (Máximo)',
              ].map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 sm:col-span-2">
            Tratamiento / Terapia aplicada
            <input
              type="text"
              value={tratamiento}
              onChange={(e) => setTratamiento(e.target.value)}
              placeholder="Ej. Terapia manual, electroterapia, ultrasonido, ejercicios…"
              className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </label>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 sm:col-span-2">
            Evolución / Observaciones
            <input
              type="text"
              value={evolucion}
              onChange={(e) => setEvolucion(e.target.value)}
              placeholder="Respuesta a la sesión, movilidad, indicaciones…"
              className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </label>
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            className="min-h-[42px] inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Registrar sesión</span>
          </button>
        </div>
      </form>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5">
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-3">
          Historial de sesiones de fisioterapia
        </h3>
        {sessions.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Sin sesiones de fisioterapia registradas todavía.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {sessions.map((s) => (
              <div key={s.id} className="py-2.5 flex items-start gap-3">
                <span className="font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400 tabular-nums shrink-0 mt-0.5">
                  {formatDate(s.date)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {s.zona}{' '}
                    <span className="font-mono text-xs font-normal text-slate-500 dark:text-slate-400">
                      · Dolor: {s.dolor}
                    </span>
                  </div>
                  <div className="text-xs text-slate-700 dark:text-slate-300 mt-0.5">
                    {s.tratamiento}
                  </div>
                  {s.evolucion && (
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {s.evolucion}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => void handleDeleteSession(s.id)}
                  className="min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer shrink-0"
                >
                  Quitar
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

