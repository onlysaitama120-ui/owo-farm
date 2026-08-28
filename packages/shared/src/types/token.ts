export interface EncryptedToken {
  encryptedData: string;
  iv: string;
  authTag: string;
  algorithm: string;
  keyId: string;
}
