import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';
import { getCortexDir } from '../utils/config';

export interface AgentIdentity {
  id: string;
  publicKey: string;
  createdAt: string;
  fingerprint: string;
  name: string;
  version: string;
}

interface StoredIdentity extends AgentIdentity {
  privateKey: string;
}

const IDENTITY_FILE = 'identity.json';

export function getIdentityPath(): string {
  return path.join(getCortexDir(), IDENTITY_FILE);
}

function generateFingerprint(publicKey: string): string {
  const hash = crypto.createHash('sha256').update(publicKey).digest('hex');
  // Format as human-readable fingerprint: XX:XX:XX:XX
  const chunks = hash.match(/.{1,4}/g) ?? [];
  return chunks.slice(0, 8).join(':');
}

export function loadOrCreateIdentity(): AgentIdentity {
  const identityPath = getIdentityPath();

  if (fs.existsSync(identityPath)) {
    try {
      const raw = fs.readFileSync(identityPath, 'utf-8');
      const stored: StoredIdentity = JSON.parse(raw);
      // Return public portion only
      const { privateKey: _priv, ...pub } = stored;
      void _priv;
      return pub;
    } catch {
      // Fall through to create new
    }
  }

  // Generate Ed25519 keypair
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519', {
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });

  const id = crypto.randomUUID();
  const fingerprint = generateFingerprint(publicKey);

  const stored: StoredIdentity = {
    id,
    publicKey,
    privateKey,
    createdAt: new Date().toISOString(),
    fingerprint,
    name: 'cortex-agent',
    version: '0.1.0',
  };

  const cortexDir = getCortexDir();
  if (!fs.existsSync(cortexDir)) {
    fs.mkdirSync(cortexDir, { recursive: true });
  }

  fs.writeFileSync(identityPath, JSON.stringify(stored, null, 2), { mode: 0o600 });

  const { privateKey: _priv, ...pub } = stored;
  void _priv;
  return pub;
}

export function signMessage(message: string): string | null {
  const identityPath = getIdentityPath();
  if (!fs.existsSync(identityPath)) return null;

  try {
    const raw = fs.readFileSync(identityPath, 'utf-8');
    const stored: StoredIdentity = JSON.parse(raw);
    const sign = crypto.createSign('SHA256');
    sign.update(message);
    sign.end();
    return sign.sign(stored.privateKey, 'base64');
  } catch {
    return null;
  }
}

export function verifyMessage(message: string, signature: string, publicKey: string): boolean {
  try {
    const verify = crypto.createVerify('SHA256');
    verify.update(message);
    verify.end();
    return verify.verify(publicKey, signature, 'base64');
  } catch {
    return false;
  }
}
