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
exports.DreamEngine = void 0;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const crypto = __importStar(require("crypto"));
const format_1 = require("../utils/format");
// Atomic write helper to prevent corrupt dream state on crash
function atomicWriteFile(filePath, content) {
    const dir = path.dirname(filePath);
    const tmpFile = path.join(dir, `.tmp-${crypto.randomBytes(8).toString('hex')}`);
    try {
        fs.writeFileSync(tmpFile, content, { mode: 0o600 });
        fs.renameSync(tmpFile, filePath);
    }
    catch (err) {
        try {
            fs.unlinkSync(tmpFile);
        }
        catch { /* ignore */ }
        throw err;
    }
}
class DreamEngine {
    memory;
    stateFile;
    state;
    constructor(memory, memoryDir) {
        this.memory = memory;
        this.stateFile = path.join(memoryDir, 'dream-state.json');
        this.state = this.loadState();
    }
    loadState() {
        if (fs.existsSync(this.stateFile)) {
            try {
                return JSON.parse(fs.readFileSync(this.stateFile, 'utf-8'));
            }
            catch {
                // Fall through
            }
        }
        return {
            lastDream: new Date(0).toISOString(),
            dreamCount: 0,
            lastSummary: '',
        };
    }
    saveState() {
        atomicWriteFile(this.stateFile, JSON.stringify(this.state, null, 2));
    }
    shouldDream(intervalMinutes) {
        const lastDream = new Date(this.state.lastDream).getTime();
        const now = Date.now();
        const elapsed = (now - lastDream) / 1000 / 60;
        return elapsed >= intervalMinutes;
    }
    // Consolidate session logs into memory summary
    // In production this would call the LLM - here we do rule-based consolidation
    async consolidate(sessionLogs) {
        if (sessionLogs.length === 0)
            return 'No sessions to consolidate.';
        const combined = sessionLogs.join('\n\n');
        const lineCount = combined.split('\n').length;
        // Extract key patterns without LLM (lightweight consolidation)
        const keyLines = combined
            .split('\n')
            .filter(l => l.trim().length > 30)
            .filter(l => !l.startsWith('[') || l.includes('assistant'))
            .slice(0, 20);
        const summary = [
            `## Dream Consolidation - ${new Date().toISOString().slice(0, 10)}`,
            `Processed ${lineCount} lines from ${sessionLogs.length} session(s).`,
            '',
            '### Key Observations',
            ...keyLines.map(l => `- ${l.trim().slice(0, 120)}`),
        ].join('\n');
        this.memory.updateSummary(summary);
        this.state.lastDream = new Date().toISOString();
        this.state.dreamCount += 1;
        this.state.lastSummary = summary;
        this.saveState();
        return summary;
    }
    // Full dream cycle: gather recent logs, consolidate, update memory
    async dream(verbose = false) {
        if (verbose) {
            console.log((0, format_1.formatDream)('starting consolidation cycle...'));
        }
        const memoryDir = path.dirname(this.stateFile);
        const sessionLogs = [];
        try {
            const files = fs.readdirSync(memoryDir)
                .filter(f => f.startsWith('session-') && f.endsWith('.md'))
                .sort()
                .slice(-7); // Last 7 days
            for (const file of files) {
                const content = fs.readFileSync(path.join(memoryDir, file), 'utf-8');
                sessionLogs.push(content);
            }
        }
        catch {
            // No session logs yet
        }
        const summary = await this.consolidate(sessionLogs);
        if (verbose) {
            const lines = summary.split('\n').length;
            console.log((0, format_1.formatDream)(`consolidated ${sessionLogs.length} sessions into ${lines} lines`));
        }
    }
    getStats() {
        const lastDream = new Date(this.state.lastDream);
        const daysSince = Math.floor((Date.now() - lastDream.getTime()) / 1000 / 60 / 60 / 24);
        return {
            dreamCount: this.state.dreamCount,
            lastDream: this.state.lastDream,
            daysSince,
        };
    }
}
exports.DreamEngine = DreamEngine;
//# sourceMappingURL=dream.js.map