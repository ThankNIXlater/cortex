"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.getIdentityPath = getIdentityPath;
exports.loadOrCreateIdentity = loadOrCreateIdentity;
exports.signMessage = signMessage;
exports.verifyMessage = verifyMessage;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const crypto = __importStar(require("crypto"));
const config_1 = require("../utils/config");
const IDENTITY_FILE = 'identity.json';
function getIdentityPath() {
    return path.join((0, config_1.getCortexDir)(), IDENTITY_FILE);
}
function generateFingerprint(publicKey) {
    const hash = crypto.createHash('sha256').update(publicKey).digest('hex');
    // Format as human-readable fingerprint: XX:XX:XX:XX
    const chunks = hash.match(/.{1,4}/g) ?? [];
    return chunks.slice(0, 8).join(':');
}
function loadOrCreateIdentity() {
    const identityPath = getIdentityPath();
    if (fs.existsSync(identityPath)) {
        try {
            const raw = fs.readFileSync(identityPath, 'utf-8');
            const stored = JSON.parse(raw);
            // Return public portion only
            const { privateKey: _priv, ...pub } = stored;
            void _priv;
            return pub;
        }
        catch {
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
    const stored = {
        id,
        publicKey,
        privateKey,
        createdAt: new Date().toISOString(),
        fingerprint,
        name: 'cortex-agent',
        version: '0.1.0',
    };
    const cortexDir = (0, config_1.getCortexDir)();
    if (!fs.existsSync(cortexDir)) {
        fs.mkdirSync(cortexDir, { recursive: true });
    }
    fs.writeFileSync(identityPath, JSON.stringify(stored, null, 2), { mode: 0o600 });
    const { privateKey: _priv, ...pub } = stored;
    void _priv;
    return pub;
}
function signMessage(message) {
    const identityPath = getIdentityPath();
    if (!fs.existsSync(identityPath))
        return null;
    try {
        const raw = fs.readFileSync(identityPath, 'utf-8');
        const stored = JSON.parse(raw);
        // Ed25519 signs the raw message directly (no separate hash algorithm needed)
        // Use 'sha512' as the digest algorithm which is correct for Ed25519 in Node.js crypto
        const sign = crypto.createSign('sha512');
        sign.update(message);
        sign.end();
        return sign.sign(stored.privateKey, 'base64');
    }
    catch {
        return null;
    }
}
function verifyMessage(message, signature, publicKey) {
    try {
        // Ed25519 verification uses sha512 to match signing
        const verify = crypto.createVerify('sha512');
        verify.update(message);
        verify.end();
        return verify.verify(publicKey, signature, 'base64');
    }
    catch {
        return false;
    }
}
//# sourceMappingURL=identity.js.map