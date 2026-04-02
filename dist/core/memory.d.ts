export interface MemoryFragment {
    topic: string;
    content: string;
    updatedAt: string;
    importance: number;
}
export interface MemoryStore {
    summary: string;
    fragments: MemoryFragment[];
    lastConsolidated: string;
}
export declare class Memory {
    private memoryDir;
    private store;
    constructor(memoryDir: string);
    private ensureDir;
    private getMemoryFilePath;
    private getTopicFilePath;
    private load;
    getContext(): string;
    getFragmentCount(): number;
    saveTopic(topic: string, content: string, importance?: number): void;
    updateSummary(summary: string): void;
    appendSessionLog(entry: string): void;
    extractFacts(conversation: Array<{
        role: string;
        content: string;
    }>): string[];
}
//# sourceMappingURL=memory.d.ts.map