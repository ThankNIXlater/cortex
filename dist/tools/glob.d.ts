import { BaseTool, ToolInput, ToolResult } from './base';
export declare class GlobTool extends BaseTool {
    readonly name = "glob";
    readonly description = "Find files matching a glob pattern. Returns a list of matching file paths.";
    readonly inputSchema: {
        type: string;
        properties: {
            pattern: {
                type: string;
                description: string;
            };
            cwd: {
                type: string;
                description: string;
            };
            ignore: {
                type: string;
                items: {
                    type: string;
                };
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
//# sourceMappingURL=glob.d.ts.map