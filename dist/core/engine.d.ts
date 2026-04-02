import { BaseProvider, Message, ToolDefinition } from './provider';
import { Memory } from './memory';
import { AgentIdentity } from './identity';
import { BaseTool } from '../tools/base';
export interface EngineOptions {
    provider: BaseProvider;
    memory: Memory;
    identity: AgentIdentity;
    tools: BaseTool[];
    systemPrompt?: string;
    verbose?: boolean;
    maxIterations?: number;
}
export interface TurnResult {
    response: string;
    toolsUsed: string[];
    iterations: number;
    tokenUsage: {
        input: number;
        output: number;
    };
}
export declare class Engine {
    private provider;
    private memory;
    private identity;
    private tools;
    private conversation;
    private systemPrompt;
    private verbose;
    private maxIterations;
    constructor(options: EngineOptions);
    private buildSystemPrompt;
    getToolDefinitions(): ToolDefinition[];
    resetConversation(): void;
    getConversation(): Message[];
    process(userMessage: string): Promise<TurnResult>;
}
//# sourceMappingURL=engine.d.ts.map