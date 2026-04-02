import { BaseTool, ToolInput, ToolResult } from './base';
export declare class WebSearchTool extends BaseTool {
    readonly name = "web_search";
    readonly description = "Search the web using DuckDuckGo instant answers API. Returns search results with titles, URLs, and snippets.";
    readonly inputSchema: {
        type: string;
        properties: {
            query: {
                type: string;
                description: string;
            };
            count: {
                type: string;
                description: string;
            };
        };
        required: string[];
    };
    execute(input: ToolInput): Promise<ToolResult>;
}
//# sourceMappingURL=webSearch.d.ts.map