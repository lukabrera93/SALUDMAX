import type {ClinicData} from '../types/dental';

export const KDF_ITERATIONS = 310000;
const VERIFIER_PLAINTEXT = 'DENTAL_E2EE_VERIFIED_V1';
const KEY_DB_NAME = 'dental_e2ee_keystore';
const KEY_STORE_NAME = 'vault_keys';

export interface VaultMetadataPayload {
  algorithm: 'AES-GCM-256';
  kdf: 'PBKDF2-SHA256';
  kdfIterations: number;
  salt: string;
  verifierIv: string;
  verifierCiphertext: string;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function generateSalt(length = 16): string {
  const salt = new Uint8Array(length);
  crypto.getRandomValues(salt);
  return bytesToBase64(salt);
}

export async function deriveVaultKey(
  passphrase: string,
  saltBase64: string,
  iterations = KDF_ITERATIONS,
): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey'],
  );

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: base64ToBytes(saltBase64) as BufferSource,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    {name: 'AES-GCM', length: 256},
    false,
    ['encrypt', 'decrypt'],
  );
}

export async function encryptBytes(
  key: CryptoKey,
  plaintext: Uint8Array,
): Promise<{iv: string; ciphertext: string}> {
  const iv = new Uint8Array(12);
  crypto.getRandomValues(iv);
  const encrypted = await crypto.subtle.encrypt(
    {name: 'AES-GCM', iv: iv as BufferSource},
    key,
    plaintext as BufferSource,
  );
  return {
    iv: bytesToBase64(iv),
    ciphertext: bytesToBase64(new Uint8Array(encrypted)),
  };
}

export async function decryptBytes(
  key: CryptoKey,
  ivBase64: string,
  ciphertextBase64: string,
): Promise<Uint8Array> {
  const decrypted = await crypto.subtle.decrypt(
    {name: 'AES-GCM', iv: base64ToBytes(ivBase64) as BufferSource},
    key,
    base64ToBytes(ciphertextBase64) as BufferSource,
  );
  return new Uint8Array(decrypted);
}

export async function encryptJSON(
  key: CryptoKey,
  data: unknown,
): Promise<{iv: string; ciphertext: string}> {
  const json = JSON.stringify(data);
  const bytes = new TextEncoder().encode(json);
  return encryptBytes(key, bytes);
}

export async function decryptJSON<T>(
  key: CryptoKey,
  ivBase64: string,
  ciphertextBase64: string,
): Promise<T> {
  const plainBytes = await decryptBytes(key, ivBase64, ciphertextBase64);
  const json = new TextDecoder().decode(plainBytes);
  return JSON.parse(json) as T;
}

export async function createVaultSetup(
  passphrase: string,
): Promise<{meta: VaultMetadataPayload; key: CryptoKey}> {
  const salt = generateSalt(16);
  const key = await deriveVaultKey(passphrase, salt, KDF_ITERATIONS);
  const verifier = await encryptBytes(key, new TextEncoder().encode(VERIFIER_PLAINTEXT));
  return {
    meta: {
      algorithm: 'AES-GCM-256',
      kdf: 'PBKDF2-SHA256',
      kdfIterations: KDF_ITERATIONS,
      salt,
      verifierIv: verifier.iv,
      verifierCiphertext: verifier.ciphertext,
    },
    key,
  };
}

export async function unlockVaultWithPassphrase(
  passphrase: string,
  meta: VaultMetadataPayload,
): Promise<CryptoKey> {
  const key = await deriveVaultKey(passphrase, meta.salt, meta.kdfIterations || KDF_ITERATIONS);
  try {
    const decrypted = await decryptBytes(key, meta.verifierIv, meta.verifierCiphertext);
    const marker = new TextDecoder().decode(decrypted);
    if (marker !== VERIFIER_PLAINTEXT) {
      throw new Error('Clave incorrecta');
    }
    return key;
  } catch {
    throw new Error('La clave maestra de cifrado es incorrecta.');
  }
}

export async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', bytes as BufferSource);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function gzipBytes(bytes: Uint8Array): Promise<{data: Uint8Array; compression: 'gzip' | 'none'}> {
  if (typeof CompressionStream === 'undefined') {
    return {data: bytes, compression: 'none'};
  }
  try {
    const cs = new CompressionStream('gzip');
    const writer = cs.writable.getWriter();
    await writer.write(bytes as BufferSource);
    await writer.close();
    const buffer = await new Response(cs.readable).arrayBuffer();
    return {data: new Uint8Array(buffer), compression: 'gzip'};
  } catch {
    return {data: bytes, compression: 'none'};
  }
}

async function gunzipBytes(bytes: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('El navegador no soporta descompresión gzip.');
  }
  const ds = new DecompressionStream('gzip');
  const writer = ds.writable.getWriter();
  await writer.write(bytes as BufferSource);
  await writer.close();
  const buffer = await new Response(ds.readable).arrayBuffer();
  return new Uint8Array(buffer);
}

export async function createEncryptedBackupPayload(
  key: CryptoKey,
  clinicData: ClinicData,
): Promise<{
  iv: string;
  ciphertext: string;
  compression: 'gzip' | 'none';
  checksum: string;
}> {
  const rawBytes = new TextEncoder().encode(JSON.stringify(clinicData));
  const checksum = await sha256Hex(rawBytes);
  const compressed = await gzipBytes(rawBytes);
  const encrypted = await encryptBytes(key, compressed.data);
  return {
    iv: encrypted.iv,
    ciphertext: encrypted.ciphertext,
    compression: compressed.compression,
    checksum,
  };
}

export async function restoreEncryptedBackupPayload(
  key: CryptoKey,
  iv: string,
  ciphertext: string,
  compression: 'gzip' | 'none',
): Promise<ClinicData> {
  const decrypted = await decryptBytes(key, iv, ciphertext);
  const rawBytes = compression === 'gzip' ? await gunzipBytes(decrypted) : decrypted;
  const json = new TextDecoder().decode(rawBytes);
  return JSON.parse(json) as ClinicData;
}

// Non-extractable CryptoKey persistence in browser IndexedDB for seamless unlocked reloads on trusted devices
function openKeyStoreDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(KEY_DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(KEY_STORE_NAME)) {
        db.createObjectStore(KEY_STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveCachedDeviceKey(uid: string, key: CryptoKey): Promise<void> {
  try {
    const db = await openKeyStoreDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(KEY_STORE_NAME, 'readwrite');
      tx.objectStore(KEY_STORE_NAME).put(key, uid);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Graceful fallback if IndexedDB is restricted
  }
}

export async function loadCachedDeviceKey(uid: string): Promise<CryptoKey | null> {
  try {
    const db = await openKeyStoreDB();
    const key = await new Promise<CryptoKey | null>((resolve, reject) => {
      const tx = db.transaction(KEY_STORE_NAME, 'readonly');
      const req = tx.objectStore(KEY_STORE_NAME).get(uid);
      req.onsuccess = () => resolve((req.result as CryptoKey) || null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return key;
  } catch {
    return null;
  }
}

export async function clearCachedDeviceKey(uid: string): Promise<void> {
  try {
    const db = await openKeyStoreDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(KEY_STORE_NAME, 'readwrite');
      tx.objectStore(KEY_STORE_NAME).delete(uid);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore
  }
}
