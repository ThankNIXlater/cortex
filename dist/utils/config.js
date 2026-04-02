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
exports.getCortexDir = getCortexDir;
exports.getConfigPath = getConfigPath;
exports.loadConfig = loadConfig;
exports.saveConfig = saveConfig;
exports.ensureDirs = ensureDirs;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const os = __importStar(require("os"));
const DEFAULT_CONFIG = {
    provider: 'anthropic',
    model: 'claude-opus-4-5',
    maxTokens: 8192,
    temperature: 0.7,
    memoryDir: path.join(os.homedir(), '.cortex', 'memory'),
    pluginsDir: path.join(os.homedir(), '.cortex', 'plugins'),
    dreamInterval: 60,
    sessionPersist: true,
};
function getCortexDir() {
    return path.join(os.homedir(), '.cortex');
}
function getConfigPath() {
    return path.join(getCortexDir(), 'config.json');
}
function loadConfig() {
    const configPath = getConfigPath();
    if (!fs.existsSync(configPath)) {
        return { ...DEFAULT_CONFIG };
    }
    try {
        const raw = fs.readFileSync(configPath, 'utf-8');
        const parsed = JSON.parse(raw);
        return { ...DEFAULT_CONFIG, ...parsed };
    }
    catch {
        return { ...DEFAULT_CONFIG };
    }
}
function saveConfig(config) {
    const cortexDir = getCortexDir();
    if (!fs.existsSync(cortexDir)) {
        // Create with restrictive permissions (owner only)
        fs.mkdirSync(cortexDir, { recursive: true, mode: 0o700 });
    }
    const existing = loadConfig();
    const merged = { ...existing, ...config };
    // Write config with owner-only permissions since it may contain API keys
    fs.writeFileSync(getConfigPath(), JSON.stringify(merged, null, 2), { mode: 0o600 });
}
function ensureDirs(config) {
    const cortexDir = getCortexDir();
    // Main cortex dir: owner-only access
    if (!fs.existsSync(cortexDir)) {
        fs.mkdirSync(cortexDir, { recursive: true, mode: 0o700 });
    }
    const dirs = [
        config.memoryDir,
        config.pluginsDir,
        path.join(cortexDir, 'sessions'),
    ];
    for (const d of dirs) {
        if (!fs.existsSync(d)) {
            fs.mkdirSync(d, { recursive: true, mode: 0o700 });
        }
    }
}
//# sourceMappingURL=config.js.map