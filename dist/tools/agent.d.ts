import { BaseTool, ToolInput, ToolResult } from './base';
export declare class AgentTool extends BaseTool {
    readonly name = "spawn_agent";
    readonly description = "Spawn a sub-agent to handle a specific task in parallel. The sub-agent runs in a separate process and returns its output when complete.";
    readonly inputSchema: {
        type: string;
        properties: {
            task: {
                type: string;
                description: string;
            };
            context: {
                type: string;
                description: string;
            };
            timeout: {
                type: string;
                description: string;
            };
        };
        required: string[];
    };
    execute(input: ToolInput): Promise<ToolResult>;
}
//# sourceMappingURL=agent.d.ts.map