import React, {useState} from 'react';
import {AlertTriangle, MessageCircle, Minus, Plus} from 'lucide-react';
import {formatGs, sanitizeWhatsappUrl, today, uid} from '../lib/utils';
import type {Expense, Supply} from '../types/dental';

interface Props {
  supplies: Supply[];
  onSaveSupply: (s: Supply) => Promise<void>;
  onDeleteSupply: (id: string) => Promise<void>;
  onSaveExpense: (ex: Expense) => Promise<void>;
  onToast: (msg: string) => void;
}

export const SuppliesView: React.FC<Props> = ({
  supplies,
  onSaveSupply,
  onDeleteSupply,
  onSaveExpense,
  onToast,
}) => {
  const [name, setName] = useState('');
  const [qty, setQty] = useState('');
  const [min, setMin] = useState('');
  const [cost, setCost] = useState('');
  const [restockQty, setRestockQty] = useState<Record<string, string>>({});
  const [armedDeleteId, setArmedDeleteId] = useState<string | null>(null);

  const low = supplies.filter((s) => Number(s.q) <= Number(s.min));

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      onToast('Falta el nombre');
      return;
    }
    await onSaveSupply({
      id: uid(),
      n: name.trim(),
      q: Number(qty) || 0,
      min: Number(min) || 0,
      c: Number(cost) || 0,
    });
    setName('');
    setQty('');
    setMin('');
    setCost('');
    onToast('Insumo agregado');
  };

  const handleRestock = async (s: Supply) => {
    const q = Number(restockQty[s.id]);
    if (!(q > 0)) {
      onToast('Ingresá la cantidad');
      return;
    }
    await onSaveSupply({...s, q: Number(s.q) + q});
    if (s.c > 0) {
      await onSaveExpense({
        id: uid(),
        d: today(),
        c: 'Insumos',
        n: `Reposición: ${s.n} x${q}`,
        m: q * s.c,
      });
    }
    setRestockQty((prev) => ({...prev, [s.id]: ''}));
    onToast('Stock actualizado y egreso registrado');
  };

  const waMessage = `Pedido de insumos:\n${low
    .map((s) => `- ${s.n}: quedan ${s.q} (mín. ${s.min})`)
    .join('\n')}`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
          Insumos
        </h2>
        {low.length > 0 && (
          <a
            href={sanitizeWhatsappUrl(waMessage)}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Pedir faltantes por WhatsApp</span>
          </a>
        )}
      </div>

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
          Nuevo insumo
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Nombre
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </label>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Cantidad actual
            <input
              type="number"
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </label>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Mínimo para alerta
            <input
              type="number"
              value={min}
              onChange={(e) => setMin(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </label>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Costo unitario (Gs.)
            <input
              type="number"
              value={cost}
              onChange={(e) => setCost(e.target.value)}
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
            <span>Agregar</span>
          </button>
        </div>
      </form>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5">
        {supplies.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-4">
            Todavía no hay insumos cargados.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-2 pr-3">Insumo</th>
                  <th className="py-2 pr-3">Stock</th>
                  <th className="py-2 pr-3">Mín.</th>
                  <th className="py-2 pr-3">Costo</th>
                  <th className="py-2 pr-3">Reponer</th>
                  <th className="py-2 text-right"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {supplies.map((s) => {
                  const isLow = Number(s.q) <= Number(s.min);
                  return (
                    <tr key={s.id}>
                      <td className="py-2.5 pr-3 font-medium text-slate-900 dark:text-slate-100">
                        {s.n}
                        {isLow && (
                          <span className="ml-2 text-xs font-semibold text-red-600 dark:text-red-400">
                            · bajo
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 pr-3">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              void onSaveSupply({...s, q: Math.max(0, Number(s.q) - 1)})
                            }
                            className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center hover:border-teal-500 cursor-pointer"
                            aria-label="Restar 1"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-8 text-center font-mono font-bold tabular-nums">
                            {s.q}
                          </span>
                          <button
                            type="button"
                            onClick={() => void onSaveSupply({...s, q: Number(s.q) + 1})}
                            className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center hover:border-teal-500 cursor-pointer"
                            aria-label="Sumar 1"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                      <td className="py-2.5 pr-3">
                        <input
                          type="number"
                          value={s.min}
                          onChange={(e) =>
                            void onSaveSupply({...s, min: Number(e.target.value) || 0})
                          }
                          className="w-16 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1 text-xs font-mono tabular-nums"
                        />
                      </td>
                      <td className="py-2.5 pr-3 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                        {formatGs(s.c)}
                      </td>
                      <td className="py-2.5 pr-3">
                        <div className="inline-flex items-center gap-1.5">
                          <input
                            type="number"
                            placeholder="cant."
                            value={restockQty[s.id] || ''}
                            onChange={(e) =>
                              setRestockQty((prev) => ({...prev, [s.id]: e.target.value}))
                            }
                            className="w-16 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1 text-xs font-mono"
                          />
                          <button
                            type="button"
                            onClick={() => void handleRestock(s)}
                            className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:border-teal-500 cursor-pointer"
                          >
                            Sumar
                          </button>
                        </div>
                      </td>
                      <td className="py-2.5 text-right">
                        {armedDeleteId === s.id ? (
                          <button
                            type="button"
                            onClick={() => {
                              void onDeleteSupply(s.id);
                              setArmedDeleteId(null);
                            }}
                            className="text-xs font-semibold text-red-600 dark:text-red-400 cursor-pointer"
                          >
                            ¿Seguro?
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setArmedDeleteId(s.id);
                              window.setTimeout(() => setArmedDeleteId(null), 2500);
                            }}
                            className="text-xs font-medium text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                          >
                            Quitar
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
