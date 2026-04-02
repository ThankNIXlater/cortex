import { BaseTool, ToolInput, ToolResult } from './base';
export declare class WebFetchTool extends BaseTool {
    readonly name = "web_fetch";
    readonly description = "Fetch and extract readable text content from a URL. Strips HTML tags and returns plain text. Only public internet URLs are allowed.";
    readonly inputSchema: {
        type: string;
        properties: {
            url: {
                type: string;
                description: string;
            };
            maxChars: {
                type: string;
                description: string;
            };
        };
        required: string[];
    };
    execute(input: ToolInput): Promise<ToolResult>;
}
//# sourceMappingURL=webFetch.d.ts.map