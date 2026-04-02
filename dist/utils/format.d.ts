import chalk from 'chalk';
export declare const Colors: {
    user: chalk.Chalk;
    agent: chalk.Chalk;
    tool: chalk.Chalk;
    error: chalk.Chalk;
    dim: chalk.Chalk;
    bold: chalk.Chalk;
    identity: chalk.Chalk;
    memory: chalk.Chalk;
    dream: chalk.Chalk;
    success: chalk.Chalk;
    warning: chalk.Chalk;
};
export declare function banner(): string;
export declare function formatToolCall(name: string, input: Record<string, unknown>): string;
export declare function formatToolResult(name: string, result: string, isError: boolean): string;
export declare function formatMemoryLoad(count: number): string;
export declare function formatIdentity(fingerprint: string): string;
export declare function formatDream(summary: string): string;
export declare function formatAgentSpawn(id: string, task: string): string;
export declare function promptLine(model: string): string;
export declare function thinkingIndicator(): string;
//# sourceMappingURL=format.d.ts.map