import { BaseTool, ToolInput, ToolResult } from './base';
export declare function isPathAllowed(filePath: string): boolean;
export declare class FileReadTool extends BaseTool {
    readonly name = "file_read";
    readonly description = "Read the contents of a file. Supports optional line offset and limit for large files. Files must be within the home directory, /tmp, or current working directory.";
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