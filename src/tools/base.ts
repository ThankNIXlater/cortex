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

export abstract class BaseTool {
  abstract readonly name: string;
  abstract readonly description: string;
  abstract readonly inputSchema: Record<string, unknown>;

  abstract execute(input: ToolInput): Promise<ToolResult>;

  toDefinition(): ToolDefinitionJSON {
    return {
      name: this.name,
      description: this.description,
      inputSchema: this.inputSchema,
    };
  }

  protected success(output: string): ToolResult {
    return { success: true, output };
  }

  protected failure(error: string): ToolResult {
    return { success: false, output: '', error };
  }
}
