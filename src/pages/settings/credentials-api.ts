/*
 * Mock API layer for the credentials module (ACDEV-23012).
 *
 * Models the PRD's 2-slot design: up to 2 ACTIVE credentials per
 * (publisherId, type). Rotation is ADDITIVE and zero-downtime — generating a
 * new credential inserts a second ACTIVE row; the previous one keeps working
 * until it is explicitly revoked. Revoke flips status to REVOKED (the row is
 * kept for the audit trail) and removes it from the active set.
 *
 * `STORE` stands in for the `credentials` collection. A full page refresh
 * reloads it from seed, which drops any in-session "just generated" plaintext —
 * matching the "you won't see it again" contract.
 *
 * Phase 1 covers PUBLISHER_TOKEN and CHECKOUT_PUBLIC_KEY. MAIN_KEY is present
 * (backfilled) but read-only until Phase 2 wires up dual-signing rotation.
 *
 * NOTE (demo): `revealCredential` returns the plaintext so the eye toggle and
 * the paste-to-confirm revoke flow work end-to-end here. A real backend never
 * returns a secret after creation; GET only ever exposes maskedValue + lastFour.
 */

export const CredentialType = {
  PUBLISHER_TOKEN: "PUBLISHER_TOKEN",
  CHECKOUT_PUBLIC_KEY: "CHECKOUT_PUBLIC_KEY",
  MAIN_KEY: "MAIN_KEY",
} as const;
export type CredentialType = (typeof CredentialType)[keyof typeof CredentialType];

export const CredentialStatus = {
  ACTIVE: "active",
  REVOKED: "revoked",
} as const;
export type CredentialStatus = (typeof CredentialStatus)[keyof typeof CredentialStatus];

export interface Credential {
  id: string;
  publisherId: string;
  type: CredentialType;
  /** Asterisks + last four, e.g. "************79d3". */
  maskedValue: string;
  lastFour: string;
  status: CredentialStatus;
  createdBy: string;
  createdAt: string;
}

export interface TypeMeta {
  type: CredentialType;
  name: string;
  description: string;
  /** Header the publisher backend / SDK sends this credential in. */
  header: string;
  prefix: string;
  /** Phase 2 types are shown read-only in Phase 1. */
  phase: 1 | 2;
}

export const MAX_ACTIVE_PER_TYPE = 2;

export const TYPE_META: TypeMeta[] = [
  {
    type: CredentialType.PUBLISHER_TOKEN,
    name: "Publisher Token",
    description: "Inbound shared secret your backend sends to authenticate calls to Appcharge.",
    header: "x-publisher-token",
    prefix: "pt_live_",
    phase: 1,
  },
  {
    type: CredentialType.CHECKOUT_PUBLIC_KEY,
    name: "Checkout Public Key",
    description: "Public token your checkout SDK sends to identify your project.",
    header: "x-checkout-token",
    prefix: "pk_live_",
    phase: 1,
  },
  {
    type: CredentialType.MAIN_KEY,
    name: "Main Key",
    description: "HMAC signing key for outbound webhooks. Rotation arrives in Phase 2.",
    header: "signature",
    prefix: "sk_live_",
    phase: 2,
  },
];

export function metaFor(type: CredentialType): TypeMeta {
  return TYPE_META.find((m) => m.type === type)!;
}

interface StoredCredential {
  id: string;
  publisherId: string;
  type: CredentialType;
  value: string;
  status: CredentialStatus;
  createdBy: string;
  createdAt: string;
}

const PUBLISHER_ID = "pub_huuuge_casino";

/** Seed = the one-shot backfill: one ACTIVE credential per type, created by Appcharge. */
const STORE: StoredCredential[] = [
  {
    id: "cred_pub_1",
    publisherId: PUBLISHER_ID,
    type: CredentialType.PUBLISHER_TOKEN,
    value: "pt_live_2b7d54f0c9a14e3fbb8072d61c9f5a8e",
    status: CredentialStatus.ACTIVE,
    createdBy: "Appcharge",
    createdAt: "Mar 13, 2026 09:00",
  },
  {
    id: "cred_checkout_1",
    publisherId: PUBLISHER_ID,
    type: CredentialType.CHECKOUT_PUBLIC_KEY,
    value: "pk_live_masked_placeholder_value",
    status: CredentialStatus.ACTIVE,
    createdBy: "Appcharge",
    createdAt: "Mar 13, 2026 09:00",
  },
  {
    id: "cred_main_1",
    publisherId: PUBLISHER_ID,
    type: CredentialType.MAIN_KEY,
    value: "sk_live_masked_placeholder_value",
    status: CredentialStatus.ACTIVE,
    createdBy: "Appcharge",
    createdAt: "Mar 13, 2026 09:00",
  },
];

const HEX = "0123456789abcdef";
let idCounter = 100;

const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function randomBody(length: number): string {
  let out = "";
  for (let i = 0; i < length; i += 1) out += HEX[Math.floor(Math.random() * HEX.length)];
  return out;
}

function todayLabel(): string {
  const d = new Date();
  const date = d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const time = [
    String(d.getHours()).padStart(2, "0"),
    String(d.getMinutes()).padStart(2, "0"),
  ].join(":");
  return `${date} ${time}`;
}

export function maskValue(plaintext: string): string {
  if (plaintext.length <= 4) return plaintext;
  return "*".repeat(plaintext.length - 4) + plaintext.slice(-4);
}

function toCredential(row: StoredCredential): Credential {
  return {
    id: row.id,
    publisherId: row.publisherId,
    type: row.type,
    maskedValue: maskValue(row.value),
    lastFour: row.value.slice(-4),
    status: row.status,
    createdBy: row.createdBy,
    createdAt: row.createdAt,
  };
}

/** GET /credentials — active credentials only, oldest first. Never returns plaintext. */
export async function fetchCredentials(): Promise<Credential[]> {
  await delay(650);
  return STORE.filter((c) => c.status === CredentialStatus.ACTIVE).map(toCredential);
}

/** Reveal an existing credential (see demo note at top of file). */
export async function revealCredential(id: string): Promise<string> {
  await delay(200);
  const row = STORE.find((c) => c.id === id);
  if (!row) throw new Error("Credential not found");
  return row.value;
}

/** POST /credentials — additive rotation. Rejects when the type already has 2 active slots. */
export async function generateCredential(
  type: CredentialType,
  createdBy: string,
): Promise<{ credentialId: string; plaintextCredential: string; createdAt: string }> {
  await delay(800);
  const activeCount = STORE.filter(
    (c) => c.type === type && c.status === CredentialStatus.ACTIVE,
  ).length;
  if (activeCount >= MAX_ACTIVE_PER_TYPE) {
    throw new ConflictError("Revoke an existing credential before rotating.");
  }
  const plaintextCredential = metaFor(type).prefix + randomBody(36);
  const createdAt = todayLabel();
  idCounter += 1;
  STORE.push({
    id: `cred_${idCounter}`,
    publisherId: PUBLISHER_ID,
    type,
    value: plaintextCredential,
    status: CredentialStatus.ACTIVE,
    createdBy,
    createdAt,
  });
  return { credentialId: `cred_${idCounter}`, plaintextCredential, createdAt };
}

/** POST /credentials/:id/revoke — requires the full credential as proof. Status-only change. */
export async function revokeCredential(
  id: string,
  confirmationCredential: string,
): Promise<{ success: true }> {
  await delay(650);
  const row = STORE.find((c) => c.id === id);
  if (!row || row.value !== confirmationCredential) {
    throw new Error("Credential doesn't match.");
  }
  row.status = CredentialStatus.REVOKED;
  return { success: true };
}

export class ConflictError extends Error {}
