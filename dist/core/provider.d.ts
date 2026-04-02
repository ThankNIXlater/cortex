export interface Message {
    role: 'user' | 'assistant' | 'system';
    content: string;
}
export interface ToolDefinition {
    name: string;
    description: string;
    inputSchema: Record<string, unknown>;
}
export interface ToolCall {
    id: string;
    name: string;
    input: Record<string, unknown>;
}
export interface CompletionResponse {
    content: string;
    toolCalls: ToolCall[];
    stopReason: string;
    usage: {
        inputTokens: number;
        outputTokens: number;
    };
}
export interface ProviderOptions {
    provider: string;
    model: string;
    apiKey?: string;
    baseUrl?: string;
    maxTokens?: number;
    temperature?: number;
}
export declare abstract class BaseProvider {
    protected options: ProviderOptions;
    constructor(options: ProviderOptions);
    abstract complete(messages: Message[], tools?: ToolDefinition[], systemPrompt?: string): Promise<CompletionResponse>;
    abstract supportsTools(): boolean;
}
export declare class AnthropicProvider extends BaseProvider {
    private client;
    constructor(options: ProviderOptions);
    supportsTools(): boolean;
    complete(messages: Message[], tools?: ToolDefinition[], systemPrompt?: string): Promise<CompletionResponse>;
}
export declare class OpenAIProvider extends BaseProvider {
    private client;
    constructor(options: ProviderOptions);
    supportsTools(): boolean;
    complete(messages: Message[], tools?: ToolDefinition[], systemPrompt?: string): Promise<CompletionResponse>;
}
export declare class OllamaProvider extends OpenAIProvider {
    constructor(options: ProviderOptions);
}
export declare function createProvider(options: ProviderOptions): BaseProvider;
//# sourceMappingURL=provider.d.ts.map