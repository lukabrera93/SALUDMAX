import React, {useState} from 'react';
import {Plus, Printer} from 'lucide-react';
import {
  formatDate,
  formatGs,
  getClinicalAreaLabel,
  getPaymentMethodLabel,
  resolveRecordArea,
  today,
  uid,
} from '../lib/utils';
import type {ClinicData, Expense} from '../types/dental';

interface Props {
  data: ClinicData;
  onSaveExpense: (ex: Expense) => Promise<void>;
  onDeleteExpense: (id: string) => Promise<void>;
  onToast: (msg: string) => void;
}

export const BalanceView: React.FC<Props> = ({
  data,
  onSaveExpense,
  onDeleteExpense,
  onToast,
}) => {
  const [from, setFrom] = useState(today().slice(0, 8) + '01');
  const [to, setTo] = useState(today());

  const [exDate, setExDate] = useState(today());
  const [exCat, setExCat] = useState('Alquiler');
  const [exDetail, setExDetail] = useState('');
  const [exAmount, setExAmount] = useState('');

  const allPays = Object.entries(data.bu).flatMap(([pid, b]) =>
    b.pays.map((p) => ({...p, pid})),
  );
  const income = allPays
    .filter((x) => x.date >= from && x.date <= to)
    .sort((a, b) => a.date.localeCompare(b.date));
  const expenses = data.ex
    .filter((x) => x.d >= from && x.d <= to)
    .sort((a, b) => a.d.localeCompare(b.d));

  const totalIn = income.reduce((t, x) => t + (Number(x.amt) || 0), 0);
  const totalOut = expenses.reduce((t, x) => t + (Number(x.m) || 0), 0);

  const patientById = (id: string) => data.pts.find((p) => p.id === id);
  const patientName = (id: string) => patientById(id)?.nom || '—';

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    const m = Number(exAmount);
    if (!m) {
      onToast('Ingresá el monto');
      return;
    }
    await onSaveExpense({
      id: uid(),
      d: exDate || today(),
      c: exCat.trim() || 'General',
      n: exDetail.trim(),
      m,
    });
    setExDetail('');
    setExAmount('');
    onToast('Egreso agregado');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 noprint">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
          Balance
        </h2>
        <button
          type="button"
          onClick={() => window.print()}
          className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          <span>Imprimir balance</span>
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 noprint">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Desde
            <input
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </label>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Hasta
            <input
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </label>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-5">
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          {data.cfg.name || 'SaludMax'} — Balance del {formatDate(from)} al{' '}
          {formatDate(to)}
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Ingresos
            </span>
            <div className="mt-1 text-xl font-bold text-emerald-600 dark:text-emerald-400 font-mono tabular-nums">
              {formatGs(totalIn)}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Egresos
            </span>
            <div className="mt-1 text-xl font-bold text-red-600 dark:text-red-400 font-mono tabular-nums">
              {formatGs(totalOut)}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Resultado
            </span>
            <div className="mt-1 text-xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
              {formatGs(totalIn - totalOut)}
            </div>
          </div>
        </div>

        <div>
          <h4 className="text-xs font-semibold text-teal-700 dark:text-teal-400 mb-2">
            Ingresos
          </h4>
          {income.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">Sin ingresos</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {income.map((x) => {
                    const area = resolveRecordArea(x.area, patientById(x.pid)?.area);
                    const methodLabel = getPaymentMethodLabel(x);
                    const detail = x.itemLabel
                      ? `${x.itemLabel} · ${methodLabel}`
                      : methodLabel;
                    return (
                      <tr key={x.id}>
                        <td className="py-2 pr-3 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                          {formatDate(x.date)}
                        </td>
                        <td className="py-2 pr-3 font-medium text-slate-900 dark:text-slate-100">
                          {patientName(x.pid)}{' '}
                          <span
                            className={`text-[11px] font-semibold ${
                              area === 'fisioterapia'
                                ? 'text-indigo-600 dark:text-indigo-400'
                                : 'text-teal-600 dark:text-teal-400'
                            }`}
                          >
                            ({getClinicalAreaLabel(area)})
                          </span>
                        </td>
                        <td className="py-2 pr-3 text-slate-600 dark:text-slate-400">
                          {detail}
                        </td>
                        <td className="py-2 text-right font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                          {formatGs(x.amt)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div>
          <h4 className="text-xs font-semibold text-teal-700 dark:text-teal-400 mb-2">
            Egresos
          </h4>
          {expenses.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">Sin egresos</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {expenses.map((x) => (
                    <tr key={x.id}>
                      <td className="py-2 pr-3 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                        {formatDate(x.d)}
                      </td>
                      <td className="py-2 pr-3 font-medium text-slate-900 dark:text-slate-100">
                        {x.c}
                      </td>
                      <td className="py-2 pr-3 text-slate-600 dark:text-slate-400">
                        {x.n}
                      </td>
                      <td className="py-2 pr-3 text-right font-mono tabular-nums text-red-600 dark:text-red-400">
                        {formatGs(x.m)}
                      </td>
                      <td className="py-2 text-right noprint">
                        <button
                          type="button"
                          onClick={() => void onDeleteExpense(x.id)}
                          className="text-xs font-medium text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                        >
                          Quitar
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <form
        onSubmit={handleAddExpense}
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-3 noprint"
      >
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Registrar egreso
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Fecha
            <input
              type="date"
              value={exDate}
              onChange={(e) => setExDate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </label>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Categoría
            <input
              type="text"
              value={exCat}
              onChange={(e) => setExCat(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </label>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Detalle
            <input
              type="text"
              value={exDetail}
              onChange={(e) => setExDetail(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </label>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Monto (Gs.)
            <input
              type="number"
              value={exAmount}
              onChange={(e) => setExAmount(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </label>
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            className="min-h-[42px] inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Agregar egreso</span>
          </button>
        </div>
      </form>
    </div>
  );
};
