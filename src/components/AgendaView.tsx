import React, {useMemo, useState} from 'react';
import {CalendarPlus, CheckCircle2} from 'lucide-react';
import {formatDate, getPatientAreaLabel, today, uid} from '../lib/utils';
import type {Appointment, Patient} from '../types/dental';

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
  const [pid, setPid] = useState(initialPatientId);
  const [date, setDate] = useState(today());
  const [time, setTime] = useState('09:00');
  const [mot, setMot] = useState('Control');
  const [filter, setFilter] = useState<'pending' | 'today' | 'all'>('pending');

  const dToday = today();

  const sorted = useMemo(() => {
    return [...appointments]
      .filter((a) => {
        if (filter === 'pending') return !a.done;
        if (filter === 'today') return a.date === dToday;
        return true;
      })
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  }, [appointments, filter, dToday]);

  const patientById = (id: string) => patients.find((p) => p.id === id);
  const patientName = (id: string) => patientById(id)?.nom || '—';

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pid || !date) {
      onToast('Elegí paciente y fecha');
      return;
    }
    await onSaveAppointment({
      id: uid(),
      pid,
      date,
      time,
      mot: mot.trim() || 'Control',
      done: false,
    });
    setPid('');
    onToast('Visita agendada');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
          Agenda
        </h2>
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

      <form
        onSubmit={handleAdd}
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-3"
      >
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Agendar visita
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Paciente
            <select
              value={pid}
              onChange={(e) => setPid(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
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
              className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </label>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Hora
            <input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </label>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Motivo
            <input
              type="text"
              value={mot}
              onChange={(e) => setMot(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </label>
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            className="min-h-[42px] inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 transition-colors cursor-pointer"
          >
            <CalendarPlus className="w-4 h-4" />
            <span>Agendar</span>
          </button>
        </div>
      </form>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5">
        {sorted.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-4">
            No hay citas para mostrar en este filtro.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {sorted.map((x) => (
              <div
                key={x.id}
                className="py-3 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="w-11 h-11 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 font-mono text-xs font-bold flex flex-col items-center justify-center shrink-0 tabular-nums">
                    <span>{formatDate(x.date).slice(0, 5)}</span>
                    <span className="text-[10px] opacity-80">{x.time || '--:--'}</span>
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-2">
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {patientName(x.pid)}
                      </span>
                      {patientById(x.pid)?.area && (
                        <span
                          className={`text-[11px] font-semibold ${
                            patientById(x.pid)?.area === 'fisioterapia'
                              ? 'text-indigo-600 dark:text-indigo-400'
                              : patientById(x.pid)?.area === 'ambas'
                                ? 'text-violet-600 dark:text-violet-400'
                                : 'text-teal-600 dark:text-teal-400'
                          }`}
                        >
                          {getPatientAreaLabel(patientById(x.pid)?.area)}
                        </span>
                      )}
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
                      className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-500 hover:text-teal-700 dark:hover:text-teal-300 cursor-pointer"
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
