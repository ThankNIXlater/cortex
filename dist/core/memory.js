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
exports.Memory = void 0;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const crypto = __importStar(require("crypto"));
// Atomic write: write to temp file then rename to destination
// This prevents partial writes from corrupting memory files
function atomicWriteFile(filePath, content) {
    const dir = path.dirname(filePath);
    const tmpFile = path.join(dir, `.tmp-${crypto.randomBytes(8).toString('hex')}`);
    try {
        fs.writeFileSync(tmpFile, content, { mode: 0o600 });
        fs.renameSync(tmpFile, filePath);
    }
    catch (err) {
        // Clean up temp file if rename failed
        try {
            fs.unlinkSync(tmpFile);
        }
        catch { /* ignore */ }
        throw err;
    }
}
class Memory {
    memoryDir;
    store;
    constructor(memoryDir) {
        this.memoryDir = memoryDir;
        this.ensureDir();
        this.store = this.load();
    }
    ensureDir() {
        if (!fs.existsSync(this.memoryDir)) {
            fs.mkdirSync(this.memoryDir, { recursive: true });
        }
    }
    getMemoryFilePath() {
        return path.join(this.memoryDir, 'MEMORY.md');
    }
    getTopicFilePath(topic) {
        const safe = topic.replace(/[^a-z0-9-]/gi, '_').toLowerCase();
        return path.join(this.memoryDir, `${safe}.md`);
    }
    load() {
        const store = {
            summary: '',
            fragments: [],
            lastConsolidated: new Date().toISOString(),
        };
        // Load main MEMORY.md
        const mainPath = this.getMemoryFilePath();
        if (fs.existsSync(mainPath)) {
            store.summary = fs.readFileSync(mainPath, 'utf-8');
        }
        // Load topic files
        try {
            const files = fs.readdirSync(this.memoryDir);
            for (const file of files) {
                if (file === 'MEMORY.md' || !file.endsWith('.md'))
                    continue;
                const topic = file.replace('.md', '');
                const content = fs.readFileSync(path.join(this.memoryDir, file), 'utf-8');
                store.fragments.push({
                    topic,
                    content,
                    updatedAt: new Date().toISOString(),
                    importance: 5,
                });
            }
        }
        catch {
            // Dir might be empty or unreadable
        }
        return store;
    }
    getContext() {
        const parts = [];
        if (this.store.summary) {
            parts.push(`## Long-term Memory\n${this.store.summary}`);
        }
        if (this.store.fragments.length > 0) {
            const topFragments = this.store.fragments
                .sort((a, b) => b.importance - a.importance)
                .slice(0, 5);
            parts.push('## Topic Memory');
            for (const f of topFragments) {
                parts.push(`### ${f.topic}\n${f.content}`);
            }
        }
        return parts.join('\n\n');
    }
    getFragmentCount() {
        return this.store.fragments.length + (this.store.summary ? 1 : 0);
    }
    saveTopic(topic, content, importance = 5) {
        // Clamp importance to valid range
        const clampedImportance = Math.max(1, Math.min(10, importance));
        const existing = this.store.fragments.find(f => f.topic === topic);
        if (existing) {
            existing.content = content;
            existing.updatedAt = new Date().toISOString();
            existing.importance = clampedImportance;
        }
        else {
            this.store.fragments.push({
                topic,
                content,
                updatedAt: new Date().toISOString(),
                importance: clampedImportance,
            });
        }
        // Use atomic write to prevent corruption
        atomicWriteFile(this.getTopicFilePath(topic), content);
    }
    updateSummary(summary) {
        this.store.summary = summary;
        // Use atomic write to prevent corruption
        atomicWriteFile(this.getMemoryFilePath(), summary);
    }
    // Append to today's session log
    appendSessionLog(entry) {
        const today = new Date().toISOString().slice(0, 10);
        const logPath = path.join(this.memoryDir, `session-${today}.md`);
        const timestamp = new Date().toISOString();
        // appendFileSync is inherently less atomic but acceptable for append-only logs
        fs.appendFileSync(logPath, `\n[${timestamp}]\n${entry}\n`);
    }
    // Extract key facts from a conversation turn for memory
    extractFacts(conversation) {
        const facts = [];
        for (const msg of conversation) {
            if (msg.role === 'assistant' && msg.content.length > 100) {
                // Simple heuristic: long assistant messages often contain useful info
                const lines = msg.content.split('\n').filter(l => l.trim().length > 20);
                facts.push(...lines.slice(0, 3));
            }
        }
        return facts.slice(0, 10);
    }
}
exports.Memory = Memory;
//# sourceMappingURL=memory.js.map