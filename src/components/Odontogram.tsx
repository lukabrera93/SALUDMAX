import React, {useEffect, useState} from 'react';
import {RotateCcw} from 'lucide-react';
import {TOOTH_STATES, today} from '../lib/utils';
import type {Patient, ToothState, ToothSurface} from '../types/dental';
import {AnatomicalToothSvg} from './AnatomicalToothSvg';

const UPPER_RIGHT = [18, 17, 16, 15, 14, 13, 12, 11];
const UPPER_LEFT = [21, 22, 23, 24, 25, 26, 27, 28];
const LOWER_RIGHT = [48, 47, 46, 45, 44, 43, 42, 41];
const LOWER_LEFT = [31, 32, 33, 34, 35, 36, 37, 38];

const SURFACE_LABELS: Array<{key: ToothSurface; label: string; short: string}> = [
  {key: 'V', label: 'Vestibular', short: 'V'},
  {key: 'O', label: 'Oclusal / Incisal', short: 'O/I'},
  {key: 'L', label: 'Palatino / Lingual', short: 'P/L'},
  {key: 'M', label: 'Mesial', short: 'M'},
  {key: 'D', label: 'Distal', short: 'D'},
];

interface Props {
  patient: Patient;
  onSaveTooth: (
    toothNum: string,
    state: ToothState,
    obs: string,
    workDone: string,
    date: string,
    surfaces?: Partial<Record<ToothSurface, ToothState>>,
  ) => Promise<void>;
  onToast: (msg: string) => void;
}

export const Odontogram: React.FC<Props> = ({patient, onSaveTooth, onToast}) => {
  const [selectedTooth, setSelectedTooth] = useState<string | null>(null);
  const [st, setSt] = useState<ToothState>('sano');
  const [surfaces, setSurfaces] = useState<Partial<Record<ToothSurface, ToothState>>>({});
  const [obs, setObs] = useState('');
  const [workDate, setWorkDate] = useState(today());
  const [workDone, setWorkDone] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setSelectedTooth(null);
  }, [patient.id]);

  useEffect(() => {
    if (!selectedTooth) return;
    const rec = patient.teeth?.[selectedTooth];
    setSt(rec?.st || 'sano');
    setSurfaces(rec?.surfaces ? {...rec.surfaces} : {});
    setObs(rec?.o || '');
    setWorkDate(today());
    setWorkDone('');
  }, [selectedTooth, patient.teeth]);

  const handleSave = async () => {
    if (!selectedTooth) return;
    setSaving(true);
    try {
      await onSaveTooth(
        selectedTooth,
        st,
        obs,
        workDone.trim(),
        workDate || today(),
        surfaces,
      );
      setWorkDone('');
      onToast(`Pieza ${selectedTooth} guardada`);
    } finally {
      setSaving(false);
    }
  };

  const toggleSurface = (surface: ToothSurface) => {
    const applyState: ToothState = st === 'sano' ? 'caries' : st;
    setSurfaces((prev) => {
      const next = {...prev};
      if (next[surface] === applyState) {
        delete next[surface];
      } else {
        next[surface] = applyState;
      }
      return next;
    });
  };

  const getVisualToothData = (toothNum: number) => {
    const key = String(toothNum);
    const isSel = selectedTooth === key;
    const saved = patient.teeth?.[key];
    return {
      key,
      isSel,
      state: isSel ? st : saved?.st || 'sano',
      toothSurfaces: isSel ? surfaces : saved?.surfaces,
      hasObs: Boolean(saved?.o?.trim()),
    };
  };

  const renderAnatomicalTooth = (toothNum: number) => {
    const {key, isSel, state, toothSurfaces} = getVisualToothData(toothNum);
    const meta = TOOTH_STATES[state];

    return (
      <button
        key={key}
        type="button"
        onClick={() => setSelectedTooth(key)}
        title={`Pieza ${key}: ${meta.label}`}
        className={`relative p-0.5 rounded-lg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 ${
          isSel
            ? 'bg-teal-50/90 dark:bg-teal-950/50 ring-2 ring-teal-600'
            : 'hover:bg-slate-100/80 dark:hover:bg-slate-800/60'
        }`}
      >
        <AnatomicalToothSvg
          toothNum={toothNum}
          state={state}
          surfaces={toothSurfaces}
          isSelected={isSel}
          onSelectTooth={() => setSelectedTooth(key)}
          onSelectSurface={(surf) => toggleSurface(surf)}
        />
      </button>
    );
  };

  const renderNumberCell = (
    toothNum: number,
    isLastInQuad: boolean,
    isTopRow: boolean,
  ) => {
    const {key, isSel, state, hasObs} = getVisualToothData(toothNum);
    const isMarked = state !== 'sano';

    return (
      <button
        key={key}
        type="button"
        onClick={() => setSelectedTooth(key)}
        title={`Pieza ${key}: ${TOOTH_STATES[state].label}`}
        className={`relative h-8 flex items-center justify-center font-mono text-sm sm:text-[15px] font-medium tabular-nums transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 ${
          !isLastInQuad ? 'border-r border-slate-500 dark:border-slate-500' : ''
        } ${
          isTopRow ? 'items-end pb-0.5' : 'items-start pt-0.5'
        } ${
          isSel
            ? 'bg-teal-600 text-white font-bold'
            : isMarked
              ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-bold'
              : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70'
        }`}
      >
        <span>{key}</span>
        {hasObs && (
          <span
            aria-label="Con observación"
            className={`absolute top-1 right-1 w-1.5 h-1.5 rounded-full ${
              isSel ? 'bg-white' : 'bg-teal-600 dark:bg-teal-400'
            }`}
          />
        )}
      </button>
    );
  };

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5">
      {/* Shared anatomical shading gradients for all 32 teeth */}
      <svg
        width="0"
        height="0"
        aria-hidden="true"
        className="absolute pointer-events-none overflow-hidden"
      >
        <defs>
          <linearGradient id="sm-root-grad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#d9b25a" />
            <stop offset="45%" stopColor="#f6e3a8" />
            <stop offset="100%" stopColor="#d2a84e" />
          </linearGradient>
          <linearGradient id="sm-enamel-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#f3f6f1" />
            <stop offset="60%" stopColor="#e6ece4" />
            <stop offset="100%" stopColor="#d3dcd0" />
          </linearGradient>
          <linearGradient id="sm-corona-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="55%" stopColor="#fbbf24" />
            <stop offset="100%" stopColor="#d97706" />
          </linearGradient>
          <linearGradient id="sm-implant-grad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#64748b" />
            <stop offset="45%" stopColor="#e2e8f0" />
            <stop offset="100%" stopColor="#475569" />
          </linearGradient>
        </defs>
      </svg>

      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Odontograma anatómico (FDI)
        </h3>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          32 piezas permanentes · Arcada superior e inferior
        </span>
      </div>

      {/* Anatomical Dental Chart Canvas */}
      <div className="overflow-x-auto pb-2">
        <div className="min-w-[820px] rounded-xl border border-slate-200 dark:border-slate-800 bg-[#e9f0ec] dark:bg-slate-950/70 px-3 py-4">
          {/* UPPER ARCH ANATOMY (18..11 | 21..28) */}
          <div className="grid grid-cols-[1fr_14px_1fr] items-end">
            <div className="grid grid-cols-8 gap-0.5">
              {UPPER_RIGHT.map(renderAnatomicalTooth)}
            </div>
            <div aria-hidden="true" />
            <div className="grid grid-cols-8 gap-0.5">
              {UPPER_LEFT.map(renderAnatomicalTooth)}
            </div>
          </div>

          {/* CENTER FDI NUMBERING CROSS */}
          <div className="my-2 grid grid-cols-[1fr_14px_1fr] items-stretch">
            {/* Left Side: Q1 (18..11) over Q4 (48..41) */}
            <div>
              <div className="grid grid-cols-8 border-b-2 border-slate-600 dark:border-slate-400">
                {UPPER_RIGHT.map((n, idx) =>
                  renderNumberCell(n, idx === UPPER_RIGHT.length - 1, true),
                )}
              </div>
              <div className="grid grid-cols-8">
                {LOWER_RIGHT.map((n, idx) =>
                  renderNumberCell(n, idx === LOWER_RIGHT.length - 1, false),
                )}
              </div>
            </div>

            {/* Clean midline gap */}
            <div aria-hidden="true" />

            {/* Right Side: Q2 (21..28) over Q3 (31..38) */}
            <div>
              <div className="grid grid-cols-8 border-b-2 border-slate-600 dark:border-slate-400">
                {UPPER_LEFT.map((n, idx) =>
                  renderNumberCell(n, idx === UPPER_LEFT.length - 1, true),
                )}
              </div>
              <div className="grid grid-cols-8">
                {LOWER_LEFT.map((n, idx) =>
                  renderNumberCell(n, idx === LOWER_LEFT.length - 1, false),
                )}
              </div>
            </div>
          </div>

          {/* LOWER ARCH ANATOMY (48..41 | 31..38) */}
          <div className="grid grid-cols-[1fr_14px_1fr] items-start">
            <div className="grid grid-cols-8 gap-0.5">
              {LOWER_RIGHT.map(renderAnatomicalTooth)}
            </div>
            <div aria-hidden="true" />
            <div className="grid grid-cols-8 gap-0.5">
              {LOWER_LEFT.map(renderAnatomicalTooth)}
            </div>
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-600 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800 pt-3">
        {Object.entries(TOOTH_STATES).map(([k, val]) => (
          <span key={k} className="inline-flex items-center gap-1.5">
            <i
              className={`inline-block w-2.5 h-2.5 rounded-full border ${val.bgClass} ${val.borderClass}`}
            />
            {val.label}
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5">
          <i className="inline-block w-2 h-2 rounded-full bg-teal-600 dark:bg-teal-400" />
          Con observación
        </span>
      </div>

      {/* Selected Tooth Clinical Editor */}
      {selectedTooth ? (
        <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-sm font-semibold text-teal-700 dark:text-teal-400">
                Pieza dental {selectedTooth}
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Elegí el estado general o marcá caras específicas directamente en la pieza o abajo.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedTooth(null)}
              className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
            >
              Cerrar editor
            </button>
          </div>

          {/* Quick State Selector */}
          <div>
            <div className="text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Estado de la pieza
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(Object.entries(TOOTH_STATES) as Array<[ToothState, (typeof TOOTH_STATES)['sano']]>).map(
                ([k, val]) => {
                  const active = st === k;
                  return (
                    <button
                      key={k}
                      type="button"
                      onClick={() => {
                        setSt(k);
                        if (k === 'sano' || k === 'aus' || k === 'ext') {
                          setSurfaces({});
                        }
                      }}
                      className={`min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                        active
                          ? 'border-teal-600 bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-200 ring-1 ring-teal-600'
                          : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:border-slate-300'
                      }`}
                    >
                      <i
                        className={`inline-block w-2.5 h-2.5 rounded-full border ${val.bgClass} ${val.borderClass}`}
                      />
                      <span>{val.label}</span>
                    </button>
                  );
                },
              )}
            </div>
          </div>

          {/* Optional Per-Surface Markings */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400 mr-1">
                Caras ({st === 'sano' ? 'Caries' : TOOTH_STATES[st].label}):
              </span>
              {SURFACE_LABELS.map(({key, label, short}) => {
                const surfState = surfaces[key];
                const meta = surfState ? TOOTH_STATES[surfState] : null;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => toggleSurface(key)}
                    title={label}
                    className={`min-h-[32px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      meta
                        ? 'border-slate-400 dark:border-slate-500 bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-400 hover:border-teal-500'
                    }`}
                  >
                    {meta && (
                      <i
                        className={`inline-block w-2 h-2 rounded-full ${meta.bgClass}`}
                      />
                    )}
                    <span>{short}</span>
                  </button>
                );
              })}
            </div>
            {Object.keys(surfaces).length > 0 && (
              <button
                type="button"
                onClick={() => setSurfaces({})}
                className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Limpiar caras</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Fecha
              <input
                type="date"
                value={workDate}
                onChange={(e) => setWorkDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </label>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Trabajo realizado (va al historial)
              <input
                type="text"
                value={workDone}
                onChange={(e) => setWorkDone(e.target.value)}
                placeholder="Ej. Resina oclusal, endodoncia…"
                className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </label>
          </div>

          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Observaciones
            <textarea
              value={obs}
              onChange={(e) => setObs(e.target.value)}
              rows={2}
              placeholder="Notas clínicas sobre esta pieza…"
              className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </label>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSave()}
              className="min-h-[42px] px-5 py-2 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {saving ? 'Guardando…' : 'Guardar diente'}
            </button>
          </div>
        </div>
      ) : (
        <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
          Tocá cualquier pieza dental o su número FDI para registrar su estado, marcar caras, anotar un trabajo o agregar observaciones.
        </p>
      )}
    </div>
  );
};
