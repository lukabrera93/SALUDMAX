import React, {useEffect, useState} from 'react';
import {Plus, Wallet} from 'lucide-react';
import {formatDate, formatGs, today, uid} from '../lib/utils';
import type {Patient, PatientBudget} from '../types/dental';

interface Props {
  patients: Patient[];
  budgets: Record<string, PatientBudget>;
  initialPatientId: string;
  onSaveBudget: (budget: PatientBudget) => Promise<void>;
  onToast: (msg: string) => void;
}

interface EditorProps {
  budget: PatientBudget;
  onSaveBudget: (budget: PatientBudget) => Promise<void>;
  onToast: (msg: string) => void;
}

export const PatientBudgetEditor: React.FC<EditorProps> = ({
  budget,
  onSaveBudget,
  onToast,
}) => {
  const [desc, setDesc] = useState('');
  const [tooth, setTooth] = useState('');
  const [price, setPrice] = useState('');

  const [payAmt, setPayAmt] = useState('');
  const [payDate, setPayDate] = useState(today());
  const [payNote, setPayNote] = useState('');

  const totalBudgeted = budget.items.reduce((t, i) => t + (Number(i.pr) || 0), 0);
  const totalDone = budget.items
    .filter((i) => i.done)
    .reduce((t, i) => t + (Number(i.pr) || 0), 0);
  const totalPaid = budget.pays.reduce((t, p) => t + (Number(p.amt) || 0), 0);

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const pr = Number(price);
    if (!desc.trim() || !pr) {
      onToast('Completá descripción y precio');
      return;
    }
    await onSaveBudget({
      ...budget,
      items: [
        ...budget.items,
        {id: uid(), d: desc.trim(), t: tooth.trim(), pr, done: false},
      ],
    });
    setDesc('');
    setTooth('');
    setPrice('');
    onToast('Trabajo agregado al presupuesto');
  };

  const handleToggleItem = async (id: string) => {
    await onSaveBudget({
      ...budget,
      items: budget.items.map((i) => (i.id === id ? {...i, done: !i.done} : i)),
    });
  };

  const handleDeleteItem = async (id: string) => {
    await onSaveBudget({
      ...budget,
      items: budget.items.filter((i) => i.id !== id),
    });
    onToast('Trabajo quitado del presupuesto');
  };

  const handleAddPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(payAmt);
    if (!amt) {
      onToast('Ingresá el monto');
      return;
    }
    await onSaveBudget({
      ...budget,
      pays: [
        ...budget.pays,
        {
          id: uid(),
          amt,
          date: payDate || today(),
          note: payNote.trim(),
        },
      ],
    });
    setPayAmt('');
    setPayNote('');
    onToast('Pago registrado');
  };

  const handleDeletePayment = async (id: string) => {
    await onSaveBudget({
      ...budget,
      pays: budget.pays.filter((p) => p.id !== id),
    });
    onToast('Pago quitado');
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total presupuestado
          </span>
          <div className="mt-1 text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
            {formatGs(totalBudgeted)}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Trabajo realizado
          </span>
          <div className="mt-1 text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
            {formatGs(totalDone)}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Abonado
          </span>
          <div className="mt-1 text-lg sm:text-xl font-bold text-emerald-600 dark:text-emerald-400 font-mono tabular-nums">
            {formatGs(totalPaid)}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Falta abonar
          </span>
          <div className="mt-1 text-lg sm:text-xl font-bold text-red-600 dark:text-red-400 font-mono tabular-nums">
            {formatGs(totalBudgeted - totalPaid)}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4">
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Trabajos
        </h3>
        {budget.items.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-2 pr-2 w-8">Estado</th>
                  <th className="py-2 pr-3">Descripción</th>
                  <th className="py-2 pr-3">Diente</th>
                  <th className="py-2 pr-3 text-right">Precio</th>
                  <th className="py-2 text-right"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {budget.items.map((item) => (
                  <tr key={item.id}>
                    <td className="py-2.5 pr-2">
                      <input
                        type="checkbox"
                        checked={item.done}
                        onChange={() => void handleToggleItem(item.id)}
                        className="w-4 h-4 rounded border-slate-300 dark:border-slate-700 text-teal-600 focus:ring-teal-500 cursor-pointer"
                      />
                    </td>
                    <td
                      className={`py-2.5 pr-3 ${
                        item.done
                          ? 'line-through text-slate-400 dark:text-slate-500'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {item.d}
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-xs text-slate-600 dark:text-slate-400">
                      {item.t || '—'}
                    </td>
                    <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                      {formatGs(item.pr)}
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => void handleDeleteItem(item.id)}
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

        <form onSubmit={handleAddItem} className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2">
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 sm:col-span-2">
            Descripción
            <input
              type="text"
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="Ej. Corona porcelana"
              className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </label>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Diente(s)
            <input
              type="text"
              value={tooth}
              onChange={(e) => setTooth(e.target.value)}
              placeholder="Ej. 16"
              className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </label>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Precio (Gs.)
            <input
              type="number"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </label>
          <div className="sm:col-span-4 flex justify-end">
            <button
              type="submit"
              className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Agregar trabajo</span>
            </button>
          </div>
        </form>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4">
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Pagos
        </h3>
        {budget.pays.length > 0 && (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {budget.pays.map((pay) => (
              <div key={pay.id} className="py-2.5 flex items-center gap-3">
                <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                  {formatDate(pay.date)}
                </span>
                <span className="text-sm text-slate-800 dark:text-slate-200 flex-1 truncate">
                  {pay.note || 'Abono'}
                </span>
                <span className="text-sm font-semibold text-emerald-600 dark:text-emerald-400 font-mono tabular-nums shrink-0">
                  {formatGs(pay.amt)}
                </span>
                <button
                  type="button"
                  onClick={() => void handleDeletePayment(pay.id)}
                  className="text-xs font-medium text-red-600 dark:text-red-400 hover:underline shrink-0 cursor-pointer"
                >
                  Quitar
                </button>
              </div>
            ))}
          </div>
        )}

        <form onSubmit={handleAddPayment} className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Monto abonado (Gs.)
            <input
              type="number"
              value={payAmt}
              onChange={(e) => setPayAmt(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </label>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Fecha
            <input
              type="date"
              value={payDate}
              onChange={(e) => setPayDate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </label>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Nota
            <input
              type="text"
              value={payNote}
              onChange={(e) => setPayNote(e.target.value)}
              placeholder="Efectivo / Transferencia"
              className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </label>
          <div className="sm:col-span-3 flex justify-end">
            <button
              type="submit"
              className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 cursor-pointer"
            >
              <Wallet className="w-4 h-4" />
              <span>Registrar pago</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const BudgetsView: React.FC<Props> = ({
  patients,
  budgets,
  initialPatientId,
  onSaveBudget,
  onToast,
}) => {
  const [pid, setPid] = useState(initialPatientId);

  useEffect(() => {
    if (initialPatientId) setPid(initialPatientId);
  }, [initialPatientId]);

  const budget: PatientBudget | null = pid
    ? budgets[pid] || {pid, items: [], pays: []}
    : null;

  return (
    <div className="space-y-4">
      <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
        Presupuestos
      </h2>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5">
        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
          Paciente
          <select
            value={pid}
            onChange={(e) => setPid(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
          >
            <option value="">Seleccionar paciente…</option>
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nom}
              </option>
            ))}
          </select>
        </label>
      </div>

      {budget && (
        <PatientBudgetEditor
          budget={budget}
          onSaveBudget={onSaveBudget}
          onToast={onToast}
        />
      )}
    </div>
  );
};
