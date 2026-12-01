import React, {useEffect, useMemo, useState} from 'react';
import {Activity, CalendarPlus, CheckCircle2, Smile} from 'lucide-react';
import {
  formatDate,
  getClinicalAreaLabel,
  getPatientAreaLabel,
  resolveRecordArea,
  today,
  uid,
} from '../lib/utils';
import type {Appointment, ClinicalArea, Patient} from '../types/dental';

interface Props {
  patients: Patient[];
  appointments: Appointment[];
  initialPatientId: string;
  onSaveAppointment: (ap: Appointment) => Promise<void>;
  onDeleteAppointment: (id: string) => Promise<void>;
  onToast: (msg: string) => void;
}

export const AgendaView: React.FC<Props> = ({
  patients,
  appointments,
  initialPatientId,
  onSaveAppointment,
  onDeleteAppointment,
  onToast,
}) => {
  const initialArea: ClinicalArea = useMemo(() => {
    const found = patients.find((p) => p.id === initialPatientId);
    return found?.area === 'fisioterapia' ? 'fisioterapia' : 'odontologia';
  }, [patients, initialPatientId]);

  const [activeArea, setActiveArea] = useState<ClinicalArea>(initialArea);
  const [pid, setPid] = useState(initialPatientId);
  const [date, setDate] = useState(today());
  const [time, setTime] = useState('09:00');
  const [mot, setMot] = useState(
    initialArea === 'fisioterapia' ? 'Sesión de fisioterapia' : 'Control odontológico',
  );
  const [filter, setFilter] = useState<'pending' | 'today' | 'all'>('pending');

  useEffect(() => {
    if (initialPatientId) {
      setPid(initialPatientId);
      const found = patients.find((p) => p.id === initialPatientId);
      if (found?.area === 'fisioterapia') {
        setActiveArea('fisioterapia');
        setMot('Sesión de fisioterapia');
      } else if (found?.area === 'odontologia') {
        setActiveArea('odontologia');
        setMot('Control odontológico');
      }
    }
  }, [initialPatientId, patients]);

  const dToday = today();
  const patientById = (id: string) => patients.find((p) => p.id === id);
  const patientName = (id: string) => patientById(id)?.nom || '—';

  const pendingCounts = useMemo(() => {
    let odonto = 0;
    let fisio = 0;
    for (const a of appointments) {
      if (a.done) continue;
      const area = resolveRecordArea(a.area, patientById(a.pid)?.area);
      if (area === 'fisioterapia') fisio += 1;
      else odonto += 1;
    }
    return {odontologia: odonto, fisioterapia: fisio};
  }, [appointments, patients]);

  const sorted = useMemo(() => {
    return [...appointments]
      .filter((a) => {
        const area = resolveRecordArea(a.area, patientById(a.pid)?.area);
        if (area !== activeArea) return false;
        if (filter === 'pending') return !a.done;
        if (filter === 'today') return a.date === dToday;
        return true;
      })
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  }, [appointments, activeArea, filter, dToday, patients]);

  const handleSwitchArea = (nextArea: ClinicalArea) => {
    setActiveArea(nextArea);
    if (
      !mot.trim() ||
      mot === 'Control odontológico' ||
      mot === 'Control' ||
      mot === 'Sesión de fisioterapia'
    ) {
      setMot(
        nextArea === 'fisioterapia' ? 'Sesión de fisioterapia' : 'Control odontológico',
      );
    }
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pid || !date) {
      onToast('Elegí paciente y fecha');
      return;
    }
    const defaultMot =
      activeArea === 'fisioterapia' ? 'Sesión de fisioterapia' : 'Control odontológico';
    await onSaveAppointment({
      id: uid(),
      pid,
      area: activeArea,
      date,
      time,
      mot: mot.trim() || defaultMot,
      done: false,
    });
    setPid('');
    setMot(defaultMot);
    onToast(`Visita de ${getClinicalAreaLabel(activeArea)} agendada`);
  };

  const isFisio = activeArea === 'fisioterapia';
  const focusCls = isFisio ? 'focus:ring-indigo-500' : 'focus:ring-teal-500';
  const btnCls = isFisio
    ? 'bg-indigo-600 hover:bg-indigo-700'
    : 'bg-teal-600 hover:bg-teal-700';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
            Agenda · {getClinicalAreaLabel(activeArea)}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Agenda separada por área clínica para diferenciar turnos y tratamientos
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
              <span className="font-mono tabular-nums opacity-85">
                ({pendingCounts.odontologia})
              </span>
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
              <span className="font-mono tabular-nums opacity-85">
                ({pendingCounts.fisioterapia})
              </span>
            </button>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
            {(
              [
                ['pending', 'Pendientes'],
                ['today', 'Hoy'],
                ['all', 'Todas'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setFilter(k)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  filter === k
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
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
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            {isFisio ? (
              <Activity className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            ) : (
              <Smile className="w-4 h-4 text-teal-600 dark:text-teal-400" />
            )}
            <span>Agendar visita de {getClinicalAreaLabel(activeArea)}</span>
          </h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Paciente
            <select
              value={pid}
              onChange={(e) => setPid(e.target.value)}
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
              placeholder={
                isFisio
                  ? 'Ej. Rehabilitación cervical, masoterapia…'
                  : 'Ej. Limpieza, endodoncia, control…'
              }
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

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5">
        {sorted.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-4">
            No hay citas de {getClinicalAreaLabel(activeArea).toLowerCase()} en este filtro.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {sorted.map((x) => (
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
                    <div className="flex flex-wrap items-baseline gap-x-2">
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {patientName(x.pid)}
                      </span>
                      <span
                        className={`text-[11px] font-semibold ${
                          isFisio
                            ? 'text-indigo-600 dark:text-indigo-400'
                            : 'text-teal-600 dark:text-teal-400'
                        }`}
                      >
                        {getClinicalAreaLabel(activeArea)}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 flex-wrap">
                      <span>{formatDate(x.date)}</span>
                      <span>·</span>
                      <span>{x.mot}</span>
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
                      onClick={() => void onSaveAppointment({...x, done: true})}
                      className={`min-h-[40px] px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer ${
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
                    onClick={() => void onDeleteAppointment(x.id)}
                    className="min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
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
