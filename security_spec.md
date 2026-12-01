# Security Specification — Consultorio Dental Firestore Rules

## 1. Data Invariants
1. **Strict Tenant Isolation**: Every document (`users/{userId}`, `vault`, `records`, `backups`, `devices`) belongs exclusively to `userId`. Only an authenticated user with `request.auth.uid == userId` and `request.auth.token.email_verified == true` may read or write within that tree.
2. **Zero-Knowledge E2EE Payload Boundary**: Clinical fields (`patients`, `appointments`, `budgets`, `supplies`, `usage`, `expenses`, `settings`) are stored solely as AES-256-GCM `iv` + `ciphertext` strings in `records` and `backups`. Plaintext clinical PII never leaves the client.
3. **Parent Master Gate**: Subcollection documents (`vault`, `records`, `backups`, `devices`) require the parent `/users/{userId}` document to exist on creation and enforce immutable `ownerId == request.auth.uid` across updates.
4. **Temporal & Volumetric Integrity**: `createdAt` and `updatedAt` must equal `request.time` on creation/update; `createdAt` is immutable on update. All strings and document IDs are strictly size-bounded (`<= 128` for IDs, `<= 750000` for encrypted record ciphertext, `<= 850000` for compressed backup ciphertext).
5. **Immutable Backup Snapshots**: `backups/{backupId}` documents cannot be mutated after creation (`allow update: if false`).

## 2. The "Dirty Dozen" Adversarial Payloads (Expected: `PERMISSION_DENIED`)
1. **Cross-Tenant Read/Write**: User `attacker` attempts `get` or `create` at `/users/victim/records/rec1`.
2. **Unverified Email Spoof**: Request with `email_verified: false` attempts to write `/users/uid1/records/rec1`.
3. **Owner Spoofing**: Authenticated `uid1` writes `/users/uid1/records/rec1` with `ownerId: "victim"`.
4. **Shadow / Ghost Field Injection**: Authenticated `uid1` writes `/users/uid1/records/rec1` including an undeclared field `isAdmin: true`.
5. **ID Poisoning**: Authenticated `uid1` creates `/users/uid1/records/bad$id!with/slash` or a 200-char ID.
6. **Client Timestamp Forgery**: Authenticated `uid1` creates a record with `createdAt` set to a forged past timestamp instead of `request.time`.
7. **Immutable Field Mutation**: Authenticated `uid1` updates `/users/uid1/records/rec1` attempting to alter `createdAt` or `ownerId`.
8. **Invalid Record Kind Enum**: Authenticated `uid1` writes `kind: "admin_override"` instead of the allowed 7 record kinds.
9. **Oversized Payload / Denial of Wallet**: Authenticated `uid1` writes a `ciphertext` exceeding 750,000 bytes in `records`.
10. **Backup Tampering**: Authenticated `uid1` attempts `update` on `/users/uid1/backups/bkp1`.
11. **Weak KDF Downgrade**: Authenticated `uid1` updates `/users/uid1/vault/config` with `kdfIterations: 1` (below minimum `100000`).
12. **Blanket List Scraping**: User `uid2` attempts to list `/users/uid1/records` or query without ownership alignment.
