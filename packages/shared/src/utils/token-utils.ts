import crypto from 'crypto';

export interface EncryptedToken {
  encryptedData: string; // base64
  iv: string; // base64
  authTag: string; // base64
  algorithm: string; // e.g., 'aes-256-gcm'
  keyId: string; // identifier for key management (placeholder)
}

/**
 * Encrypt a plain token using AES‑256‑GCM.
 * The master key must be 32 bytes (64‑hex chars) and is taken from the ENCRYPTION_KEY env var.
 */
export function encryptToken(plain: string, keyId = 'default'): EncryptedToken {
  const keyHex = process.env.ENCRYPTION_KEY;
  if (!keyHex) throw new Error('ENCRYPTION_KEY not set');
  const key = Buffer.from(keyHex, 'hex');
  const iv = crypto.randomBytes(12); // 96‑bit nonce recommended for GCM
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return {
    encryptedData: encrypted.toString('base64'),
    iv: iv.toString('base64'),
    authTag: authTag.toString('base64'),
    algorithm: 'aes-256-gcm',
    keyId
  };
}

/** Decrypt an EncryptedToken back to the original plain string. */
export function decryptToken(token: EncryptedToken): string {
  const keyHex = process.env.ENCRYPTION_KEY;
  if (!keyHex) throw new Error('ENCRYPTION_KEY not set');
  const key = Buffer.from(keyHex, 'hex');
  const iv = Buffer.from(token.iv, 'base64');
  const authTag = Buffer.from(token.authTag, 'base64');
  const encrypted = Buffer.from(token.encryptedData, 'base64');
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(authTag);
  const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
  return decrypted.toString('utf8');
}
