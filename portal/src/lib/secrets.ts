/**
 * Reversible secret storage — AES-256-GCM.
 *
 * Used to store a girl's self-created Gmail password (Day 4) so an ADMIN can
 * recover it for her, while it never sits in the database as plaintext. This
 * is deliberately reversible (not a bcrypt hash) because the whole point is
 * that Sarah/the squad lead can read it back if a girl forgets it.
 *
 * Key: process.env.SECRETS_ENCRYPTION_KEY — a 32-byte key, hex (64 chars) or
 * base64. Generate one with:  openssl rand -hex 32
 *
 * Blob format (string):  v1.<iv b64>.<authTag b64>.<ciphertext b64>
 * Server-only. Never import this into a client component.
 */

import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
} from "node:crypto";

const ALGO = "aes-256-gcm";
const IV_BYTES = 12; // GCM standard nonce length
const VERSION = "v1";

/** Parse SECRETS_ENCRYPTION_KEY into a 32-byte Buffer, or null if unusable. */
function readKey(): Buffer | null {
  const raw = (process.env.SECRETS_ENCRYPTION_KEY ?? "").trim();
  if (!raw) return null;
  // Accept hex (64 chars) or base64.
  let key: Buffer;
  if (/^[0-9a-fA-F]{64}$/.test(raw)) {
    key = Buffer.from(raw, "hex");
  } else {
    try {
      key = Buffer.from(raw, "base64");
    } catch {
      return null;
    }
  }
  return key.length === 32 ? key : null;
}

/** True when a valid encryption key is configured. Callers gate features on this. */
export function secretsEnabled(): boolean {
  return readKey() !== null;
}

/**
 * Encrypt a plaintext secret into the versioned blob string.
 * Throws if no key is configured — callers should check secretsEnabled() first
 * (or catch) so the failure is surfaced to the user, not swallowed.
 */
export function encryptSecret(plain: string): string {
  const key = readKey();
  if (!key) {
    throw new Error(
      "SECRETS_ENCRYPTION_KEY is not set (or not 32 bytes). Cannot store passwords."
    );
  }
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(ALGO, key, iv);
  const ct = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [
    VERSION,
    iv.toString("base64"),
    tag.toString("base64"),
    ct.toString("base64"),
  ].join(".");
}

/**
 * Decrypt a blob produced by encryptSecret(). Returns null on any failure
 * (missing key, tampered/garbage blob, wrong key) so an admin view can degrade
 * to "couldn't decrypt" instead of crashing.
 */
export function decryptSecret(blob: string | null | undefined): string | null {
  if (!blob) return null;
  const key = readKey();
  if (!key) return null;
  const parts = blob.split(".");
  if (parts.length !== 4 || parts[0] !== VERSION) return null;
  try {
    const iv = Buffer.from(parts[1], "base64");
    const tag = Buffer.from(parts[2], "base64");
    const ct = Buffer.from(parts[3], "base64");
    const decipher = createDecipheriv(ALGO, key, iv);
    decipher.setAuthTag(tag);
    const out = Buffer.concat([decipher.update(ct), decipher.final()]);
    return out.toString("utf8");
  } catch {
    return null;
  }
}
