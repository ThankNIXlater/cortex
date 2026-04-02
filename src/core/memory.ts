import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';

// Atomic write: write to temp file then rename to destination
// This prevents partial writes from corrupting memory files
function atomicWriteFile(filePath: string, content: string): void {
  const dir = path.dirname(filePath);
  const tmpFile = path.join(dir, `.tmp-${crypto.randomBytes(8).toString('hex')}`);
  try {
    fs.writeFileSync(tmpFile, content, { mode: 0o600 });
    fs.renameSync(tmpFile, filePath);
  } catch (err) {
    // Clean up temp file if rename failed
    try { fs.unlinkSync(tmpFile); } catch { /* ignore */ }
    throw err;
  }
}

export interface MemoryFragment {
  topic: string;
  content: string;
  updatedAt: string;
  importance: number; // 1-10
}

export interface MemoryStore {
  summary: string;
  fragments: MemoryFragment[];
  lastConsolidated: string;
}

export class Memory {
  private memoryDir: string;
  private store: MemoryStore;

  constructor(memoryDir: string) {
    this.memoryDir = memoryDir;
    this.ensureDir();
    this.store = this.load();
  }

  private ensureDir(): void {
    if (!fs.existsSync(this.memoryDir)) {
      fs.mkdirSync(this.memoryDir, { recursive: true });
    }
  }

  private getMemoryFilePath(): string {
    return path.join(this.memoryDir, 'MEMORY.md');
  }

  private getTopicFilePath(topic: string): string {
    const safe = topic.replace(/[^a-z0-9-]/gi, '_').toLowerCase();
    return path.join(this.memoryDir, `${safe}.md`);
  }

  private load(): MemoryStore {
    const store: MemoryStore = {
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
        if (file === 'MEMORY.md' || !file.endsWith('.md')) continue;
        const topic = file.replace('.md', '');
        const content = fs.readFileSync(path.join(this.memoryDir, file), 'utf-8');
        store.fragments.push({
          topic,
          content,
          updatedAt: new Date().toISOString(),
          importance: 5,
        });
      }
    } catch {
      // Dir might be empty or unreadable
    }

    return store;
  }

  getContext(): string {
    const parts: string[] = [];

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

  getFragmentCount(): number {
    return this.store.fragments.length + (this.store.summary ? 1 : 0);
  }

  saveTopic(topic: string, content: string, importance = 5): void {
    // Clamp importance to valid range
    const clampedImportance = Math.max(1, Math.min(10, importance));
    const existing = this.store.fragments.find(f => f.topic === topic);
    if (existing) {
      existing.content = content;
      existing.updatedAt = new Date().toISOString();
      existing.importance = clampedImportance;
    } else {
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

  updateSummary(summary: string): void {
    this.store.summary = summary;
    // Use atomic write to prevent corruption
    atomicWriteFile(this.getMemoryFilePath(), summary);
  }

  // Append to today's session log
  appendSessionLog(entry: string): void {
    const today = new Date().toISOString().slice(0, 10);
    const logPath = path.join(this.memoryDir, `session-${today}.md`);
    const timestamp = new Date().toISOString();
    // appendFileSync is inherently less atomic but acceptable for append-only logs
    fs.appendFileSync(logPath, `\n[${timestamp}]\n${entry}\n`);
  }

  // Extract key facts from a conversation turn for memory
  extractFacts(conversation: Array<{ role: string; content: string }>): string[] {
    const facts: string[] = [];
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
