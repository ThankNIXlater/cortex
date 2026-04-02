import { BaseTool, ToolInput, ToolResult } from './base';
export declare class BashTool extends BaseTool {
    readonly name = "bash";
    readonly description = "Execute a shell command and return the output. Use for running scripts, checking system state, installing packages, etc.";
    readonly inputSchema: {
        type: string;
        properties: {
            command: {
                type: string;
                description: string;
            };
            timeout: {
                type: string;
                description: string;
            };
            cwd: {
                type: string;
                description: string;
            };
        };
        required: string[];
    };
    execute(input: ToolInput): Promise<ToolResult>;
}
//# sourceMappingURL=bash.d.ts.map