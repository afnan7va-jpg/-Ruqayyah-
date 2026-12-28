/**
 * Pure Web Crypto Firebase ID Token (RS256) verifier for Cloudflare Workers.
 * Never trusts any UID supplied in request body/query — always derives uid from
 * the cryptographically verified `sub` claim signed by Google's securetoken keys.
 */

const FIREBASE_JWK_URL =
  'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';

interface JwkKey extends JsonWebKey {
  kid?: string;
  alg?: string;
  use?: string;
}

interface JwkResponse {
  keys: JwkKey[];
}

interface CachedKeys {
  keys: Map<string, CryptoKey>;
  expiresAt: number;
}

let cachedKeys: CachedKeys | null = null;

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

function decodeJwtPart<T>(part: string): T {
  const bytes = base64UrlToBytes(part);
  return JSON.parse(new TextDecoder().decode(bytes)) as T;
}

async function getGooglePublicKey(kid: string): Promise<CryptoKey | null> {
  const now = Date.now();
  if (cachedKeys && cachedKeys.expiresAt > now) {
    const hit = cachedKeys.keys.get(kid);
    if (hit) return hit;
  }

  const res = await fetch(FIREBASE_JWK_URL);
  if (!res.ok) {
    throw new Error('Failed to fetch Firebase public keys');
  }

  const cacheControl = res.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeSec = maxAgeMatch ? Math.max(60, Math.min(21600, parseInt(maxAgeMatch[1], 10))) : 3600;

  const data = (await res.json()) as JwkResponse;
  const keyMap = new Map<string, CryptoKey>();

  for (const jwk of data.keys || []) {
    if (!jwk.kid || jwk.kty !== 'RSA') continue;
    const cryptoKey = await crypto.subtle.importKey(
      'jwk',
      jwk,
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['verify'],
    );
    keyMap.set(jwk.kid, cryptoKey);
  }

  cachedKeys = {
    keys: keyMap,
    expiresAt: now + maxAgeSec * 1000,
  };

  return keyMap.get(kid) || null;
}

export interface VerifiedFirebaseUser {
  uid: string;
  emailVerified: boolean;
}

export async function verifyFirebaseIdToken(
  authHeader: string | null,
  projectId: string,
): Promise<VerifiedFirebaseUser> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new Error('Missing Authorization Bearer token');
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const parts = token.split('.');
  if (parts.length !== 3) {
    throw new Error('Malformed JWT');
  }

  const [headerB64, payloadB64, sigB64] = parts;
  const header = decodeJwtPart<{ alg?: string; kid?: string }>(headerB64);
  if (header.alg !== 'RS256' || !header.kid) {
    throw new Error('Invalid JWT header');
  }

  const publicKey = await getGooglePublicKey(header.kid);
  if (!publicKey) {
    throw new Error('Unknown signing key');
  }

  const signedBytes = new TextEncoder().encode(`${headerB64}.${payloadB64}`);
  const sigBytes = base64UrlToBytes(sigB64);
  const isValid = await crypto.subtle.verify(
    'RSASSA-PKCS1-v1_5',
    publicKey,
    sigBytes,
    signedBytes,
  );
  if (!isValid) {
    throw new Error('Invalid token signature');
  }

  const payload = decodeJwtPart<{
    aud?: string;
    iss?: string;
    sub?: string;
    exp?: number;
    iat?: number;
    auth_time?: number;
    email_verified?: boolean;
  }>(payloadB64);

  const nowSec = Math.floor(Date.now() / 1000);
  const expectedIss = `https://securetoken.google.com/${projectId}`;

  if (payload.aud !== projectId) throw new Error('Invalid token audience');
  if (payload.iss !== expectedIss) throw new Error('Invalid token issuer');
  if (!payload.sub || typeof payload.sub !== 'string' || payload.sub.length > 128) {
    throw new Error('Invalid token subject');
  }
  if (typeof payload.exp !== 'number' || payload.exp <= nowSec) {
    throw new Error('Token expired');
  }
  if (typeof payload.iat !== 'number' || payload.iat > nowSec + 300) {
    throw new Error('Invalid token issued-at');
  }
  if (typeof payload.auth_time === 'number' && payload.auth_time > nowSec + 300) {
    throw new Error('Invalid auth_time');
  }

  return {
    uid: payload.sub,
    emailVerified: payload.email_verified === true,
  };
}
