import {useCallback, useEffect, useRef, useState} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromCache,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import {
  clearCachedDeviceKey,
  createEncryptedBackupPayload,
  createVaultSetup,
  decryptBytes,
  decryptJSON,
  encryptJSON,
  loadCachedDeviceKey,
  restoreEncryptedBackupPayload,
  saveCachedDeviceKey,
  unlockVaultWithPassphrase,
  type VaultMetadataPayload,
} from '../lib/crypto';
import {
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
} from '../lib/firebase';
import {
  LOCAL_STORAGE_KEY,
  createEmptyClinicData,
  detectDeviceLabel,
  detectDevicePlatform,
  getOrCreateDeviceId,
  normalizeClinicData,
  uid as genId,
} from '../lib/utils';
import type {
  Appointment,
  ClinicConfig,
  ClinicData,
  CloudBackupMeta,
  Expense,
  LinkedDeviceInfo,
  NotificationPrefs,
  Patient,
  PatientBudget,
  RecordKind,
  Supply,
  SupplyUsage,
} from '../types/dental';

export type VaultStatus = 'guest' | 'checking' | 'needs_setup' | 'locked' | 'unlocked';

function tsToIso(val: unknown): string {
  if (!val) return new Date().toISOString();
  if (typeof (val as Timestamp).toDate === 'function') {
    return (val as Timestamp).toDate().toISOString();
  }
  return new Date().toISOString();
}

function loadLocalClinicData(): ClinicData {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return createEmptyClinicData();
    return normalizeClinicData(JSON.parse(raw));
  } catch {
    return createEmptyClinicData();
  }
}

function cacheVaultMeta(uid: string, meta: VaultMetadataPayload): void {
  try {
    localStorage.setItem(`dental_vault_meta_${uid}`, JSON.stringify(meta));
  } catch {
    // Ignore storage errors
  }
}

function loadCachedVaultMeta(uid: string): VaultMetadataPayload | null {
  try {
    const raw = localStorage.getItem(`dental_vault_meta_${uid}`);
    return raw ? (JSON.parse(raw) as VaultMetadataPayload) : null;
  } catch {
    return null;
  }
}

function isOfflineOrUnavailableError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  return (
    msg.includes('offline') ||
    msg.includes('unavailable') ||
    msg.includes('failed to get document from cache')
  );
}

export function useClinicSync(
  notificationPrefs: NotificationPrefs,
  onBackupNotify?: (title: string, body: string) => void,
) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [vaultStatus, setVaultStatus] = useState<VaultStatus>('guest');
  const [vaultMeta, setVaultMeta] = useState<VaultMetadataPayload | null>(null);
  const [cryptoKey, setCryptoKey] = useState<CryptoKey | null>(null);
  const [data, setData] = useState<ClinicData>(() => createEmptyClinicData());
  const [backups, setBackups] = useState<CloudBackupMeta[]>([]);
  const [devices, setDevices] = useState<LinkedDeviceInfo[]>([]);
  const [syncMeta, setSyncMeta] = useState<{fromCache: boolean; hasPendingWrites: boolean}>({
    fromCache: false,
    hasPendingWrites: false,
  });
  const [authError, setAuthError] = useState<string>('');
  const [isBusy, setIsBusy] = useState(false);

  const existingRecordIdsRef = useRef<Set<string>>(new Set());
  const knownDeviceIdsRef = useRef<Set<string>>(new Set());
  const autoBackupCheckedRef = useRef(false);
  const deviceIdRef = useRef<string>(getOrCreateDeviceId());

  // Listen to Firebase Auth state (persisted in IndexedDB across offline reloads)
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      setAuthError('');
      autoBackupCheckedRef.current = false;

      if (!nextUser) {
        setCryptoKey(null);
        setVaultMeta(null);
        setVaultStatus('guest');
        setBackups([]);
        setDevices([]);
        existingRecordIdsRef.current = new Set();
        knownDeviceIdsRef.current = new Set();
        setData(createEmptyClinicData());
        return;
      }

      setVaultStatus('checking');
      try {
        const userRef = doc(db, 'users', nextUser.uid);
        let userExists = false;
        let serverUserChecked = false;

        try {
          const cachedUser = await getDocFromCache(userRef).catch(() => null);
          if (cachedUser?.exists()) {
            userExists = true;
          }
          if (navigator.onLine) {
            const serverUser = await getDoc(userRef);
            userExists = serverUser.exists();
            serverUserChecked = true;
          }
        } catch (err) {
          if (!isOfflineOrUnavailableError(err)) {
            handleFirestoreError(err, OperationType.GET, `users/${nextUser.uid}`);
          }
        }

        if (navigator.onLine && serverUserChecked) {
          const safeEmail = (nextUser.email || 'sin-correo@saludmax.local').slice(0, 254);
          const safeDisplayName = (nextUser.displayName || 'Profesional').slice(0, 120);
          if (!userExists) {
            try {
              await setDoc(userRef, {
                uid: nextUser.uid,
                email: safeEmail.length >= 3 ? safeEmail : 'sin-correo@saludmax.local',
                displayName: safeDisplayName,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            } catch (err) {
              handleFirestoreError(err, OperationType.CREATE, `users/${nextUser.uid}`);
            }
          } else {
            void updateDoc(userRef, {
              email: safeEmail.length >= 3 ? safeEmail : 'sin-correo@saludmax.local',
              displayName: safeDisplayName,
              updatedAt: serverTimestamp(),
            }).catch(() => {});
          }
        }

        // Load E2EE vault configuration (prefer cache when offline)
        const vaultRef = doc(db, 'users', nextUser.uid, 'vault', 'config');
        let meta: VaultMetadataPayload | null = null;
        let vaultFoundInFirestore = false;

        try {
          const cachedVault = await getDocFromCache(vaultRef).catch(() => null);
          if (cachedVault?.exists()) {
            meta = cachedVault.data() as VaultMetadataPayload;
            vaultFoundInFirestore = true;
          }
          if (navigator.onLine) {
            const serverVault = await getDoc(vaultRef);
            if (serverVault.exists()) {
              meta = serverVault.data() as VaultMetadataPayload;
              vaultFoundInFirestore = true;
            } else {
              vaultFoundInFirestore = false;
              meta = null;
            }
          }
        } catch (err) {
          if (!isOfflineOrUnavailableError(err)) {
            handleFirestoreError(err, OperationType.GET, `users/${nextUser.uid}/vault/config`);
          }
        }

        if (!meta && !navigator.onLine) {
          meta = loadCachedVaultMeta(nextUser.uid);
          if (meta) vaultFoundInFirestore = true;
        }

        if (!vaultFoundInFirestore || !meta) {
          setVaultMeta(null);
          setCryptoKey(null);
          setVaultStatus('needs_setup');
          return;
        }

        cacheVaultMeta(nextUser.uid, meta);
        setVaultMeta(meta);

        // Try unlocking automatically with cached non-extractable device key in IndexedDB
        const cachedKey = await loadCachedDeviceKey(nextUser.uid);
        if (cachedKey) {
          try {
            const bytes = await decryptBytes(
              cachedKey,
              meta.verifierIv,
              meta.verifierCiphertext,
            );
            const marker = new TextDecoder().decode(bytes);
            if (marker === 'DENTAL_E2EE_VERIFIED_V1') {
              setCryptoKey(cachedKey);
              setVaultStatus('unlocked');
              return;
            }
          } catch {
            await clearCachedDeviceKey(nextUser.uid);
          }
        }

        setCryptoKey(null);
        setVaultStatus('locked');
      } catch (err) {
        setAuthError(err instanceof Error ? err.message : 'Error al inicializar cuenta');
        setVaultStatus('locked');
      }
    });

    return () => unsub();
  }, []);

  // Register/update current device preferences when unlocked (runs non-blocking offline)
  useEffect(() => {
    if (!user || vaultStatus !== 'unlocked') return;
    const devId = deviceIdRef.current;
    const devRef = doc(db, 'users', user.uid, 'devices', devId);
    const safeTime = (v: string, fallback: string) =>
      /^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(v) ? v : fallback;
    const payload = {
      ownerId: user.uid,
      deviceName: detectDeviceLabel().slice(0, 100) || 'Dispositivo',
      platform: detectDevicePlatform(),
      notificationsEnabled: Boolean(notificationPrefs.notificationsEnabled),
      reminderMinutes: Math.max(
        0,
        Math.min(1440, Math.round(Number(notificationPrefs.reminderMinutes) || 0)),
      ),
      lowStockAlerts: Boolean(notificationPrefs.lowStockAlerts),
      backupAlerts: Boolean(notificationPrefs.backupAlerts),
      quietHoursStart: safeTime(notificationPrefs.quietHoursStart, '21:00'),
      quietHoursEnd: safeTime(notificationPrefs.quietHoursEnd, '07:00'),
      lastSeenAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const syncDevice = async () => {
      try {
        if (knownDeviceIdsRef.current.has(devId)) {
          void updateDoc(devRef, {
            deviceName: payload.deviceName,
            platform: payload.platform,
            notificationsEnabled: payload.notificationsEnabled,
            reminderMinutes: payload.reminderMinutes,
            lowStockAlerts: payload.lowStockAlerts,
            backupAlerts: payload.backupAlerts,
            quietHoursStart: payload.quietHoursStart,
            quietHoursEnd: payload.quietHoursEnd,
            lastSeenAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          }).catch(() => {});
        } else {
          const cachedSnap = await getDocFromCache(devRef).catch(() => null);
          if (cachedSnap?.exists()) {
            knownDeviceIdsRef.current.add(devId);
            void updateDoc(devRef, {
              deviceName: payload.deviceName,
              platform: payload.platform,
              notificationsEnabled: payload.notificationsEnabled,
              reminderMinutes: payload.reminderMinutes,
              lowStockAlerts: payload.lowStockAlerts,
              backupAlerts: payload.backupAlerts,
              quietHoursStart: payload.quietHoursStart,
              quietHoursEnd: payload.quietHoursEnd,
              lastSeenAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            }).catch(() => {});
          } else if (navigator.onLine) {
            const serverSnap = await getDoc(devRef).catch(() => null);
            if (serverSnap) {
              knownDeviceIdsRef.current.add(devId);
              if (serverSnap.exists()) {
                void updateDoc(devRef, {
                  deviceName: payload.deviceName,
                  platform: payload.platform,
                  notificationsEnabled: payload.notificationsEnabled,
                  reminderMinutes: payload.reminderMinutes,
                  lowStockAlerts: payload.lowStockAlerts,
                  backupAlerts: payload.backupAlerts,
                  quietHoursStart: payload.quietHoursStart,
                  quietHoursEnd: payload.quietHoursEnd,
                  lastSeenAt: serverTimestamp(),
                  updatedAt: serverTimestamp(),
                }).catch(() => {});
              } else {
                void setDoc(devRef, {
                  ...payload,
                  createdAt: serverTimestamp(),
                }).catch(() => {});
              }
            }
          }
        }
      } catch {
        // Offline-safe
      }
    };

    void syncDevice();
  }, [user, vaultStatus, notificationPrefs]);

  // Real-time Firestore subscriptions when unlocked (serves from IndexedDB cache when offline)
  useEffect(() => {
    if (!user || !cryptoKey || vaultStatus !== 'unlocked') return;

    const recordsPath = `users/${user.uid}/records`;
    const recordsQuery = query(
      collection(db, 'users', user.uid, 'records'),
      where('ownerId', '==', user.uid),
    );

    const unsubRecords = onSnapshot(
      recordsQuery,
      {includeMetadataChanges: true},
      async (snapshot) => {
        setSyncMeta({
          fromCache: snapshot.metadata.fromCache,
          hasPendingWrites: snapshot.metadata.hasPendingWrites,
        });

        const nextIds = new Set<string>();
        const nextClinic = createEmptyClinicData();

        await Promise.all(
          snapshot.docs.map(async (d) => {
            nextIds.add(d.id);
            const raw = d.data() as {
              kind: RecordKind;
              iv: string;
              ciphertext: string;
              deleted: boolean;
            };
            if (raw.deleted) return;
            try {
              const payload = await decryptJSON<unknown>(cryptoKey, raw.iv, raw.ciphertext);
              switch (raw.kind) {
                case 'patient':
                  nextClinic.pts.push(payload as Patient);
                  break;
                case 'appointment':
                  nextClinic.ap.push(payload as Appointment);
                  break;
                case 'budget': {
                  const b = payload as PatientBudget;
                  nextClinic.bu[b.pid] = b;
                  break;
                }
                case 'supply':
                  nextClinic.sup.push(payload as Supply);
                  break;
                case 'usage':
                  nextClinic.us.push(payload as SupplyUsage);
                  break;
                case 'expense':
                  nextClinic.ex.push(payload as Expense);
                  break;
                case 'settings':
                  nextClinic.cfg = {
                    ...nextClinic.cfg,
                    ...(payload as ClinicConfig),
                  };
                  break;
              }
            } catch {
              // Skip unreadable/corrupt record safely
            }
          }),
        );

        nextClinic.pts.sort((a, b) => a.nom.localeCompare(b.nom));
        existingRecordIdsRef.current = nextIds;
        setData(normalizeClinicData(nextClinic));
      },
      (err) => {
        if (!isOfflineOrUnavailableError(err)) {
          handleFirestoreError(err, OperationType.LIST, recordsPath);
        }
      },
    );

    const backupsPath = `users/${user.uid}/backups`;
    const backupsQuery = query(
      collection(db, 'users', user.uid, 'backups'),
      where('ownerId', '==', user.uid),
    );
    const unsubBackups = onSnapshot(
      backupsQuery,
      (snapshot) => {
        const list: CloudBackupMeta[] = snapshot.docs.map((d) => {
          const b = d.data() as Record<string, unknown>;
          return {
            id: d.id,
            label: String(b.label || 'Respaldo'),
            trigger: b.trigger === 'manual' ? 'manual' : 'auto',
            recordCount: Number(b.recordCount || 0),
            compression: b.compression === 'gzip' ? 'gzip' : 'none',
            iv: String(b.iv || ''),
            ciphertext: String(b.ciphertext || ''),
            checksum: String(b.checksum || ''),
            createdAt: tsToIso(b.createdAt),
          };
        });
        list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        setBackups(list);
      },
      (err) => {
        if (!isOfflineOrUnavailableError(err)) {
          handleFirestoreError(err, OperationType.LIST, backupsPath);
        }
      },
    );

    const devicesPath = `users/${user.uid}/devices`;
    const devicesQuery = query(
      collection(db, 'users', user.uid, 'devices'),
      where('ownerId', '==', user.uid),
    );
    const unsubDevices = onSnapshot(
      devicesQuery,
      (snapshot) => {
        const list: LinkedDeviceInfo[] = snapshot.docs.map((d) => {
          knownDeviceIdsRef.current.add(d.id);
          const dv = d.data() as Record<string, unknown>;
          return {
            id: d.id,
            deviceName: String(dv.deviceName || 'Dispositivo'),
            platform: (dv.platform as LinkedDeviceInfo['platform']) || 'web',
            notificationsEnabled: Boolean(dv.notificationsEnabled),
            reminderMinutes: Number(dv.reminderMinutes ?? 30),
            lowStockAlerts: Boolean(dv.lowStockAlerts),
            backupAlerts: Boolean(dv.backupAlerts),
            quietHoursStart: String(dv.quietHoursStart || '21:00'),
            quietHoursEnd: String(dv.quietHoursEnd || '07:00'),
            lastSeenAt: tsToIso(dv.lastSeenAt),
          };
        });
        list.sort((a, b) => b.lastSeenAt.localeCompare(a.lastSeenAt));
        setDevices(list);
      },
      (err) => {
        if (!isOfflineOrUnavailableError(err)) {
          handleFirestoreError(err, OperationType.LIST, devicesPath);
        }
      },
    );

    return () => {
      unsubRecords();
      unsubBackups();
      unsubDevices();
    };
  }, [user, cryptoKey, vaultStatus]);

  const signInGoogle = useCallback(async () => {
    setAuthError('');
    setIsBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as {code?: unknown}).code)
          : '';
      const rawMsg = err instanceof Error ? err.message : String(err);
      if (code === 'auth/unauthorized-domain' || rawMsg.includes('unauthorized-domain')) {
        const host = typeof window !== 'undefined' ? window.location.hostname : 'tu-dominio';
        setAuthError(
          `Este dominio (${host}) aún no está autorizado en Firebase Authentication. Agregalo en Firebase Console → Authentication → Settings → Authorized domains para iniciar sesión desde GitHub Pages.`,
        );
      } else if (code === 'auth/popup-blocked' || rawMsg.includes('popup-blocked')) {
        setAuthError(
          'El navegador bloqueó la ventana emergente de Google. Permití las ventanas emergentes para este sitio e intentá nuevamente.',
        );
      } else if (code === 'auth/popup-closed-by-user') {
        setAuthError('Se cerró la ventana de inicio de sesión antes de completar el acceso.');
      } else {
        setAuthError(rawMsg || 'No se pudo iniciar sesión con Google.');
      }
    } finally {
      setIsBusy(false);
    }
  }, []);

  const signOutGoogle = useCallback(async () => {
    await signOut(auth);
  }, []);

  // Offline-first Firestore write: updates IndexedDB offline cache immediately & syncs automatically on reconnect
  const writeEncryptedRecord = useCallback(
    async (
      targetUser: User,
      key: CryptoKey,
      kind: RecordKind,
      docId: string,
      payload: unknown,
    ) => {
      const {iv, ciphertext} = await encryptJSON(key, payload);
      if (ciphertext.length > 750000) {
        throw new Error('El registro supera el tamaño máximo permitido (750 KB).');
      }
      const ref = doc(db, 'users', targetUser.uid, 'records', docId);
      const path = `users/${targetUser.uid}/records/${docId}`;
      let isExisting = existingRecordIdsRef.current.has(docId);

      if (!isExisting) {
        const cached = await getDocFromCache(ref).catch(() => null);
        if (cached?.exists()) {
          isExisting = true;
        }
        existingRecordIdsRef.current.add(docId);
      }

      const op = isExisting
        ? updateDoc(ref, {
            iv,
            ciphertext,
            deleted: false,
            clientUpdatedAt: Date.now(),
            updatedAt: serverTimestamp(),
          })
        : setDoc(ref, {
            ownerId: targetUser.uid,
            kind,
            iv,
            ciphertext,
            deleted: false,
            clientUpdatedAt: Date.now(),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

      if (!navigator.onLine) {
        setSyncMeta((prev) => ({...prev, hasPendingWrites: true}));
        void op.catch((err) => {
          if (!isOfflineOrUnavailableError(err)) {
            handleFirestoreError(err, OperationType.WRITE, path);
          }
        });
        return;
      }

      try {
        await op;
      } catch (err) {
        if (!isOfflineOrUnavailableError(err)) {
          handleFirestoreError(err, OperationType.WRITE, path);
        }
      }
    },
    [],
  );

  const deleteEncryptedRecord = useCallback(async (targetUser: User, docId: string) => {
    const ref = doc(db, 'users', targetUser.uid, 'records', docId);
    const path = `users/${targetUser.uid}/records/${docId}`;
    existingRecordIdsRef.current.delete(docId);
    const op = deleteDoc(ref);

    if (!navigator.onLine) {
      setSyncMeta((prev) => ({...prev, hasPendingWrites: true}));
      void op.catch((err) => {
        if (!isOfflineOrUnavailableError(err)) {
          handleFirestoreError(err, OperationType.DELETE, path);
        }
      });
      return;
    }

    try {
      await op;
    } catch (err) {
      if (!isOfflineOrUnavailableError(err)) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    }
  }, []);

  const setupVault = useCallback(
    async (passphrase: string, rememberOnDevice: boolean, importLocalData: boolean) => {
      if (!user) return;
      if (passphrase.trim().length < 6) {
        throw new Error('La clave maestra debe tener al menos 6 caracteres.');
      }
      setIsBusy(true);
      try {
        const {meta, key} = await createVaultSetup(passphrase);
        cacheVaultMeta(user.uid, meta);
        const userRef = doc(db, 'users', user.uid);
        const userSnap = await getDoc(userRef).catch(() => null);
        if (userSnap && !userSnap.exists()) {
          const safeEmail = (user.email || 'sin-correo@saludmax.local').slice(0, 254);
          await setDoc(userRef, {
            uid: user.uid,
            email: safeEmail.length >= 3 ? safeEmail : 'sin-correo@saludmax.local',
            displayName: (user.displayName || 'Profesional').slice(0, 120),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        const vaultRef = doc(db, 'users', user.uid, 'vault', 'config');
        await setDoc(vaultRef, {
          ownerId: user.uid,
          ...meta,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        if (rememberOnDevice) {
          await saveCachedDeviceKey(user.uid, key);
        }

        const local = loadLocalClinicData();
        const hasLocal =
          local.pts.length > 0 ||
          local.ap.length > 0 ||
          local.sup.length > 0 ||
          local.ex.length > 0 ||
          Object.keys(local.bu).length > 0 ||
          Boolean(local.cfg.doc || local.cfg.rx);

        if (importLocalData && hasLocal) {
          const batch = writeBatch(db);
          const queueRecord = async (kind: RecordKind, docId: string, payload: unknown) => {
            const {iv, ciphertext} = await encryptJSON(key, payload);
            const ref = doc(db, 'users', user.uid, 'records', docId);
            batch.set(ref, {
              ownerId: user.uid,
              kind,
              iv,
              ciphertext,
              deleted: false,
              clientUpdatedAt: Date.now(),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            existingRecordIdsRef.current.add(docId);
          };

          for (const p of local.pts) await queueRecord('patient', `pat_${p.id}`, p);
          for (const a of local.ap) await queueRecord('appointment', `app_${a.id}`, a);
          for (const [pid, b] of Object.entries(local.bu)) {
            await queueRecord('budget', `bud_${pid}`, {...b, pid});
          }
          for (const s of local.sup) await queueRecord('supply', `sup_${s.id}`, s);
          for (const u of local.us) await queueRecord('usage', `usa_${u.id}`, u);
          for (const e of local.ex) await queueRecord('expense', `exp_${e.id}`, e);
          await queueRecord('settings', 'cfg_main', local.cfg);
          await batch.commit();
        } else {
          await writeEncryptedRecord(user, key, 'settings', 'cfg_main', createEmptyClinicData().cfg);
        }

        setVaultMeta(meta);
        setCryptoKey(key);
        setVaultStatus('unlocked');
      } finally {
        setIsBusy(false);
      }
    },
    [user, writeEncryptedRecord],
  );

  const unlockVault = useCallback(
    async (passphrase: string, rememberOnDevice: boolean) => {
      if (!user || !vaultMeta) return;
      setIsBusy(true);
      try {
        const key = await unlockVaultWithPassphrase(passphrase, vaultMeta);
        if (rememberOnDevice) {
          await saveCachedDeviceKey(user.uid, key);
        }
        setCryptoKey(key);
        setVaultStatus('unlocked');
      } finally {
        setIsBusy(false);
      }
    },
    [user, vaultMeta],
  );

  const lockVault = useCallback(async () => {
    if (user) {
      await clearCachedDeviceKey(user.uid);
    }
    setCryptoKey(null);
    setVaultStatus('locked');
  }, [user]);

  const createCloudBackup = useCallback(
    async (trigger: 'auto' | 'manual', label?: string) => {
      if (!user || !cryptoKey || vaultStatus !== 'unlocked') return null;
      const totalRecords =
        data.pts.length +
        data.ap.length +
        Object.keys(data.bu).length +
        data.sup.length +
        data.us.length +
        data.ex.length;
      const backupPayload = await createEncryptedBackupPayload(cryptoKey, data);
      if (backupPayload.ciphertext.length > 840000) {
        throw new Error('El respaldo supera el límite permitido por documento.');
      }
      const backupId = `bkp_${Date.now()}_${genId().slice(0, 6)}`;
      const backupLabel =
        label ||
        `${trigger === 'auto' ? 'Respaldo automático' : 'Respaldo manual'} · ${new Date().toLocaleDateString('es-PY')}`;
      const ref = doc(db, 'users', user.uid, 'backups', backupId);
      const op = setDoc(ref, {
        ownerId: user.uid,
        label: backupLabel.slice(0, 120),
        trigger,
        recordCount: totalRecords,
        compression: backupPayload.compression,
        iv: backupPayload.iv,
        ciphertext: backupPayload.ciphertext,
        checksum: backupPayload.checksum,
        createdAt: serverTimestamp(),
      });

      if (!navigator.onLine) {
        void op.catch(() => {});
      } else {
        try {
          await op;
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/backups/${backupId}`);
        }
      }

      if (notificationPrefs.backupAlerts && onBackupNotify) {
        onBackupNotify(
          trigger === 'auto' ? 'Respaldo automático completado' : 'Respaldo en la nube guardado',
          `${totalRecords} registros cifrados guardados de forma segura.`,
        );
      }
      return backupId;
    },
    [user, cryptoKey, vaultStatus, data, notificationPrefs.backupAlerts, onBackupNotify],
  );

  // Automatic periodic cloud backup trigger
  useEffect(() => {
    if (!user || !cryptoKey || vaultStatus !== 'unlocked' || autoBackupCheckedRef.current) {
      return;
    }
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;

    const totalRecords =
      data.pts.length +
      data.ap.length +
      Object.keys(data.bu).length +
      data.sup.length +
      data.us.length +
      data.ex.length;
    if (totalRecords === 0) return;

    const intervalHours = data.cfg.autoBackupHours || 12;
    const latest = backups[0];
    const ageHours = latest
      ? (Date.now() - new Date(latest.createdAt).getTime()) / 3600000
      : Infinity;

    if (ageHours >= intervalHours) {
      autoBackupCheckedRef.current = true;
      void createCloudBackup('auto').catch(() => {
        autoBackupCheckedRef.current = false;
      });
    }
  }, [user, cryptoKey, vaultStatus, data, backups, createCloudBackup]);

  const restoreCloudBackup = useCallback(
    async (backup: CloudBackupMeta) => {
      if (!user || !cryptoKey || vaultStatus !== 'unlocked') return;
      setIsBusy(true);
      try {
        const restored = normalizeClinicData(
          await restoreEncryptedBackupPayload(
            cryptoKey,
            backup.iv,
            backup.ciphertext,
            backup.compression,
          ),
        );

        const desiredIds = new Set<string>();
        const ops: Array<{kind: RecordKind; id: string; payload: unknown}> = [];
        for (const p of restored.pts) {
          const id = `pat_${p.id}`;
          desiredIds.add(id);
          ops.push({kind: 'patient', id, payload: p});
        }
        for (const a of restored.ap) {
          const id = `app_${a.id}`;
          desiredIds.add(id);
          ops.push({kind: 'appointment', id, payload: a});
        }
        for (const [pid, b] of Object.entries(restored.bu)) {
          const id = `bud_${pid}`;
          desiredIds.add(id);
          ops.push({kind: 'budget', id, payload: {...b, pid}});
        }
        for (const s of restored.sup) {
          const id = `sup_${s.id}`;
          desiredIds.add(id);
          ops.push({kind: 'supply', id, payload: s});
        }
        for (const u of restored.us) {
          const id = `usa_${u.id}`;
          desiredIds.add(id);
          ops.push({kind: 'usage', id, payload: u});
        }
        for (const e of restored.ex) {
          const id = `exp_${e.id}`;
          desiredIds.add(id);
          ops.push({kind: 'expense', id, payload: e});
        }
        desiredIds.add('cfg_main');
        ops.push({kind: 'settings', id: 'cfg_main', payload: restored.cfg});

        for (const existingId of Array.from(existingRecordIdsRef.current)) {
          if (!desiredIds.has(existingId)) {
            await deleteEncryptedRecord(user, existingId);
          }
        }
        for (const item of ops) {
          await writeEncryptedRecord(user, cryptoKey, item.kind, item.id, item.payload);
        }
      } finally {
        setIsBusy(false);
      }
    },
    [user, cryptoKey, vaultStatus, writeEncryptedRecord, deleteEncryptedRecord],
  );

  const deleteCloudBackup = useCallback(
    async (backupId: string) => {
      if (!user) return;
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'backups', backupId));
      } catch (err) {
        if (!isOfflineOrUnavailableError(err)) {
          handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/backups/${backupId}`);
        }
      }
    },
    [user],
  );

  const mutateLocalAndCloud = useCallback(
    async (
      updater: (prev: ClinicData) => ClinicData,
      cloudOps: (u: User, k: CryptoKey) => Promise<void>,
    ) => {
      setData((prev) => updater(prev));
      if (user && cryptoKey && vaultStatus === 'unlocked') {
        await cloudOps(user, cryptoKey);
      }
    },
    [user, cryptoKey, vaultStatus],
  );

  const savePatient = useCallback(
    async (patient: Patient) => {
      await mutateLocalAndCloud(
        (prev) => {
          const exists = prev.pts.some((p) => p.id === patient.id);
          const pts = exists
            ? prev.pts.map((p) => (p.id === patient.id ? patient : p))
            : [...prev.pts, patient];
          pts.sort((a, b) => a.nom.localeCompare(b.nom));
          return {...prev, pts};
        },
        (u, k) => writeEncryptedRecord(u, k, 'patient', `pat_${patient.id}`, patient),
      );
    },
    [mutateLocalAndCloud, writeEncryptedRecord],
  );

  const deletePatient = useCallback(
    async (pid: string) => {
      const apToDelete = data.ap.filter((a) => a.pid === pid).map((a) => a.id);
      const hasBudget = Boolean(data.bu[pid]);
      await mutateLocalAndCloud(
        (prev) => {
          const nextBu = {...prev.bu};
          delete nextBu[pid];
          return {
            ...prev,
            pts: prev.pts.filter((p) => p.id !== pid),
            bu: nextBu,
            ap: prev.ap.filter((a) => a.pid !== pid),
          };
        },
        async (u) => {
          await deleteEncryptedRecord(u, `pat_${pid}`);
          if (hasBudget) {
            await deleteEncryptedRecord(u, `bud_${pid}`);
          }
          for (const aid of apToDelete) {
            await deleteEncryptedRecord(u, `app_${aid}`);
          }
        },
      );
    },
    [data.ap, data.bu, mutateLocalAndCloud, deleteEncryptedRecord],
  );

  const saveAppointment = useCallback(
    async (ap: Appointment) => {
      await mutateLocalAndCloud(
        (prev) => {
          const exists = prev.ap.some((a) => a.id === ap.id);
          const next = exists ? prev.ap.map((a) => (a.id === ap.id ? ap : a)) : [...prev.ap, ap];
          return {...prev, ap: next};
        },
        (u, k) => writeEncryptedRecord(u, k, 'appointment', `app_${ap.id}`, ap),
      );
    },
    [mutateLocalAndCloud, writeEncryptedRecord],
  );

  const deleteAppointment = useCallback(
    async (id: string) => {
      await mutateLocalAndCloud(
        (prev) => ({...prev, ap: prev.ap.filter((a) => a.id !== id)}),
        (u) => deleteEncryptedRecord(u, `app_${id}`),
      );
    },
    [mutateLocalAndCloud, deleteEncryptedRecord],
  );

  const saveBudget = useCallback(
    async (budget: PatientBudget) => {
      await mutateLocalAndCloud(
        (prev) => ({...prev, bu: {...prev.bu, [budget.pid]: budget}}),
        (u, k) => writeEncryptedRecord(u, k, 'budget', `bud_${budget.pid}`, budget),
      );
    },
    [mutateLocalAndCloud, writeEncryptedRecord],
  );

  const saveSupply = useCallback(
    async (supply: Supply) => {
      await mutateLocalAndCloud(
        (prev) => {
          const exists = prev.sup.some((s) => s.id === supply.id);
          const sup = exists
            ? prev.sup.map((s) => (s.id === supply.id ? supply : s))
            : [...prev.sup, supply];
          return {...prev, sup};
        },
        (u, k) => writeEncryptedRecord(u, k, 'supply', `sup_${supply.id}`, supply),
      );
    },
    [mutateLocalAndCloud, writeEncryptedRecord],
  );

  const deleteSupply = useCallback(
    async (id: string) => {
      await mutateLocalAndCloud(
        (prev) => ({...prev, sup: prev.sup.filter((s) => s.id !== id)}),
        (u) => deleteEncryptedRecord(u, `sup_${id}`),
      );
    },
    [mutateLocalAndCloud, deleteEncryptedRecord],
  );

  const saveUsage = useCallback(
    async (usage: SupplyUsage) => {
      await mutateLocalAndCloud(
        (prev) => ({...prev, us: [...prev.us, usage]}),
        (u, k) => writeEncryptedRecord(u, k, 'usage', `usa_${usage.id}`, usage),
      );
    },
    [mutateLocalAndCloud, writeEncryptedRecord],
  );

  const deleteUsage = useCallback(
    async (id: string) => {
      await mutateLocalAndCloud(
        (prev) => ({...prev, us: prev.us.filter((x) => x.id !== id)}),
        (u) => deleteEncryptedRecord(u, `usa_${id}`),
      );
    },
    [mutateLocalAndCloud, deleteEncryptedRecord],
  );

  const saveExpense = useCallback(
    async (expense: Expense) => {
      await mutateLocalAndCloud(
        (prev) => ({...prev, ex: [...prev.ex, expense]}),
        (u, k) => writeEncryptedRecord(u, k, 'expense', `exp_${expense.id}`, expense),
      );
    },
    [mutateLocalAndCloud, writeEncryptedRecord],
  );

  const deleteExpense = useCallback(
    async (id: string) => {
      await mutateLocalAndCloud(
        (prev) => ({...prev, ex: prev.ex.filter((x) => x.id !== id)}),
        (u) => deleteEncryptedRecord(u, `exp_${id}`),
      );
    },
    [mutateLocalAndCloud, deleteEncryptedRecord],
  );

  const saveConfig = useCallback(
    async (cfg: ClinicConfig) => {
      await mutateLocalAndCloud(
        (prev) => ({...prev, cfg}),
        (u, k) => writeEncryptedRecord(u, k, 'settings', 'cfg_main', cfg),
      );
    },
    [mutateLocalAndCloud, writeEncryptedRecord],
  );

  const importJsonData = useCallback(
    async (raw: Partial<ClinicData>) => {
      const normalized = normalizeClinicData(raw);
      if (!user || !cryptoKey || vaultStatus !== 'unlocked') {
        return;
      }
      setData(normalized);
      for (const p of normalized.pts) {
        await writeEncryptedRecord(user, cryptoKey, 'patient', `pat_${p.id}`, p);
      }
      for (const a of normalized.ap) {
        await writeEncryptedRecord(user, cryptoKey, 'appointment', `app_${a.id}`, a);
      }
      for (const [pid, b] of Object.entries(normalized.bu)) {
        await writeEncryptedRecord(user, cryptoKey, 'budget', `bud_${pid}`, {...b, pid});
      }
      for (const s of normalized.sup) {
        await writeEncryptedRecord(user, cryptoKey, 'supply', `sup_${s.id}`, s);
      }
      for (const u of normalized.us) {
        await writeEncryptedRecord(user, cryptoKey, 'usage', `usa_${u.id}`, u);
      }
      for (const e of normalized.ex) {
        await writeEncryptedRecord(user, cryptoKey, 'expense', `exp_${e.id}`, e);
      }
      await writeEncryptedRecord(user, cryptoKey, 'settings', 'cfg_main', normalized.cfg);
    },
    [user, cryptoKey, vaultStatus, writeEncryptedRecord],
  );

  return {
    user,
    authReady,
    authError,
    isBusy,
    vaultStatus,
    data,
    backups,
    devices,
    syncMeta,
    currentDeviceId: deviceIdRef.current,
    signInGoogle,
    signOutGoogle,
    setupVault,
    unlockVault,
    lockVault,
    createCloudBackup,
    restoreCloudBackup,
    deleteCloudBackup,
    savePatient,
    deletePatient,
    saveAppointment,
    deleteAppointment,
    saveBudget,
    saveSupply,
    deleteSupply,
    saveUsage,
    deleteUsage,
    saveExpense,
    deleteExpense,
    saveConfig,
    importJsonData,
  };
}
