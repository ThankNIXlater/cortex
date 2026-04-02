import { BaseTool, ToolInput, ToolResult } from './base';
export declare class FileReadTool extends BaseTool {
    readonly name = "file_read";
    readonly description = "Read the contents of a file. Supports optional line offset and limit for large files.";
    readonly inputSchema: {
        type: string;
        properties: {
            path: {
                type: string;
                description: string;
            };
            offset: {
                type: string;
                description: string;
            };
            limit: {
                type: string;
                description: string;
            };
        };
        required: string[];
    };
    execute(input: ToolInput): Promise<ToolResult>;
}
//# sourceMappingURL=fileRead.d.ts.map