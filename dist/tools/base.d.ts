export interface ToolInput {
    [key: string]: unknown;
}
export interface ToolResult {
    success: boolean;
    output: string;
    error?: string;
}
export interface ToolDefinitionJSON {
    name: string;
    description: string;
    inputSchema: Record<string, unknown>;
}
export declare abstract class BaseTool {
    abstract readonly name: string;
    abstract readonly description: string;
    abstract readonly inputSchema: Record<string, unknown>;
    abstract execute(input: ToolInput): Promise<ToolResult>;
    toDefinition(): ToolDefinitionJSON;
    protected success(output: string): ToolResult;
    protected failure(error: string): ToolResult;
}
//# sourceMappingURL=base.d.ts.map