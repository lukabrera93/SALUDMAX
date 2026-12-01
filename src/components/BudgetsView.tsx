import React, {useEffect, useMemo, useState} from 'react';
import {Activity, Plus, Smile, Wallet} from 'lucide-react';
import {
  formatDate,
  formatGs,
  getClinicalAreaLabel,
  getPatientAreaLabel,
  getPaymentMethodLabel,
  PAYMENT_METHODS,
  resolveRecordArea,
  today,
  uid,
} from '../lib/utils';
import type {
  BudgetItem,
  ClinicalArea,
  Patient,
  PatientArea,
  PatientBudget,
  PaymentMethod,
} from '../types/dental';

interface Props {
  patients: Patient[];
  budgets: Record<string, PatientBudget>;
  initialPatientId: string;
  onSaveBudget: (budget: PatientBudget) => Promise<void>;
  onToast: (msg: string) => void;
}

interface EditorProps {
  budget: PatientBudget;
  patientArea?: PatientArea;
  defaultArea?: ClinicalArea;
  onSaveBudget: (budget: PatientBudget) => Promise<void>;
  onToast: (msg: string) => void;
}

export const PatientBudgetEditor: React.FC<EditorProps> = ({
  budget,
  patientArea,
  defaultArea,
  onSaveBudget,
  onToast,
}) => {
  const initialArea: ClinicalArea =
    defaultArea || (patientArea === 'fisioterapia' ? 'fisioterapia' : 'odontologia');
  const [activeArea, setActiveArea] = useState<ClinicalArea>(initialArea);

  useEffect(() => {
    if (defaultArea) {
      setActiveArea(defaultArea);
    }
  }, [defaultArea]);

  useEffect(() => {
    if (!defaultArea && patientArea === 'fisioterapia') {
      setActiveArea('fisioterapia');
    } else if (!defaultArea && patientArea === 'odontologia') {
      setActiveArea('odontologia');
    }
  }, [budget.pid, defaultArea, patientArea]);

  const [desc, setDesc] = useState('');
  const [tooth, setTooth] = useState('');
  const [price, setPrice] = useState('');

  const [selectedItemId, setSelectedItemId] = useState('');
  const [payAmt, setPayAmt] = useState('');
  const [payDate, setPayDate] = useState(today());
  const [payMethod, setPayMethod] = useState<PaymentMethod>('Efectivo');

  const itemAreaMap = useMemo(() => {
    const map = new Map<string, ClinicalArea>();
    for (const item of budget.items) {
      map.set(item.id, resolveRecordArea(item.area, patientArea));
    }
    return map;
  }, [budget.items, patientArea]);

  const areaCounts = useMemo(() => {
    let odonto = 0;
    let fisio = 0;
    for (const item of budget.items) {
      if (resolveRecordArea(item.area, patientArea) === 'fisioterapia') fisio += 1;
      else odonto += 1;
    }
    return {odontologia: odonto, fisioterapia: fisio};
  }, [budget.items, patientArea]);

  const areaItems = useMemo(
    () =>
      budget.items.filter(
        (item) => resolveRecordArea(item.area, patientArea) === activeArea,
      ),
    [budget.items, patientArea, activeArea],
  );

  const areaPays = useMemo(
    () =>
      budget.pays.filter((pay) => {
        const linkedArea = pay.itemId ? itemAreaMap.get(pay.itemId) : undefined;
        const resolved = linkedArea || resolveRecordArea(pay.area, patientArea);
        return resolved === activeArea;
      }),
    [budget.pays, itemAreaMap, patientArea, activeArea],
  );

  const paidByItemId = useMemo(() => {
    const totals: Record<string, number> = {};
    for (const pay of areaPays) {
      if (pay.itemId) {
        totals[pay.itemId] = (totals[pay.itemId] || 0) + (Number(pay.amt) || 0);
      }
    }
    return totals;
  }, [areaPays]);

  const getItemRemaining = (item: BudgetItem) => {
    const paid = paidByItemId[item.id] || 0;
    return Math.max(0, (Number(item.pr) || 0) - paid);
  };

  // Reset payment work selection when switching area or patient
  useEffect(() => {
    const firstPending = areaItems.find((i) => getItemRemaining(i) > 0) || areaItems[0];
    setSelectedItemId(firstPending ? firstPending.id : '');
    setPayAmt('');
  }, [activeArea, budget.pid]);

  // Keep selectedItemId valid if works list changes
  useEffect(() => {
    if (selectedItemId && !areaItems.some((i) => i.id === selectedItemId)) {
      const nextItem = areaItems.find((i) => getItemRemaining(i) > 0) || areaItems[0];
      setSelectedItemId(nextItem ? nextItem.id : '');
    }
  }, [areaItems, selectedItemId]);

  const selectedWork = areaItems.find((i) => i.id === selectedItemId) || null;
  const selectedWorkPaid = selectedWork ? paidByItemId[selectedWork.id] || 0 : 0;
  const selectedWorkRemaining = selectedWork ? getItemRemaining(selectedWork) : 0;

  const totalBudgeted = areaItems.reduce((t, i) => t + (Number(i.pr) || 0), 0);
  const totalDone = areaItems
    .filter((i) => i.done)
    .reduce((t, i) => t + (Number(i.pr) || 0), 0);
  const totalPaid = areaPays.reduce((t, p) => t + (Number(p.amt) || 0), 0);

  const isFisio = activeArea === 'fisioterapia';
  const focusCls = isFisio ? 'focus:ring-indigo-500' : 'focus:ring-teal-500';
  const btnCls = isFisio
    ? 'bg-indigo-600 hover:bg-indigo-700'
    : 'bg-teal-600 hover:bg-teal-700';

  const formatWorkLabel = (item: BudgetItem) =>
    item.t ? `${item.d} (${item.t})` : item.d;

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const pr = Number(price);
    if (!desc.trim() || !pr) {
      onToast('Completá descripción y precio');
      return;
    }
    const newItem: BudgetItem = {
      id: uid(),
      area: activeArea,
      d: desc.trim(),
      t: tooth.trim(),
      pr,
      done: false,
    };
    await onSaveBudget({
      ...budget,
      items: [...budget.items, newItem],
    });
    setSelectedItemId(newItem.id);
    setDesc('');
    setTooth('');
    setPrice('');
    onToast(`Trabajo de ${getClinicalAreaLabel(activeArea)} agregado`);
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

  const handleSelectWorkToPay = (nextId: string) => {
    setSelectedItemId(nextId);
    const work = areaItems.find((i) => i.id === nextId);
    if (work && !payAmt.trim()) {
      const rem = getItemRemaining(work);
      if (rem > 0) setPayAmt(String(rem));
    }
  };

  const handleAddPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(payAmt);
    if (!amt || amt <= 0) {
      onToast('Ingresá un monto válido');
      return;
    }
    if (areaItems.length > 0 && !selectedItemId) {
      onToast('Seleccioná por cuál trabajo estás cobrando');
      return;
    }
    const work = areaItems.find((i) => i.id === selectedItemId);
    const label = work ? formatWorkLabel(work) : 'Abono general';

    await onSaveBudget({
      ...budget,
      pays: [
        ...budget.pays,
        {
          id: uid(),
          area: activeArea,
          itemId: work?.id,
          itemLabel: label,
          amt,
          date: payDate || today(),
          method: payMethod,
          note: payMethod,
        },
      ],
    });
    setPayAmt('');
    onToast(`Pago en ${payMethod} registrado`);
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
      {/* Area Switcher: Odontología vs Fisioterapia separated */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Área del presupuesto
          </span>
          <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Presupuesto de {getClinicalAreaLabel(activeArea)}
          </div>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
          <button
            type="button"
            onClick={() => setActiveArea('odontologia')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              !isFisio
                ? 'bg-teal-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <Smile className="w-3.5 h-3.5" />
            <span>Odontología</span>
            <span className="font-mono tabular-nums opacity-85">
              ({areaCounts.odontologia})
            </span>
          </button>
          <button
            type="button"
            onClick={() => setActiveArea('fisioterapia')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              isFisio
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>Fisioterapia</span>
            <span className="font-mono tabular-nums opacity-85">
              ({areaCounts.fisioterapia})
            </span>
          </button>
        </div>
      </div>

      {/* KPIs for the selected area */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total {getClinicalAreaLabel(activeArea)}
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
            {formatGs(Math.max(0, totalBudgeted - totalPaid))}
          </div>
        </div>
      </div>

      {/* Works table & form */}
      <div
        className={`rounded-2xl border bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4 ${
          isFisio
            ? 'border-indigo-200 dark:border-indigo-900/60'
            : 'border-teal-200 dark:border-teal-900/60'
        }`}
      >
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Trabajos de {getClinicalAreaLabel(activeArea)}
        </h3>
        {areaItems.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Todavía no hay trabajos cargados en {getClinicalAreaLabel(activeArea).toLowerCase()}.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-2 pr-2 w-8">Estado</th>
                  <th className="py-2 pr-3">Descripción</th>
                  <th className="py-2 pr-3">
                    {isFisio ? 'Zona / Sesiones' : 'Diente'}
                  </th>
                  <th className="py-2 pr-3 text-right">Precio</th>
                  <th className="py-2 pr-3 text-right">Abonado / Saldo</th>
                  <th className="py-2 text-right"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {areaItems.map((item) => {
                  const itemPaid = paidByItemId[item.id] || 0;
                  const itemRemaining = getItemRemaining(item);
                  return (
                    <tr key={item.id}>
                      <td className="py-2.5 pr-2">
                        <input
                          type="checkbox"
                          checked={item.done}
                          onChange={() => void handleToggleItem(item.id)}
                          className={`w-4 h-4 rounded border-slate-300 dark:border-slate-700 cursor-pointer ${
                            isFisio
                              ? 'text-indigo-600 focus:ring-indigo-500'
                              : 'text-teal-600 focus:ring-teal-500'
                          }`}
                        />
                      </td>
                      <td
                        className={`py-2.5 pr-3 ${
                          item.done
                            ? 'line-through text-slate-400 dark:text-slate-500'
                            : 'text-slate-900 dark:text-slate-100 font-medium'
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
                      <td className="py-2.5 pr-3 text-right font-mono text-xs tabular-nums">
                        {itemPaid > 0 ? (
                          <div className="space-y-0.5">
                            <div className="text-emerald-600 dark:text-emerald-400 font-semibold">
                              {formatGs(itemPaid)}
                            </div>
                            <div
                              className={
                                itemRemaining === 0
                                  ? 'text-emerald-700 dark:text-emerald-300 font-semibold'
                                  : 'text-slate-500 dark:text-slate-400'
                              }
                            >
                              {itemRemaining === 0
                                ? 'Saldado'
                                : `Saldo: ${formatGs(itemRemaining)}`}
                            </div>
                          </div>
                        ) : (
                          <span className="text-slate-400 dark:text-slate-500">
                            Pendiente
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 text-right space-x-2 whitespace-nowrap">
                        {itemRemaining > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedItemId(item.id);
                              setPayAmt(String(itemRemaining));
                            }}
                            className={`text-xs font-semibold hover:underline cursor-pointer ${
                              isFisio
                                ? 'text-indigo-600 dark:text-indigo-400'
                                : 'text-teal-600 dark:text-teal-400'
                            }`}
                          >
                            Cobrar
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleDeleteItem(item.id)}
                          className="text-xs font-medium text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                        >
                          Quitar
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <form onSubmit={handleAddItem} className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2">
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 sm:col-span-2">
            {isFisio ? 'Tratamiento / Plan de sesiones' : 'Descripción del trabajo'}
            <input
              type="text"
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder={
                isFisio
                  ? 'Ej. Plan 10 sesiones kinesiología lumbar'
                  : 'Ej. Corona porcelana, Endodoncia…'
              }
              className={`mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 ${focusCls}`}
            />
          </label>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            {isFisio ? 'Zona / Sesiones' : 'Diente(s)'}
            <input
              type="text"
              value={tooth}
              onChange={(e) => setTooth(e.target.value)}
              placeholder={isFisio ? 'Ej. Lumbar · 10 ses.' : 'Ej. 16'}
              className={`mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 ${focusCls}`}
            />
          </label>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Precio (Gs.)
            <input
              type="number"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className={`mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 ${focusCls}`}
            />
          </label>
          <div className="sm:col-span-4 flex justify-end">
            <button
              type="submit"
              className={`min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-white text-sm font-semibold cursor-pointer ${btnCls}`}
            >
              <Plus className="w-4 h-4" />
              <span>Agregar trabajo de {getClinicalAreaLabel(activeArea)}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Payments section: work-linked + payment method dropdown */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Pagos · {getClinicalAreaLabel(activeArea)}
          </h3>
          {selectedWork && (
            <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              Cobrando: <strong className="text-slate-800 dark:text-slate-200">{selectedWork.d}</strong> · Abonado {formatGs(selectedWorkPaid)} / Saldo {formatGs(selectedWorkRemaining)}
            </span>
          )}
        </div>

        {areaPays.length > 0 && (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {areaPays.map((pay) => {
              const linkedWork = pay.itemId
                ? budget.items.find((i) => i.id === pay.itemId)
                : undefined;
              const workDisplay = linkedWork
                ? formatWorkLabel(linkedWork)
                : pay.itemLabel || 'Abono general';
              const methodDisplay = getPaymentMethodLabel(pay);
              return (
                <div
                  key={pay.id}
                  className="py-2.5 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                      {formatDate(pay.date)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {workDisplay}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Forma de pago: <span className="font-medium text-slate-700 dark:text-slate-300">{methodDisplay}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-sm font-semibold text-emerald-600 dark:text-emerald-400 font-mono tabular-nums">
                      {formatGs(pay.amt)}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleDeletePayment(pay.id)}
                      className="text-xs font-medium text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                    >
                      Quitar
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <form onSubmit={handleAddPayment} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 lg:col-span-2">
            Trabajo que está cobrando
            <select
              value={selectedItemId}
              onChange={(e) => handleSelectWorkToPay(e.target.value)}
              className={`mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 ${focusCls}`}
            >
              {areaItems.length === 0 ? (
                <option value="">Abono general (sin trabajos cargados)</option>
              ) : (
                <>
                  <option value="">Seleccionar trabajo a cobrar…</option>
                  {areaItems.map((item) => {
                    const rem = getItemRemaining(item);
                    return (
                      <option key={item.id} value={item.id}>
                        {formatWorkLabel(item)} — Total {formatGs(item.pr)} ·{' '}
                        {rem === 0 ? 'Saldado' : `Saldo ${formatGs(rem)}`}
                      </option>
                    );
                  })}
                </>
              )}
            </select>
          </label>

          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Monto abonado (Gs.)
            <input
              type="number"
              value={payAmt}
              onChange={(e) => setPayAmt(e.target.value)}
              placeholder={
                selectedWorkRemaining > 0 ? String(selectedWorkRemaining) : '0'
              }
              className={`mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 ${focusCls}`}
            />
          </label>

          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Forma de pago
            <select
              value={payMethod}
              onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
              className={`mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 ${focusCls}`}
            >
              {PAYMENT_METHODS.map((method) => (
                <option key={method} value={method}>
                  {method}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Fecha
            <input
              type="date"
              value={payDate}
              onChange={(e) => setPayDate(e.target.value)}
              className={`mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 ${focusCls}`}
            />
          </label>

          <div className="sm:col-span-2 lg:col-span-3 flex items-end justify-end">
            <button
              type="submit"
              className={`min-h-[42px] inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-white text-sm font-semibold cursor-pointer ${btnCls}`}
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

  const selectedPatient = patients.find((p) => p.id === pid);
  const budget: PatientBudget | null = pid
    ? budgets[pid] || {pid, items: [], pays: []}
    : null;

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
          Presupuestos
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Presupuestos y cobros diferenciados por Odontología y Fisioterapia
        </p>
      </div>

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
                {p.area ? ` (${getPatientAreaLabel(p.area)})` : ''}
              </option>
            ))}
          </select>
        </label>
      </div>

      {budget && (
        <PatientBudgetEditor
          budget={budget}
          patientArea={selectedPatient?.area}
          onSaveBudget={onSaveBudget}
          onToast={onToast}
        />
      )}
    </div>
  );
};
