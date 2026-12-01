export type ToothState =
  | 'sano'
  | 'caries'
  | 'obt'
  | 'endo'
  | 'corona'
  | 'ext'
  | 'aus'
  | 'impl';

export type ToothSurface = 'V' | 'O' | 'L' | 'M' | 'D';

export interface ToothRecord {
  st: ToothState;
  o?: string;
  surfaces?: Partial<Record<ToothSurface, ToothState>>;
}

export interface HistoryEntry {
  id: string;
  d: string;
  t: string;
  tr: string;
  n?: string;
}

export type ClinicalArea = 'odontologia' | 'fisioterapia';

export type PaymentMethod = 'Efectivo' | 'Transferencia' | 'Cheque' | 'QR';

export interface PatientPrescription {
  id: string;
  date: string;
  area?: ClinicalArea;
  dx: string;
  meds: string;
  tr: string;
}

export type PatientArea = 'odontologia' | 'fisioterapia' | 'ambas';

export interface FisioSession {
  id: string;
  date: string;
  zona: string;
  dolor: string;
  tratamiento: string;
  evolucion?: string;
}

export interface Patient {
  id: string;
  nom: string;
  area?: PatientArea;
  consulta?: string;
  ci: string;
  nac: string;
  tel: string;
  dir: string;
  al: string;
  nt: string;
  teeth: Record<string, ToothRecord>;
  hist: HistoryEntry[];
  fisioHist?: FisioSession[];
  rxList?: PatientPrescription[];
}

export interface Appointment {
  id: string;
  pid: string;
  area?: ClinicalArea;
  date: string;
  time: string;
  mot: string;
  done: boolean;
}

export interface BudgetItem {
  id: string;
  area?: ClinicalArea;
  d: string;
  t: string;
  pr: number;
  done: boolean;
}

export interface BudgetPayment {
  id: string;
  area?: ClinicalArea;
  itemId?: string;
  itemLabel?: string;
  amt: number;
  date: string;
  method?: PaymentMethod;
  note: string;
}

export interface PatientBudget {
  pid: string;
  items: BudgetItem[];
  pays: BudgetPayment[];
}

export interface Supply {
  id: string;
  n: string;
  q: number;
  min: number;
  c: number;
}

export interface SupplyUsage {
  id: string;
  d: string;
  pid: string;
  sid: string;
  n: string;
  q: number;
  c: number;
}

export interface Expense {
  id: string;
  d: string;
  c: string;
  n: string;
  m: number;
}

export interface ClinicConfig {
  name: string;
  doc: string;
  rx: string;
  top: number;
  autoBackupHours?: number;
}

export interface ClinicData {
  pts: Patient[];
  ap: Appointment[];
  bu: Record<string, PatientBudget>;
  sup: Supply[];
  us: SupplyUsage[];
  ex: Expense[];
  cfg: ClinicConfig;
}

export type RecordKind =
  | 'patient'
  | 'appointment'
  | 'budget'
  | 'supply'
  | 'usage'
  | 'expense'
  | 'settings';

export type TabKey =
  | 'home'
  | 'pts'
  | 'ag'
  | 'bu'
  | 'rx'
  | 'sup'
  | 'us'
  | 'bal'
  | 'cfg';

export type ThemeMode = 'light' | 'dark' | 'system';

export interface NotificationPrefs {
  notificationsEnabled: boolean;
  reminderMinutes: number;
  lowStockAlerts: boolean;
  backupAlerts: boolean;
  quietHoursStart: string;
  quietHoursEnd: string;
}

export interface LinkedDeviceInfo extends NotificationPrefs {
  id: string;
  deviceName: string;
  platform: 'desktop' | 'ios' | 'android' | 'web';
  lastSeenAt: string;
}

export interface CloudBackupMeta {
  id: string;
  label: string;
  trigger: 'auto' | 'manual';
  recordCount: number;
  compression: 'gzip' | 'none';
  iv: string;
  ciphertext: string;
  checksum: string;
  createdAt: string;
}

export interface InAppAlert {
  id: string;
  title: string;
  body: string;
  kind: 'appointment' | 'stock' | 'backup' | 'system';
  createdAt: string;
  read: boolean;
}

export interface PrescriptionDraft {
  pid: string;
  area?: ClinicalArea;
  dx: string;
  meds: string;
  tr: string;
}
