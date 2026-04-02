import { BaseTool, ToolInput, ToolResult } from './base';
export declare class GrepTool extends BaseTool {
    readonly name = "grep";
    readonly description = "Search for a pattern in files using grep. Returns matching lines with file names and line numbers.";
    readonly inputSchema: {
        type: string;
        properties: {
            pattern: {
                type: string;
                description: string;
            };
            path: {
                type: string;
                description: string;
            };
            recursive: {
                type: string;
                description: string;
            };
            ignoreCase: {
                type: string;
                description: string;
            };
            include: {
                type: string;
                description: string;
            };
            maxResults: {
                type: string;
                description: string;
            };
        };
        required: string[];
    };
    execute(input: ToolInput): Promise<ToolResult>;
}
//# sourceMappingURL=grep.d.ts.map