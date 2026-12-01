/**
 * Firestore Security Rules Verification Spec (Dirty Dozen Adversarial Suite)
 * Documents expected PERMISSION_DENIED vs ALLOWED outcomes for all 5 collections.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  authUid: string | null;
  emailVerified: boolean;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED' | 'ALLOWED';
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Cross-tenant record read',
    operation: 'get',
    path: 'users/victim/records/rec_1',
    authUid: 'attacker',
    emailVerified: true,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified email write attempt',
    operation: 'create',
    path: 'users/uid1/records/rec_1',
    authUid: 'uid1',
    emailVerified: false,
    payload: {
      ownerId: 'uid1',
      kind: 'patient',
      iv: 'AAAAAAAAAAAAAAAA',
      ciphertext: 'BBBBBBBBBBBBBBBB',
      deleted: false,
      clientUpdatedAt: 1700000000000,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Owner ID spoofing on create',
    operation: 'create',
    path: 'users/uid1/records/rec_1',
    authUid: 'uid1',
    emailVerified: true,
    payload: {
      ownerId: 'victim',
      kind: 'patient',
      iv: 'AAAAAAAAAAAAAAAA',
      ciphertext: 'BBBBBBBBBBBBBBBB',
      deleted: false,
      clientUpdatedAt: 1700000000000,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Shadow ghost field injection',
    operation: 'create',
    path: 'users/uid1/records/rec_1',
    authUid: 'uid1',
    emailVerified: true,
    payload: {
      ownerId: 'uid1',
      kind: 'patient',
      iv: 'AAAAAAAAAAAAAAAA',
      ciphertext: 'BBBBBBBBBBBBBBBB',
      deleted: false,
      clientUpdatedAt: 1700000000000,
      isAdmin: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Invalid document ID poisoning',
    operation: 'create',
    path: 'users/uid1/records/bad$id!char',
    authUid: 'uid1',
    emailVerified: true,
    payload: {
      ownerId: 'uid1',
      kind: 'patient',
      iv: 'AAAAAAAAAAAAAAAA',
      ciphertext: 'BBBBBBBBBBBBBBBB',
      deleted: false,
      clientUpdatedAt: 1700000000000,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Client timestamp forgery',
    operation: 'create',
    path: 'users/uid1/records/rec_1',
    authUid: 'uid1',
    emailVerified: true,
    payload: {
      ownerId: 'uid1',
      kind: 'patient',
      iv: 'AAAAAAAAAAAAAAAA',
      ciphertext: 'BBBBBBBBBBBBBBBB',
      deleted: false,
      clientUpdatedAt: 1700000000000,
      createdAt: '2020-01-01T00:00:00Z',
      updatedAt: '2020-01-01T00:00:00Z',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Immutable createdAt mutation',
    operation: 'update',
    path: 'users/uid1/records/rec_1',
    authUid: 'uid1',
    emailVerified: true,
    payload: {
      createdAt: '2021-01-01T00:00:00Z',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Invalid record kind enum',
    operation: 'create',
    path: 'users/uid1/records/rec_1',
    authUid: 'uid1',
    emailVerified: true,
    payload: {
      ownerId: 'uid1',
      kind: 'admin_override',
      iv: 'AAAAAAAAAAAAAAAA',
      ciphertext: 'BBBBBBBBBBBBBBBB',
      deleted: false,
      clientUpdatedAt: 1700000000000,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Oversized ciphertext payload',
    operation: 'create',
    path: 'users/uid1/records/rec_1',
    authUid: 'uid1',
    emailVerified: true,
    payload: {
      ownerId: 'uid1',
      kind: 'settings',
      iv: 'AAAAAAAAAAAAAAAA',
      ciphertext: 'X'.repeat(750001),
      deleted: false,
      clientUpdatedAt: 1700000000000,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Backup snapshot tampering on update',
    operation: 'update',
    path: 'users/uid1/backups/bkp_1',
    authUid: 'uid1',
    emailVerified: true,
    payload: {
      label: 'Tampered',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'KDF iteration downgrade attack',
    operation: 'create',
    path: 'users/uid1/vault/config',
    authUid: 'uid1',
    emailVerified: true,
    payload: {
      ownerId: 'uid1',
      algorithm: 'AES-GCM-256',
      kdf: 'PBKDF2-SHA256',
      kdfIterations: 1,
      salt: 'AAAAAAAAAAAAAAAAAAAA',
      verifierIv: 'AAAAAAAAAAAA',
      verifierCiphertext: 'BBBBBBBBBBBBBBBBBBBB',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Cross-tenant list scraping',
    operation: 'list',
    path: 'users/victim/records',
    authUid: 'attacker',
    emailVerified: true,
    expected: 'PERMISSION_DENIED',
  },
];
