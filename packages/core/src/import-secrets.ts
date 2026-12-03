import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

const VERSION = 1;
const IV_BYTES = 12;
const TAG_BYTES = 16;

function keyFor(appSecret: string): Buffer {
  if (appSecret.length < 32) {
    throw new Error("APP_SECRET must be at least 32 characters");
  }

  return createHash("sha256").update(appSecret).digest();
}

/** AES-256-GCM payload: version byte, 12-byte IV, 16-byte auth tag, ciphertext. */
export function encryptImportSecret(plaintext: string, appSecret: string): Uint8Array {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv("aes-256-gcm", keyFor(appSecret), iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();

  return new Uint8Array(Buffer.concat([Buffer.from([VERSION]), iv, tag, ciphertext]));
}

export function decryptImportSecret(payload: Uint8Array, appSecret: string): string {
  const buffer = Buffer.from(payload);

  if (buffer.length < 1 + IV_BYTES + TAG_BYTES || buffer[0] !== VERSION) {
    throw new Error("Unsupported import secret payload");
  }

  const iv = buffer.subarray(1, 1 + IV_BYTES);
  const tag = buffer.subarray(1 + IV_BYTES, 1 + IV_BYTES + TAG_BYTES);
  const ciphertext = buffer.subarray(1 + IV_BYTES + TAG_BYTES);
  const decipher = createDecipheriv("aes-256-gcm", keyFor(appSecret), iv);
  decipher.setAuthTag(tag);

  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8");
}
