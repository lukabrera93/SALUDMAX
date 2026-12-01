import React, {useEffect, useMemo, useState} from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Calendar,
  ChevronRight,
  ClipboardList,
  FileText,
  FlaskConical,
  Plus,
  Receipt,
  Save,
  Search,
  Smile,
  Trash2,
  UserPlus,
} from 'lucide-react';
import {calcAge, formatDate, getPatientAreaLabel, uid} from '../lib/utils';
import type {
  Appointment,
  ClinicConfig,
  Patient,
  PatientArea,
  PatientBudget,
  Supply,
  SupplyUsage,
  TabKey,
  ToothState,
} from '../types/dental';
import {PatientBudgetEditor} from './BudgetsView';
import {Odontogram} from './Odontogram';
import {
  PatientAgendaPanel,
  PatientFisioPanel,
  PatientPrescriptionPanel,
  PatientSupplyUsagePanel,
  type PatientRxDraft,
} from './PatientWorkspacePanels';

type PatientSubTab = 'ficha' | 'ag' | 'bu' | 'rx' | 'us';
type ConsultAreaChoice = 'odontologia' | 'fisioterapia';
type AreaFilter = 'all' | PatientArea;

function getAreaTone(area?: PatientArea) {
  if (area === 'fisioterapia') {
    return {
      avatar: 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300',
      label: 'text-indigo-700 dark:text-indigo-400',
    };
  }
  if (area === 'ambas') {
    return {
      avatar: 'bg-violet-50 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300',
      label: 'text-violet-700 dark:text-violet-400',
    };
  }
  if (area === 'odontologia') {
    return {
      avatar: 'bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300',
      label: 'text-teal-700 dark:text-teal-400',
    };
  }
  return {
    avatar: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300',
    label: 'text-slate-500 dark:text-slate-400',
  };
}

interface Props {
  patients: Patient[];
  appointments: Appointment[];
  budgets: Record<string, PatientBudget>;
  supplies: Supply[];
  usages: SupplyUsage[];
  clinicConfig: ClinicConfig;
  selectedPatientId: string | null;
  onSelectPatient: (id: string | null) => void;
  onSavePatient: (patient: Patient) => Promise<void>;
  onDeletePatient: (id: string) => Promise<void>;
  onSaveAppointment: (ap: Appointment) => Promise<void>;
  onDeleteAppointment: (id: string) => Promise<void>;
  onSaveBudget: (budget: PatientBudget) => Promise<void>;
  onSaveSupply: (supply: Supply) => Promise<void>;
  onSaveUsage: (usage: SupplyUsage) => Promise<void>;
  onDeleteUsage: (id: string) => Promise<void>;
  onJumpTo: (tab: TabKey, patientId?: string) => void;
  onToast: (msg: string) => void;
}

interface PatientFormState {
  nom: string;
  ci: string;
  nac: string;
  tel: string;
  dir: string;
  al: string;
  nt: string;
}

const emptyForm = (): PatientFormState => ({
  nom: '',
  ci: '',
  nac: '',
  tel: '',
  dir: '',
  al: '',
  nt: '',
});

export const PatientsView: React.FC<Props> = ({
  patients,
  appointments,
  budgets,
  supplies,
  usages,
  clinicConfig,
  selectedPatientId,
  onSelectPatient,
  onSavePatient,
  onDeletePatient,
  onSaveAppointment,
  onDeleteAppointment,
  onSaveBudget,
  onSaveSupply,
  onSaveUsage,
  onDeleteUsage,
  onJumpTo,
  onToast,
}) => {
  const [query, setQuery] = useState('');
  const [areaFilter, setAreaFilter] = useState<AreaFilter>('all');
  const [showNewForm, setShowNewForm] = useState(false);
  const [newForm, setNewForm] = useState<PatientFormState>(emptyForm);
  const [editForm, setEditForm] = useState<PatientFormState | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [subTab, setSubTab] = useState<PatientSubTab>('ficha');
  const [consultArea, setConsultArea] = useState<ConsultAreaChoice | null>(null);
  const [consultaInput, setConsultaInput] = useState('');
  const [rxDrafts, setRxDrafts] = useState<Record<string, PatientRxDraft>>({});

  useEffect(() => {
    setSubTab('ficha');
    setConsultArea(null);
    setEditForm(null);
    setConfirmDelete(false);
  }, [selectedPatientId]);

  const selectedPatient = useMemo(
    () => patients.find((p) => p.id === selectedPatientId) || null,
    [patients, selectedPatientId],
  );

  useEffect(() => {
    setConsultaInput(selectedPatient?.consulta || '');
  }, [selectedPatient?.id, selectedPatient?.consulta]);

  const areaCounts = useMemo(() => {
    const counts = {all: patients.length, odontologia: 0, fisioterapia: 0, ambas: 0};
    for (const p of patients) {
      if (p.area === 'odontologia' || p.area === 'fisioterapia' || p.area === 'ambas') {
        counts[p.area] += 1;
      }
    }
    return counts;
  }, [patients]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return patients.filter((p) => {
      if (areaFilter !== 'all' && p.area !== areaFilter) return false;
      if (!q) return true;
      const areaLabel = p.area ? getPatientAreaLabel(p.area) : '';
      return `${p.nom} ${p.ci} ${p.tel} ${p.consulta || ''} ${areaLabel}`
        .toLowerCase()
        .includes(q);
    });
  }, [patients, query, areaFilter]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newForm.nom.trim()) {
      onToast('Falta el nombre completo');
      return;
    }
    const created: Patient = {
      id: uid(),
      ...newForm,
      nom: newForm.nom.trim(),
      consulta: '',
      teeth: {},
      hist: [],
      fisioHist: [],
      rxList: [],
    };
    await onSavePatient(created);
    setNewForm(emptyForm());
    setShowNewForm(false);
    onSelectPatient(created.id);
    onToast('Paciente registrado. Elegí el área de consulta.');
  };

  if (!selectedPatient) {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
            Pacientes
          </h2>
          <button
            type="button"
            onClick={() => setShowNewForm((v) => !v)}
            className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 transition-colors cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>{showNewForm ? 'Cerrar formulario' : 'Nuevo paciente'}</span>
          </button>
        </div>

        {showNewForm && (
          <form
            onSubmit={handleCreate}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4"
          >
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Registrar paciente
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Ingresá los datos del paciente. Luego, al abrir su ficha, elegís si consulta por Odontología o Fisioterapia.
              </p>
            </div>
            <PatientFields form={newForm} onChange={setNewForm} />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowNewForm(false)}
                className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="min-h-[42px] px-5 py-2 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 transition-colors cursor-pointer"
              >
                Guardar paciente
              </button>
            </div>
          </form>
        )}

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar por nombre, CI o teléfono…"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 pl-10 pr-4 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl overflow-x-auto">
              {(
                [
                  ['all', 'Todos', areaCounts.all],
                  ['odontologia', 'Odontología', areaCounts.odontologia],
                  ['fisioterapia', 'Fisioterapia', areaCounts.fisioterapia],
                  ['ambas', 'Ambas', areaCounts.ambas],
                ] as const
              ).map(([key, label, count]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setAreaFilter(key)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                    areaFilter === key
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {label} ({count})
                </button>
              ))}
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {patients.length === 0
                  ? 'Todavía no registraste pacientes.'
                  : 'No se encontraron pacientes en esta área o búsqueda.'}
              </p>
              {patients.length === 0 && !showNewForm && (
                <button
                  type="button"
                  onClick={() => setShowNewForm(true)}
                  className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Registrar primer paciente</span>
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((p) => {
                const tone = getAreaTone(p.area);
                const lastDate =
                  p.area === 'fisioterapia'
                    ? p.fisioHist?.[0]?.date
                    : p.hist[0]?.d || p.fisioHist?.[0]?.date;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      onSelectPatient(p.id);
                      setEditForm(null);
                      setConfirmDelete(false);
                    }}
                    className="w-full py-3 px-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/60 flex items-center gap-3 text-left transition-colors min-h-[56px] cursor-pointer"
                  >
                    <div
                      className={`w-10 h-10 rounded-full font-bold text-sm flex items-center justify-center shrink-0 ${tone.avatar}`}
                    >
                      {p.nom.slice(0, 1).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                        <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {p.nom}
                        </span>
                        {p.area && (
                          <span className={`text-xs font-semibold ${tone.label}`}>
                            {getPatientAreaLabel(p.area)}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {p.consulta ? `${p.consulta} · ` : ''}
                        {p.ci || 's/CI'} · {p.tel || 's/tel'}
                        {lastDate ? ` · Último: ${formatDate(lastDate)}` : ''}
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  const p = selectedPatient;
  const pTone = getAreaTone(p.area);
  const ageStr = calcAge(p.nac);
  const currentEdit: PatientFormState = editForm || {
    nom: p.nom,
    ci: p.ci,
    nac: p.nac,
    tel: p.tel,
    dir: p.dir,
    al: p.al,
    nt: p.nt,
  };

  const pendingAppointmentsCount = appointments.filter(
    (a) => a.pid === p.id && !a.done,
  ).length;
  const patientBudget: PatientBudget = budgets[p.id] || {
    pid: p.id,
    items: [],
    pays: [],
  };
  const rxCount = (p.rxList || []).length;
  const usagesCount = usages.filter((u) => u.pid === p.id).length;
  const fisioCount = (p.fisioHist || []).length;
  const dentalCount = (p.hist || []).length;
  const currentRxDraft: PatientRxDraft = rxDrafts[p.id] || {
    dx: '',
    meds: '',
    tr: '',
  };

  const handleSelectConsultArea = async (choice: ConsultAreaChoice) => {
    setConsultArea(choice);
    setSubTab('ficha');

    const hasDentalData =
      p.hist.length > 0 || Object.keys(p.teeth || {}).length > 0;
    const hasFisioData = (p.fisioHist || []).length > 0;

    let nextArea: PatientArea = choice;
    if (p.area === 'ambas') {
      nextArea = 'ambas';
    } else if (choice === 'odontologia' && (p.area === 'fisioterapia' || hasFisioData)) {
      nextArea = 'ambas';
    } else if (choice === 'fisioterapia' && (p.area === 'odontologia' || hasDentalData)) {
      nextArea = 'ambas';
    }

    if (p.area !== nextArea) {
      await onSavePatient({...p, area: nextArea});
    }
  };

  const handleSaveConsulta = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetArea: PatientArea =
      p.area || (consultArea === 'fisioterapia' ? 'fisioterapia' : 'odontologia');
    await onSavePatient({
      ...p,
      area: targetArea,
      consulta: consultaInput.trim(),
    });
    onToast('Motivo de consulta guardado');
  };

  const handleSaveTooth = async (
    toothNum: string,
    state: ToothState,
    obs: string,
    workDone: string,
    date: string,
    surfaces?: Partial<Record<'V' | 'O' | 'L' | 'M' | 'D', ToothState>>,
  ) => {
    const nextHist = [...(p.hist || [])];
    if (workDone) {
      nextHist.unshift({
        id: uid(),
        d: date,
        t: toothNum,
        tr: workDone,
        n: obs,
      });
      nextHist.sort((a, b) => b.d.localeCompare(a.d));
    }
    const nextArea: PatientArea =
      p.area === 'fisioterapia' || p.area === 'ambas' || (p.fisioHist || []).length > 0
        ? 'ambas'
        : 'odontologia';
    const cleanSurfaces =
      surfaces && Object.keys(surfaces).length > 0 ? surfaces : undefined;
    const updated: Patient = {
      ...p,
      area: nextArea,
      teeth: {
        ...(p.teeth || {}),
        [toothNum]: {
          st: state,
          o: obs,
          ...(cleanSurfaces ? {surfaces: cleanSurfaces} : {}),
        },
      },
      hist: nextHist,
    };
    await onSavePatient(updated);
  };

  const handleDeleteHist = async (hid: string) => {
    await onSavePatient({
      ...p,
      hist: p.hist.filter((h) => h.id !== hid),
    });
    onToast('Trabajo quitado del historial');
  };

  const handleUpdateDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentEdit.nom.trim()) {
      onToast('Falta el nombre');
      return;
    }
    await onSavePatient({
      ...p,
      ...currentEdit,
      nom: currentEdit.nom.trim(),
    });
    setEditForm(null);
    onToast('Datos guardados');
  };

  const subTabs: Array<{
    key: PatientSubTab;
    label: string;
    count?: number;
    icon: React.ComponentType<{className?: string}>;
  }> = [
    {key: 'ficha', label: 'Consulta clínica', icon: ClipboardList},
    {
      key: 'ag',
      label: 'Agenda',
      count: pendingAppointmentsCount,
      icon: Calendar,
    },
    {
      key: 'bu',
      label: 'Presupuesto',
      count: patientBudget.items.length,
      icon: Receipt,
    },
    {
      key: 'rx',
      label: 'Receta',
      count: rxCount,
      icon: FileText,
    },
    {
      key: 'us',
      label: 'Salida de insumos',
      count: usagesCount,
      icon: FlaskConical,
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 noprint">
        <button
          type="button"
          onClick={() => onSelectPatient(null)}
          className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-medium text-slate-700 dark:text-slate-200 hover:border-teal-500 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Pacientes</span>
        </button>
      </div>

      <div className="flex flex-wrap items-baseline justify-between gap-2 noprint">
        <div>
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
              {p.nom}
            </h2>
            {p.area && (
              <span className={`text-xs sm:text-sm font-semibold ${pTone.label}`}>
                {getPatientAreaLabel(p.area)}
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            {[
              p.consulta ? `Consulta: ${p.consulta}` : '',
              ageStr ? `${ageStr} años` : '',
              p.ci ? `CI ${p.ci}` : '',
              p.tel || '',
            ]
              .filter(Boolean)
              .join(' · ') || 'Sin datos de contacto'}
          </p>
        </div>
      </div>

      {p.al && (
        <div className="rounded-2xl border border-amber-200 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 flex items-center gap-2.5 text-sm text-amber-900 dark:text-amber-200 noprint">
          <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <span>
            <strong>Alergias / alertas:</strong> {p.al}
          </span>
        </div>
      )}

      {/* Persistent Patient Workspace Navigation (move freely without leaving Pacientes) */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1.5 overflow-x-auto noprint">
        <div className="flex items-center gap-1 min-w-max">
          {subTabs.map(({key, label, count, icon: Icon}) => {
            const active = subTab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setSubTab(key)}
                className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-teal-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{label}</span>
                {typeof count === 'number' && count > 0 && (
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      active ? 'text-teal-100' : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    ({count})
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {subTab === 'ficha' && (
        <>
          {/* Area Selection Gate: chooses which clinical form to load */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-3">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                ¿Para qué está consultando el paciente?
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Seleccioná el área para cargar su formulario clínico correspondiente.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => void handleSelectConsultArea('odontologia')}
                className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
                  consultArea === 'odontologia'
                    ? 'border-teal-600 bg-teal-50/80 dark:bg-teal-950/40 ring-1 ring-teal-600'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60 hover:border-teal-400'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Smile className="w-5 h-5 text-teal-600 dark:text-teal-400 shrink-0" />
                    <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      Odontología
                    </span>
                  </div>
                  {dentalCount > 0 && (
                    <span className="font-mono text-xs text-teal-700 dark:text-teal-300 tabular-nums">
                      {dentalCount} reg.
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Cargar formulario odontológico, odontograma FDI e historial dental
                </p>
              </button>

              <button
                type="button"
                onClick={() => void handleSelectConsultArea('fisioterapia')}
                className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
                  consultArea === 'fisioterapia'
                    ? 'border-indigo-600 bg-indigo-50/80 dark:bg-indigo-950/40 ring-1 ring-indigo-600'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60 hover:border-indigo-400'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Activity className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                    <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      Fisioterapia
                    </span>
                  </div>
                  {fisioCount > 0 && (
                    <span className="font-mono text-xs text-indigo-700 dark:text-indigo-300 tabular-nums">
                      {fisioCount} ses.
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Cargar formulario de fisioterapia, evaluación kinésica y sesiones
                </p>
              </button>
            </div>
          </div>

          {/* Motivo de consulta + Odontologia Form (only loaded when Odontologia is pressed) */}
          {consultArea === 'odontologia' && (
            <>
              <form
                onSubmit={handleSaveConsulta}
                className="rounded-2xl border border-teal-200 dark:border-teal-900/60 bg-white dark:bg-slate-900 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-end gap-3"
              >
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 flex-1">
                  Motivo de consulta odontológica
                  <input
                    type="text"
                    value={consultaInput}
                    onChange={(e) => setConsultaInput(e.target.value)}
                    placeholder="Ej. Dolor en molar, limpieza, caries, ortodoncia…"
                    className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </label>
                <button
                  type="submit"
                  className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 cursor-pointer shrink-0"
                >
                  <Save className="w-4 h-4" />
                  <span>Guardar motivo</span>
                </button>
              </form>

              <Odontogram patient={p} onSaveTooth={handleSaveTooth} onToast={onToast} />

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5">
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-3">
                  Historial de trabajos odontológicos
                </h3>
                {p.hist.length === 0 ? (
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Sin trabajos registrados todavía.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {p.hist.map((h) => (
                      <div key={h.id} className="py-2.5 flex items-center gap-3">
                        <span className="font-mono text-xs font-semibold text-slate-600 dark:text-slate-400 tabular-nums shrink-0">
                          {formatDate(h.d)}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                            {h.tr}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            Diente {h.t}
                            {h.n ? ` · ${h.n}` : ''}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleDeleteHist(h.id)}
                          className="min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                        >
                          Quitar
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {/* Motivo de consulta + Fisioterapia Form (only loaded when Fisioterapia is pressed) */}
          {consultArea === 'fisioterapia' && (
            <>
              <form
                onSubmit={handleSaveConsulta}
                className="rounded-2xl border border-indigo-200 dark:border-indigo-900/60 bg-white dark:bg-slate-900 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-end gap-3"
              >
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 flex-1">
                  Motivo de consulta de fisioterapia
                  <input
                    type="text"
                    value={consultaInput}
                    onChange={(e) => setConsultaInput(e.target.value)}
                    placeholder="Ej. Cervicalgia, lumbalgia, rehabilitación postoperatoria, ATM…"
                    className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </label>
                <button
                  type="submit"
                  className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 cursor-pointer shrink-0"
                >
                  <Save className="w-4 h-4" />
                  <span>Guardar motivo</span>
                </button>
              </form>

              <PatientFisioPanel
                patient={p}
                onSavePatient={onSavePatient}
                onToast={onToast}
              />
            </>
          )}

          <details className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5">
            <summary className="text-sm font-semibold text-slate-900 dark:text-slate-100 cursor-pointer select-none">
              Datos personales del paciente
            </summary>
            <form onSubmit={handleUpdateDetails} className="mt-4 space-y-4">
              <PatientFields
                form={currentEdit}
                onChange={(next) => setEditForm(next)}
              />
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                {confirmDelete ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        void onDeletePatient(p.id);
                        onSelectPatient(null);
                        onToast('Paciente eliminado');
                      }}
                      className="min-h-[40px] px-3.5 py-2 rounded-xl bg-red-600 text-white text-xs font-semibold hover:bg-red-700 cursor-pointer"
                    >
                      Confirmar eliminación
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium cursor-pointer"
                    >
                      Cancelar
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-red-200 dark:border-red-900/60 text-red-600 dark:text-red-400 text-xs font-semibold hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Eliminar paciente</span>
                  </button>
                )}
                <button
                  type="submit"
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 transition-colors cursor-pointer"
                >
                  Guardar datos
                </button>
              </div>
            </form>
          </details>
        </>
      )}

      {subTab === 'ag' && (
        <PatientAgendaPanel
          patient={p}
          appointments={appointments}
          defaultArea={consultArea || undefined}
          onSaveAppointment={onSaveAppointment}
          onDeleteAppointment={onDeleteAppointment}
          onToast={onToast}
        />
      )}

      {subTab === 'bu' && (
        <PatientBudgetEditor
          budget={patientBudget}
          patientArea={p.area}
          defaultArea={consultArea || undefined}
          onSaveBudget={onSaveBudget}
          onToast={onToast}
        />
      )}

      {subTab === 'rx' && (
        <PatientPrescriptionPanel
          patient={p}
          config={clinicConfig}
          defaultArea={consultArea || undefined}
          draft={currentRxDraft}
          onChangeDraft={(next) =>
            setRxDrafts((prev) => ({...prev, [p.id]: next}))
          }
          onSavePatient={onSavePatient}
          onToast={onToast}
        />
      )}

      {subTab === 'us' && (
        <PatientSupplyUsagePanel
          patient={p}
          supplies={supplies}
          usages={usages}
          onSaveSupply={onSaveSupply}
          onSaveUsage={onSaveUsage}
          onDeleteUsage={onDeleteUsage}
          onOpenSuppliesCatalog={() => onJumpTo('sup')}
          onToast={onToast}
        />
      )}
    </div>
  );
};

const PatientFields: React.FC<{
  form: PatientFormState;
  onChange: (next: PatientFormState) => void;
}> = ({form, onChange}) => {
  const inputCls =
    'mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500';
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
        Nombre completo
        <input
          type="text"
          value={form.nom}
          onChange={(e) => onChange({...form, nom: e.target.value})}
          required
          className={inputCls}
        />
      </label>
      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
        CI
        <input
          type="text"
          value={form.ci}
          onChange={(e) => onChange({...form, ci: e.target.value})}
          className={inputCls}
        />
      </label>
      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
        Fecha de nacimiento
        <input
          type="date"
          value={form.nac}
          onChange={(e) => onChange({...form, nac: e.target.value})}
          className={inputCls}
        />
      </label>
      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
        Teléfono
        <input
          type="tel"
          value={form.tel}
          onChange={(e) => onChange({...form, tel: e.target.value})}
          className={inputCls}
        />
      </label>
      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
        Dirección
        <input
          type="text"
          value={form.dir}
          onChange={(e) => onChange({...form, dir: e.target.value})}
          className={inputCls}
        />
      </label>
      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
        Alergias / enfermedades
        <input
          type="text"
          value={form.al}
          onChange={(e) => onChange({...form, al: e.target.value})}
          className={inputCls}
        />
      </label>
      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 sm:col-span-2 lg:col-span-3">
        Notas
        <input
          type="text"
          value={form.nt}
          onChange={(e) => onChange({...form, nt: e.target.value})}
          className={inputCls}
        />
      </label>
    </div>
  );
};
