import { Memory } from './memory';
export interface DreamState {
    lastDream: string;
    dreamCount: number;
    lastSummary: string;
}
export declare class DreamEngine {
    private memory;
    private stateFile;
    private state;
    constructor(memory: Memory, memoryDir: string);
    private loadState;
    private saveState;
    shouldDream(intervalMinutes: number): boolean;
    consolidate(sessionLogs: string[]): Promise<string>;
    dream(verbose?: boolean): Promise<void>;
    getStats(): {
        dreamCount: number;
        lastDream: string;
        daysSince: number;
    };
}
//# sourceMappingURL=dream.d.ts.map