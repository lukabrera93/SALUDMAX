import type {
  BudgetPayment,
  ClinicalArea,
  ClinicData,
  PatientArea,
  PaymentMethod,
  ToothState,
} from '../types/dental';

export const PAYMENT_METHODS: PaymentMethod[] = [
  'Efectivo',
  'Transferencia',
  'Cheque',
  'QR',
];

export const LOCAL_STORAGE_KEY = 'dental_v1';

export const UPPER_TEETH = [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28];
export const LOWER_TEETH = [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38];

export const TOOTH_STATES: Record<
  ToothState,
  {label: string; color: string; bgClass: string; borderClass: string}
> = {
  sano: {
    label: 'Sano',
    color: '#cbd5e1',
    bgClass: 'bg-white dark:bg-slate-800',
    borderClass: 'border-slate-300 dark:border-slate-600',
  },
  caries: {
    label: 'Caries',
    color: '#e5484d',
    bgClass: 'bg-red-500',
    borderClass: 'border-red-600',
  },
  obt: {
    label: 'Obturación',
    color: '#3b82f6',
    bgClass: 'bg-blue-500',
    borderClass: 'border-blue-600',
  },
  endo: {
    label: 'Endodoncia',
    color: '#8b5cf6',
    bgClass: 'bg-violet-500',
    borderClass: 'border-violet-600',
  },
  corona: {
    label: 'Corona',
    color: '#e8a317',
    bgClass: 'bg-amber-500',
    borderClass: 'border-amber-600',
  },
  ext: {
    label: 'Extracción indicada',
    color: '#f97316',
    bgClass: 'bg-orange-500',
    borderClass: 'border-orange-600',
  },
  aus: {
    label: 'Ausente',
    color: '#9aa5b1',
    bgClass: 'bg-slate-400 dark:bg-slate-600',
    borderClass: 'border-slate-500',
  },
  impl: {
    label: 'Implante',
    color: '#2a9d68',
    bgClass: 'bg-emerald-600',
    borderClass: 'border-emerald-700',
  },
};

export function createEmptyClinicData(): ClinicData {
  return {
    pts: [],
    ap: [],
    bu: {},
    sup: [],
    us: [],
    ex: [],
    cfg: {
      name: 'SaludMax',
      doc: '',
      rx: '',
      top: 28,
      autoBackupHours: 12,
    },
  };
}

export function normalizeClinicData(raw: Partial<ClinicData> | null | undefined): ClinicData {
  const base = createEmptyClinicData();
  if (!raw || typeof raw !== 'object') return base;
  return {
    pts: Array.isArray(raw.pts)
      ? raw.pts.map((p) => {
          const hasLegacyDental =
            (p.teeth && Object.keys(p.teeth).length > 0) ||
            (Array.isArray(p.hist) && p.hist.length > 0);
          const hasFisio = Array.isArray(p.fisioHist) && p.fisioHist.length > 0;
          const area =
            p.area === 'odontologia' || p.area === 'fisioterapia' || p.area === 'ambas'
              ? p.area
              : hasLegacyDental && hasFisio
                ? 'ambas'
                : hasLegacyDental
                  ? 'odontologia'
                  : hasFisio
                    ? 'fisioterapia'
                    : undefined;
          return {
            ...p,
            area,
            consulta: typeof p.consulta === 'string' ? p.consulta : '',
            teeth: p.teeth || {},
            hist: Array.isArray(p.hist) ? p.hist : [],
            fisioHist: Array.isArray(p.fisioHist) ? p.fisioHist : [],
            rxList: Array.isArray(p.rxList) ? p.rxList : [],
          };
        })
      : [],
    ap: Array.isArray(raw.ap) ? raw.ap : [],
    bu: raw.bu && typeof raw.bu === 'object' ? raw.bu : {},
    sup: Array.isArray(raw.sup) ? raw.sup : [],
    us: Array.isArray(raw.us) ? raw.us : [],
    ex: Array.isArray(raw.ex) ? raw.ex : [],
    cfg: {
      ...base.cfg,
      ...(raw.cfg || {}),
      name: raw.cfg?.name?.trim() ? raw.cfg.name : 'SaludMax',
      top: Number(raw.cfg?.top) || 28,
      autoBackupHours: Number(raw.cfg?.autoBackupHours) || 12,
    },
  };
}

export function getPatientAreaLabel(area?: PatientArea): string {
  if (area === 'odontologia') return 'Odontología';
  if (area === 'fisioterapia') return 'Fisioterapia';
  if (area === 'ambas') return 'Odontología + Fisioterapia';
  return 'Sin consulta asignada';
}

export function getClinicalAreaLabel(area: ClinicalArea): string {
  return area === 'fisioterapia' ? 'Fisioterapia' : 'Odontología';
}

export function resolveRecordArea(
  recordArea?: ClinicalArea,
  patientArea?: PatientArea,
): ClinicalArea {
  if (recordArea === 'odontologia' || recordArea === 'fisioterapia') {
    return recordArea;
  }
  return patientArea === 'fisioterapia' ? 'fisioterapia' : 'odontologia';
}

export function getPaymentMethodLabel(pay: Pick<BudgetPayment, 'method' | 'note'>): string {
  return pay.method || pay.note || 'Efectivo';
}

export function uid(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID().replace(/-/g, '').slice(0, 14);
  }
  return Math.random().toString(36).slice(2, 12);
}

export function isoDate(d: Date): string {
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

export function today(): string {
  return isoDate(new Date());
}

export function formatDate(s?: string): string {
  if (!s) return '';
  return s.split('-').reverse().join('/');
}

export function formatGs(n?: number): string {
  return 'Gs. ' + Math.round(n || 0).toLocaleString('es-PY');
}

export function calcAge(birthDate?: string): string {
  if (!birthDate) return '';
  const ts = new Date(birthDate).getTime();
  if (Number.isNaN(ts)) return '';
  const years = Math.floor((Date.now() - ts) / 31557600000);
  return years >= 0 ? String(years) : '';
}

export function currentWeekRange(): [string, string] {
  const d = new Date();
  const s = new Date(d);
  s.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  const e = new Date(s);
  e.setDate(s.getDate() + 6);
  return [isoDate(s), isoDate(e)];
}

export function detectDevicePlatform(): 'desktop' | 'ios' | 'android' | 'web' {
  if (typeof navigator === 'undefined') return 'web';
  const ua = navigator.userAgent.toLowerCase();
  if (/iphone|ipad|ipod/.test(ua)) return 'ios';
  if (/android/.test(ua)) return 'android';
  if (/windows|macintosh|linux/.test(ua)) return 'desktop';
  return 'web';
}

export function detectDeviceLabel(): string {
  const plat = detectDevicePlatform();
  if (plat === 'ios') return 'iPhone / iPad';
  if (plat === 'android') return 'Dispositivo Android';
  if (plat === 'desktop') {
    const ua = navigator.userAgent.toLowerCase();
    if (ua.includes('mac')) return 'Mac Escritorio';
    if (ua.includes('win')) return 'PC Windows';
    return 'PC Escritorio';
  }
  return 'Navegador Web';
}

export function getOrCreateDeviceId(): string {
  const key = 'dental_device_id';
  try {
    let id = localStorage.getItem(key);
    if (!id || !/^[a-zA-Z0-9_-]{6,64}$/.test(id)) {
      id = `dev_${uid()}`;
      localStorage.setItem(key, id);
    }
    return id;
  } catch {
    return `dev_${uid()}`;
  }
}

export function sanitizeWhatsappUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
