import { BaseTool, ToolInput, ToolResult } from './base';
export declare class FileWriteTool extends BaseTool {
    readonly name = "file_write";
    readonly description = "Write content to a file. Creates parent directories if needed. Overwrites existing files. Files must be within the home directory, /tmp, or current working directory.";
    readonly inputSchema: {
        type: string;
        properties: {
            path: {
                type: string;
                description: string;
            };
            content: {
                type: string;
                description: string;
            };
            append: {
                type: string;
                description: string;
            };
        };
        required: string[];
    };
    execute(input: ToolInput): Promise<ToolResult>;
}
//# sourceMappingURL=fileWrite.d.ts.map