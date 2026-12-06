/**
 * Browser-only encryption for vault persistence.
 * Callers must never upload a passphrase or key. Readable evidence may leave
 * the device only through the separately approved optional cloud AI flow.
 * The owner/record binding prevents swapping encrypted records across users.
 */
export interface VaultEnvelope {
  version: 1;
  algorithm: 'AES-256-GCM';
  iv: string;
  ciphertext: string;
}

const KDF_ITERATIONS = 600_000;

function browserCrypto(): Crypto {
  if (typeof window === 'undefined' || !globalThis.crypto?.subtle) {
    throw new Error('Vault encryption requires a browser with secure Web Crypto support.');
  }
  return globalThis.crypto;
}

function encode(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function decode(value: string): Uint8Array<ArrayBuffer> {
  if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(value)) {
    throw new Error('Invalid encrypted payload encoding.');
  }
  const binary = atob(value);
  return Uint8Array.from(binary, char => char.charCodeAt(0));
}

function binding(ownerId: string, recordId: string): Uint8Array<ArrayBuffer> {
  if (!ownerId || !recordId) throw new Error('Encrypted records require an owner and record identifier.');
  return new TextEncoder().encode(JSON.stringify(['networkiq-vault', 1, ownerId, recordId]));
}

export function createVaultSalt(): string {
  return encode(browserCrypto().getRandomValues(new Uint8Array(16)));
}

/** Salt is public; passphrase and returned non-exportable key stay on the device. */
export async function deriveVaultKey(passphrase: string, salt: string): Promise<CryptoKey> {
  if (!passphrase) throw new Error('A vault passphrase is required.');
  const crypto = browserCrypto();
  const saltBytes = decode(salt);
  if (saltBytes.length !== 16) throw new Error('Invalid vault salt.');
  const material = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(passphrase), 'PBKDF2', false, ['deriveKey'],
  );
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt: saltBytes, iterations: KDF_ITERATIONS },
    material, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'],
  );
}

/** Supports serialized records, chats and binary archives without plaintext metadata. */
export async function sealVaultBytes(
  plaintext: Uint8Array<ArrayBuffer>, key: CryptoKey, ownerId: string, recordId: string,
): Promise<VaultEnvelope> {
  const crypto = browserCrypto();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: binding(ownerId, recordId), tagLength: 128 }, key, plaintext,
  );
  return { version: 1, algorithm: 'AES-256-GCM', iv: encode(iv), ciphertext: encode(new Uint8Array(encrypted)) };
}

export async function openVaultBytes(
  envelope: VaultEnvelope, key: CryptoKey, ownerId: string, recordId: string,
): Promise<Uint8Array<ArrayBuffer>> {
  if (envelope.version !== 1 || envelope.algorithm !== 'AES-256-GCM') {
    throw new Error('Unsupported encrypted payload format.');
  }
  const crypto = browserCrypto();
  const iv = decode(envelope.iv);
  const ciphertext = decode(envelope.ciphertext);
  if (iv.length !== 12 || ciphertext.length < 16) throw new Error('Invalid encrypted payload.');
  const additionalData = binding(ownerId, recordId);
  try {
    return new Uint8Array(await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv, additionalData, tagLength: 128 }, key, ciphertext,
    ));
  } catch {
    throw new Error('Cannot unlock this record: wrong key, wrong owner, or damaged data.');
  }
}
/** One-way proof of passphrase knowledge, used by the server to gate vault erasure. */
export async function deriveEraseVerifier(passphrase: string, salt: string): Promise<string> {
  const crypto = browserCrypto();
  const saltBytes = decode(salt);
  const label = new TextEncoder().encode('networkiq-erase-v1');
  const combined = new Uint8Array(saltBytes.length + label.length);
  combined.set(saltBytes); combined.set(label, saltBytes.length);
  const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(passphrase), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: combined, iterations: 200_000 }, material, 256);
  return Array.from(new Uint8Array(bits), b => b.toString(16).padStart(2, '0')).join('');
}
