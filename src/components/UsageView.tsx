import React, {useEffect, useState} from 'react';
import {AlertTriangle, FlaskConical} from 'lucide-react';
import {formatDate, formatGs, today, uid} from '../lib/utils';
import type {Patient, Supply, SupplyUsage} from '../types/dental';

interface Props {
  patients: Patient[];
  supplies: Supply[];
  usages: SupplyUsage[];
  initialPatientId: string;
  onSaveSupply: (s: Supply) => Promise<void>;
  onSaveUsage: (u: SupplyUsage) => Promise<void>;
  onDeleteUsage: (id: string) => Promise<void>;
  onToast: (msg: string) => void;
}

export const UsageView: React.FC<Props> = ({
  patients,
  supplies,
  usages,
  initialPatientId,
  onSaveSupply,
  onSaveUsage,
  onDeleteUsage,
  onToast,
}) => {
  const [pid, setPid] = useState(initialPatientId);
  const [date, setDate] = useState(today());
  const [sid, setSid] = useState('');
  const [qty, setQty] = useState('1');

  useEffect(() => {
    if (initialPatientId) setPid(initialPatientId);
  }, [initialPatientId]);

  const low = supplies.filter((s) => Number(s.q) <= Number(s.min));
  const sorted = [...usages].sort((a, b) => b.d.localeCompare(a.d));
  const totalCost = sorted.reduce((t, x) => t + x.q * x.c, 0);
  const patientName = (id: string) =>
    patients.find((p) => p.id === id)?.nom || '—';

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const s = supplies.find((x) => x.id === sid);
    const q = Number(qty);
    if (!pid || !s || !(q > 0)) {
      onToast('Elegí paciente, insumo y cantidad');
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
      pid,
      sid: s.id,
      n: s.n,
      q,
      c: Number(s.c) || 0,
    });
    setPid('');
    setSid('');
    setQty('1');
    onToast(nextQ <= Number(s.min) ? `Salida registrada. Stock bajo de ${s.n}` : 'Salida registrada');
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
      <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
        Uso de insumos
      </h2>

      {low.length > 0 && (
        <div className="rounded-2xl border border-amber-200 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 flex items-center gap-2.5 text-sm text-amber-900 dark:text-amber-200">
          <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <span>
            <strong>Stock bajo:</strong> {low.map((s) => `${s.n} (${s.q})`).join(', ')}
          </span>
        </div>
      )}

      <form
        onSubmit={handleAdd}
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-3"
      >
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Registrar salida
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
          Historial de salidas
        </h3>
        {sorted.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-3">
            Sin salidas registradas.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-2 pr-3">Fecha</th>
                  <th className="py-2 pr-3">Paciente</th>
                  <th className="py-2 pr-3">Insumo</th>
                  <th className="py-2 pr-3 text-right">Cant.</th>
                  <th className="py-2 pr-3 text-right">Costo</th>
                  <th className="py-2 text-right"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {sorted.map((x) => (
                  <tr key={x.id}>
                    <td className="py-2.5 pr-3 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400">
                      {formatDate(x.d)}
                    </td>
                    <td className="py-2.5 pr-3 font-medium text-slate-900 dark:text-slate-100">
                      {patientName(x.pid)}
                    </td>
                    <td className="py-2.5 pr-3 text-slate-700 dark:text-slate-300">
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
        {sorted.length > 0 && (
          <p className="mt-3 text-xs font-medium text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            Costo total de insumos usados: {formatGs(totalCost)}
          </p>
        )}
      </div>
    </div>
  );
};
