/**
 * Pure Web Crypto Web Push implementation for Cloudflare Workers:
 * - RFC 8292 VAPID ES256 JWT signing
 * - RFC 8291 Message Encryption (`aes128gcm`, ECDH P-256 + HKDF-SHA-256 + AES-128-GCM)
 * - Strict SSRF protection validating HTTPS push endpoints only
 */

export interface PushSubscriptionRecord {
  endpoint: string;
  p256dh: string;
  auth: string;
}

export interface SendPushResult {
  ok: boolean;
  status: number;
  expired: boolean;
  error?: string;
}

const MAX_PLAINTEXT_BYTES = 3900;

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(input: string): Uint8Array {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const binary = atob(padded + '='.repeat(padLen));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function concatBytes(...arrays: Uint8Array[]): Uint8Array {
  const total = arrays.reduce((sum, a) => sum + a.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const a of arrays) {
    out.set(a, offset);
    offset += a.length;
  }
  return out;
}

function isPrivateOrBlockedHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  if (
    h === 'localhost' ||
    h.endsWith('.localhost') ||
    h === '0.0.0.0' ||
    h === '::1' ||
    h === '[::1]' ||
    h === '169.254.169.254'
  ) {
    return true;
  }
  const ipv4 = h.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const [a, b] = [Number(ipv4[1]), Number(ipv4[2])];
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 169 && b === 254) return true;
  }
  return false;
}

export function validatePushEndpoint(rawEndpoint: string): URL {
  let url: URL;
  try {
    url = new URL(rawEndpoint);
  } catch {
    throw new Error('Invalid push endpoint URL');
  }
  if (url.protocol !== 'https:') {
    throw new Error('Push endpoint must use HTTPS');
  }
  if (!url.hostname || isPrivateOrBlockedHost(url.hostname)) {
    throw new Error('Push endpoint host is not allowed');
  }
  return url;
}

async function hkdfExtractAndExpand(
  salt: Uint8Array,
  ikm: Uint8Array,
  info: Uint8Array,
  length: number,
): Promise<Uint8Array> {
  const saltKey = await crypto.subtle.importKey(
    'raw',
    salt.length ? salt : new Uint8Array(32),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const prk = new Uint8Array(await crypto.subtle.sign('HMAC', saltKey, ikm));
  const prkKey = await crypto.subtle.importKey(
    'raw',
    prk,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const okm = new Uint8Array(
    await crypto.subtle.sign('HMAC', prkKey, concatBytes(info, new Uint8Array([1]))),
  );
  return okm.slice(0, length);
}

/**
 * Encrypts Web Push payload per RFC 8291 (`aes128gcm` content encoding).
 */
async function encryptPayloadAes128Gcm(
  plaintext: string,
  p256dhB64: string,
  authB64: string,
): Promise<Uint8Array> {
  const uaPublicBytes = base64UrlToBytes(p256dhB64);
  const authSecret = base64UrlToBytes(authB64);
  if (uaPublicBytes.length !== 65 || uaPublicBytes[0] !== 0x04) {
    throw new Error('Invalid subscription p256dh key');
  }
  if (authSecret.length < 16) {
    throw new Error('Invalid subscription auth key');
  }

  const uaPublicKey = await crypto.subtle.importKey(
    'raw',
    uaPublicBytes,
    { name: 'ECDH', namedCurve: 'P-256' },
    false,
    [],
  );

  // Ephemeral application server ECDH P-256 keypair
  const asKeyPair = await crypto.subtle.generateKey(
    { name: 'ECDH', namedCurve: 'P-256' },
    true,
    ['deriveBits'],
  );
  const asPublicBytes = new Uint8Array(
    await crypto.subtle.exportKey('raw', asKeyPair.publicKey),
  );

  const sharedSecret = new Uint8Array(
    await crypto.subtle.deriveBits(
      { name: 'ECDH', public: uaPublicKey },
      asKeyPair.privateKey,
      256,
    ),
  );

  // RFC 8291 Section 3.4: derive IKM
  const enc = new TextEncoder();
  const keyInfo = concatBytes(
    enc.encode('WebPush: info\0'),
    uaPublicBytes,
    asPublicBytes,
  );
  const ikm = await hkdfExtractAndExpand(authSecret, sharedSecret, keyInfo, 32);

  // Random 16-byte salt
  const salt = crypto.getRandomValues(new Uint8Array(16));

  // Derive CEK (16 bytes) and Nonce (12 bytes) per RFC 8188
  const cek = await hkdfExtractAndExpand(
    salt,
    ikm,
    enc.encode('Content-Encoding: aes128gcm\0'),
    16,
  );
  const nonce = await hkdfExtractAndExpand(
    salt,
    ikm,
    enc.encode('Content-Encoding: nonce\0'),
    12,
  );

  const plaintextBytes = enc.encode(plaintext);
  if (plaintextBytes.length > MAX_PLAINTEXT_BYTES) {
    throw new Error('Push payload exceeds maximum size');
  }

  // Delimiter 0x02 marks final record (RFC 8188)
  const paddedPlaintext = concatBytes(plaintextBytes, new Uint8Array([0x02]));

  const aesKey = await crypto.subtle.importKey(
    'raw',
    cek,
    { name: 'AES-GCM' },
    false,
    ['encrypt'],
  );
  const ciphertext = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv: nonce, tagLength: 128 },
      aesKey,
      paddedPlaintext,
    ),
  );

  // RFC 8188 header: salt (16) || rs (4, uint32 BE = 4096) || idlen (1 = 65) || keyid (65)
  const header = new Uint8Array(16 + 4 + 1 + asPublicBytes.length);
  header.set(salt, 0);
  const view = new DataView(header.buffer);
  view.setUint32(16, 4096, false);
  header[20] = asPublicBytes.length;
  header.set(asPublicBytes, 21);

  return concatBytes(header, ciphertext);
}

/**
 * Signs a VAPID JWT (ES256 / P-256 raw R||S 64-byte signature) using raw base64url keys.
 */
async function createVapidJwt(
  audience: string,
  subject: string,
  vapidPublicKeyB64: string,
  vapidPrivateKeyB64: string,
): Promise<string> {
  const pubBytes = base64UrlToBytes(vapidPublicKeyB64);
  if (pubBytes.length !== 65 || pubBytes[0] !== 0x04) {
    throw new Error('Invalid VAPID_PUBLIC_KEY format (expected 65-byte uncompressed P-256 key)');
  }
  const privBytes = base64UrlToBytes(vapidPrivateKeyB64);
  if (privBytes.length !== 32) {
    throw new Error('Invalid VAPID_PRIVATE_KEY format (expected 32-byte raw P-256 scalar)');
  }

  const x = bytesToBase64Url(pubBytes.slice(1, 33));
  const y = bytesToBase64Url(pubBytes.slice(33, 65));
  const d = bytesToBase64Url(privBytes);

  const signingKey = await crypto.subtle.importKey(
    'jwk',
    { kty: 'EC', crv: 'P-256', x, y, d, ext: false },
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign'],
  );

  const enc = new TextEncoder();
  const headerB64 = bytesToBase64Url(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const exp = Math.floor(Date.now() / 1000) + 12 * 3600;
  const payloadB64 = bytesToBase64Url(
    enc.encode(JSON.stringify({ aud: audience, exp, sub: subject })),
  );

  const unsigned = `${headerB64}.${payloadB64}`;
  const sig = new Uint8Array(
    await crypto.subtle.sign(
      { name: 'ECDSA', hash: 'SHA-256' },
      signingKey,
      enc.encode(unsigned),
    ),
  );

  return `${unsigned}.${bytesToBase64Url(sig)}`;
}

export async function sendWebPush(
  subscription: PushSubscriptionRecord,
  payloadObject: Record<string, unknown>,
  vapidPublicKey: string,
  vapidPrivateKey: string,
  vapidSubject: string,
): Promise<SendPushResult> {
  const endpointUrl = validatePushEndpoint(subscription.endpoint);
  const audience = endpointUrl.origin;

  const [jwt, bodyBytes] = await Promise.all([
    createVapidJwt(audience, vapidSubject, vapidPublicKey, vapidPrivateKey),
    encryptPayloadAes128Gcm(
      JSON.stringify(payloadObject),
      subscription.p256dh,
      subscription.auth,
    ),
  ]);

  const res = await fetch(endpointUrl.toString(), {
    method: 'POST',
    headers: {
      Authorization: `vapid t=${jwt}, k=${vapidPublicKey}`,
      'Content-Encoding': 'aes128gcm',
      'Content-Type': 'application/octet-stream',
      TTL: '3600',
      Urgency: 'normal',
    },
    body: bodyBytes,
  });

  if (res.status >= 200 && res.status < 300) {
    return { ok: true, status: res.status, expired: false };
  }

  const expired = res.status === 404 || res.status === 410;
  const errorText = (await res.text().catch(() => '')).slice(0, 200);
  return {
    ok: false,
    status: res.status,
    expired,
    error: errorText || `Push service returned HTTP ${res.status}`,
  };
}
