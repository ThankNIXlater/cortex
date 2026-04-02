import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';
import { Memory } from './memory';
import { Colors, formatDream } from '../utils/format';

// Atomic write helper to prevent corrupt dream state on crash
function atomicWriteFile(filePath: string, content: string): void {
  const dir = path.dirname(filePath);
  const tmpFile = path.join(dir, `.tmp-${crypto.randomBytes(8).toString('hex')}`);
  try {
    fs.writeFileSync(tmpFile, content, { mode: 0o600 });
    fs.renameSync(tmpFile, filePath);
  } catch (err) {
    try { fs.unlinkSync(tmpFile); } catch { /* ignore */ }
    throw err;
  }
}

export interface DreamState {
  lastDream: string;
  dreamCount: number;
  lastSummary: string;
}

export class DreamEngine {
  private memory: Memory;
  private stateFile: string;
  private state: DreamState;

  constructor(memory: Memory, memoryDir: string) {
    this.memory = memory;
    this.stateFile = path.join(memoryDir, 'dream-state.json');
    this.state = this.loadState();
  }

  private loadState(): DreamState {
    if (fs.existsSync(this.stateFile)) {
      try {
        return JSON.parse(fs.readFileSync(this.stateFile, 'utf-8'));
      } catch {
        // Fall through
      }
    }
    return {
      lastDream: new Date(0).toISOString(),
      dreamCount: 0,
      lastSummary: '',
    };
  }

  private saveState(): void {
    atomicWriteFile(this.stateFile, JSON.stringify(this.state, null, 2));
  }

  shouldDream(intervalMinutes: number): boolean {
    const lastDream = new Date(this.state.lastDream).getTime();
    const now = Date.now();
    const elapsed = (now - lastDream) / 1000 / 60;
    return elapsed >= intervalMinutes;
  }

  // Consolidate session logs into memory summary
  // In production this would call the LLM - here we do rule-based consolidation
  async consolidate(sessionLogs: string[]): Promise<string> {
    if (sessionLogs.length === 0) return 'No sessions to consolidate.';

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
  async dream(verbose = false): Promise<void> {
    if (verbose) {
      console.log(formatDream('starting consolidation cycle...'));
    }

    const memoryDir = path.dirname(this.stateFile);
    const sessionLogs: string[] = [];

    try {
      const files = fs.readdirSync(memoryDir)
        .filter(f => f.startsWith('session-') && f.endsWith('.md'))
        .sort()
        .slice(-7); // Last 7 days

      for (const file of files) {
        const content = fs.readFileSync(path.join(memoryDir, file), 'utf-8');
        sessionLogs.push(content);
      }
    } catch {
      // No session logs yet
    }

    const summary = await this.consolidate(sessionLogs);

    if (verbose) {
      const lines = summary.split('\n').length;
      console.log(formatDream(`consolidated ${sessionLogs.length} sessions into ${lines} lines`));
    }
  }

  getStats(): { dreamCount: number; lastDream: string; daysSince: number } {
    const lastDream = new Date(this.state.lastDream);
    const daysSince = Math.floor((Date.now() - lastDream.getTime()) / 1000 / 60 / 60 / 24);
    return {
      dreamCount: this.state.dreamCount,
      lastDream: this.state.lastDream,
      daysSince,
    };
  }
}
