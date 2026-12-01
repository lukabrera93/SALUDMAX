import React from 'react';
import {AlertTriangle, CalendarClock, CheckCircle2, Plus, Wallet} from 'lucide-react';
import {
  currentWeekRange,
  formatDate,
  formatGs,
  getClinicalAreaLabel,
  getPaymentMethodLabel,
  resolveRecordArea,
  today,
} from '../lib/utils';
import type {Appointment, ClinicData, TabKey} from '../types/dental';

interface Props {
  data: ClinicData;
  isMobileSimple?: boolean;
  onNavigate: (tab: TabKey, patientId?: string) => void;
  onMarkAppointmentDone: (ap: Appointment) => Promise<void>;
}

export const HomeView: React.FC<Props> = ({
  data,
  isMobileSimple = false,
  onNavigate,
  onMarkAppointmentDone,
}) => {
  const [weekStart, weekEnd] = currentWeekRange();
  const dToday = today();

  const doneWeek = data.ap.filter(
    (x) => x.date >= weekStart && x.date <= weekEnd && x.done,
  );
  const distinctPatients = new Set(doneWeek.map((x) => x.pid)).size;

  const allPays = Object.entries(data.bu).flatMap(([pid, b]) =>
    b.pays.map((p) => ({...p, pid})),
  );
  const weekIncome = allPays.filter(
    (x) => x.date >= weekStart && x.date <= weekEnd,
  );
  const weekExpenses = data.ex.filter(
    (x) => x.d >= weekStart && x.d <= weekEnd,
  );

  const totalIn = weekIncome.reduce((t, x) => t + (Number(x.amt) || 0), 0);
  const totalOut = weekExpenses.reduce((t, x) => t + (Number(x.m) || 0), 0);
  const net = totalIn - totalOut;

  const upcoming = data.ap
    .filter((x) => !x.done && x.date >= dToday)
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
    .slice(0, isMobileSimple ? 6 : 8);

  const lowSupplies = data.sup.filter((s) => Number(s.q) <= Number(s.min));
  const patientById = (pid: string) => data.pts.find((p) => p.id === pid);
  const patientName = (pid: string) => patientById(pid)?.nom || '—';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
            Resumen de la semana
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            {formatDate(weekStart)} – {formatDate(weekEnd)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('ag')}
            className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Nueva cita</span>
          </button>
        </div>
      </div>

      {lowSupplies.length > 0 && (
        <div className="rounded-2xl border border-amber-200 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 text-sm text-amber-900 dark:text-amber-200">
            <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>
              <strong>Stock bajo:</strong>{' '}
              {lowSupplies.map((s) => `${s.n} (${s.q})`).join(', ')}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('sup')}
            className="text-xs font-semibold text-amber-800 dark:text-amber-300 underline underline-offset-2 cursor-pointer"
          >
            Ver insumos
          </button>
        </div>
      )}

      <div
        className={`grid gap-3 ${
          isMobileSimple
            ? 'grid-cols-2'
            : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5'
        }`}
      >
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Atenciones
          </span>
          <div className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
            {doneWeek.length}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Pacientes distintos
          </span>
          <div className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
            {distinctPatients}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Ingresó
          </span>
          <div className="mt-1 text-xl sm:text-2xl font-bold text-emerald-600 dark:text-emerald-400 font-mono tabular-nums truncate">
            {formatGs(totalIn)}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Salió
          </span>
          <div className="mt-1 text-xl sm:text-2xl font-bold text-red-600 dark:text-red-400 font-mono tabular-nums truncate">
            {formatGs(totalOut)}
          </div>
        </div>
        <div
          className={`rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 ${
            isMobileSimple ? 'col-span-2' : ''
          }`}
        >
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Neto semanal
          </span>
          <div className="mt-1 text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
            {formatGs(net)}
          </div>
        </div>
      </div>

      <div className={`grid gap-4 ${isMobileSimple ? 'grid-cols-1' : 'lg:grid-cols-2'}`}>
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              <span>Próximas citas</span>
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('ag')}
              className="text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
            >
              Ver agenda
            </button>
          </div>
          {upcoming.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-4">
              Sin citas pendientes próximas.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {upcoming.map((ap) => {
                const area = resolveRecordArea(ap.area, patientById(ap.pid)?.area);
                const isFisio = area === 'fisioterapia';
                return (
                  <div
                    key={ap.id}
                    className="py-3 flex items-center gap-3 justify-between"
                  >
                    <button
                      type="button"
                      onClick={() => onNavigate('pts', ap.pid)}
                      className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <div
                        className={`w-10 h-10 rounded-xl font-mono text-xs font-bold flex items-center justify-center shrink-0 ${
                          isFisio
                            ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                            : 'bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300'
                        }`}
                      >
                        {formatDate(ap.date).slice(0, 5)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-baseline gap-x-2">
                          <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {patientName(ap.pid)}
                          </span>
                          <span
                            className={`text-[11px] font-semibold ${
                              isFisio
                                ? 'text-indigo-600 dark:text-indigo-400'
                                : 'text-teal-600 dark:text-teal-400'
                            }`}
                          >
                            {getClinicalAreaLabel(area)}
                          </span>
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {ap.date === dToday ? 'Hoy' : formatDate(ap.date)} ·{' '}
                          {ap.time || '--:--'} · {ap.mot || 'Control'}
                        </div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => void onMarkAppointmentDone(ap)}
                      className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-teal-500 hover:text-teal-700 dark:hover:text-teal-300 transition-colors shrink-0 cursor-pointer"
                    >
                      Atendido
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2 mb-3">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Historial de la semana</span>
          </h3>
          {doneWeek.length === 0 && weekIncome.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-4">
              Aún no hay atenciones ni ingresos registrados esta semana.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {doneWeek.map((ap) => (
                <div key={`d_${ap.id}`} className="py-2.5 flex items-center gap-3">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {patientName(ap.pid)}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {formatDate(ap.date)} · {ap.mot}
                    </div>
                  </div>
                </div>
              ))}
              {weekIncome.map((pay) => {
                const area = resolveRecordArea(pay.area, patientById(pay.pid)?.area);
                const methodLabel = getPaymentMethodLabel(pay);
                return (
                  <div key={`p_${pay.id}`} className="py-2.5 flex items-center gap-3">
                    <Wallet
                      className={`w-4 h-4 shrink-0 ${
                        area === 'fisioterapia'
                          ? 'text-indigo-600 dark:text-indigo-400'
                          : 'text-teal-600 dark:text-teal-400'
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {patientName(pay.pid)}{' '}
                        <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                          · {getClinicalAreaLabel(area)}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {formatDate(pay.date)} ·{' '}
                        {pay.itemLabel ? `${pay.itemLabel} · ` : ''}
                        {methodLabel}
                      </div>
                    </div>
                    <span className="text-sm font-semibold text-emerald-600 dark:text-emerald-400 font-mono tabular-nums shrink-0">
                      {formatGs(pay.amt)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
