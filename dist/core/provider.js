"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.OllamaProvider = exports.OpenAIProvider = exports.AnthropicProvider = exports.BaseProvider = void 0;
exports.createProvider = createProvider;
const sdk_1 = __importDefault(require("@anthropic-ai/sdk"));
const openai_1 = __importDefault(require("openai"));
class BaseProvider {
    options;
    constructor(options) {
        this.options = options;
    }
}
exports.BaseProvider = BaseProvider;
// ---- Anthropic Provider ----
class AnthropicProvider extends BaseProvider {
    client;
    constructor(options) {
        super(options);
        this.client = new sdk_1.default({
            apiKey: options.apiKey ?? process.env.ANTHROPIC_API_KEY,
        });
    }
    supportsTools() {
        return true;
    }
    async complete(messages, tools, systemPrompt) {
        const anthropicMessages = messages
            .filter(m => m.role !== 'system')
            .map(m => ({ role: m.role, content: m.content }));
        const anthropicTools = tools?.map(t => ({
            name: t.name,
            description: t.description,
            input_schema: {
                type: 'object',
                ...t.inputSchema,
            },
        }));
        const response = await this.client.messages.create({
            model: this.options.model,
            max_tokens: this.options.maxTokens ?? 8192,
            system: systemPrompt,
            messages: anthropicMessages,
            tools: anthropicTools,
        });
        const textContent = response.content
            .filter((b) => b.type === 'text')
            .map(b => b.text)
            .join('');
        const toolCalls = response.content
            .filter((b) => b.type === 'tool_use')
            .map(b => ({
            id: b.id,
            name: b.name,
            input: b.input,
        }));
        return {
            content: textContent,
            toolCalls,
            stopReason: response.stop_reason ?? 'end_turn',
            usage: {
                inputTokens: response.usage.input_tokens,
                outputTokens: response.usage.output_tokens,
            },
        };
    }
}
exports.AnthropicProvider = AnthropicProvider;
// ---- OpenAI Provider ----
class OpenAIProvider extends BaseProvider {
    client;
    constructor(options) {
        super(options);
        this.client = new openai_1.default({
            apiKey: options.apiKey ?? process.env.OPENAI_API_KEY,
            baseURL: options.baseUrl,
        });
    }
    supportsTools() {
        return true;
    }
    async complete(messages, tools, systemPrompt) {
        const allMessages = [];
        if (systemPrompt) {
            allMessages.push({ role: 'system', content: systemPrompt });
        }
        for (const m of messages) {
            if (m.role === 'system')
                continue;
            allMessages.push({ role: m.role, content: m.content });
        }
        const openAITools = tools?.map(t => ({
            type: 'function',
            function: {
                name: t.name,
                description: t.description,
                parameters: t.inputSchema,
            },
        }));
        const response = await this.client.chat.completions.create({
            model: this.options.model,
            max_tokens: this.options.maxTokens ?? 8192,
            temperature: this.options.temperature ?? 0.7,
            messages: allMessages,
            tools: openAITools,
        });
        const choice = response.choices?.[0];
        if (!choice) {
            return { content: '', toolCalls: [], stopReason: 'stop', usage: { inputTokens: 0, outputTokens: 0 } };
        }
        const content = choice.message.content ?? '';
        const toolCalls = (choice.message.tool_calls ?? []).map(tc => {
            let parsedInput = {};
            try {
                parsedInput = JSON.parse(tc.function.arguments);
            }
            catch {
                // Malformed arguments - use empty object, log warning
                console.warn(`[provider] failed to parse tool call arguments for ${tc.function.name}`);
            }
            return {
                id: tc.id,
                name: tc.function.name,
                input: parsedInput,
            };
        });
        return {
            content,
            toolCalls,
            stopReason: choice.finish_reason ?? 'stop',
            usage: {
                inputTokens: response.usage?.prompt_tokens ?? 0,
                outputTokens: response.usage?.completion_tokens ?? 0,
            },
        };
    }
}
exports.OpenAIProvider = OpenAIProvider;
// ---- Ollama Provider (OpenAI-compatible) ----
class OllamaProvider extends OpenAIProvider {
    constructor(options) {
        super({
            ...options,
            apiKey: 'ollama',
            baseUrl: options.baseUrl ?? 'http://localhost:11434/v1',
        });
    }
}
exports.OllamaProvider = OllamaProvider;
// ---- Factory ----
function createProvider(options) {
    switch (options.provider.toLowerCase()) {
        case 'anthropic':
            return new AnthropicProvider(options);
        case 'openai':
            return new OpenAIProvider(options);
        case 'ollama':
            return new OllamaProvider(options);
        case 'openai-compatible':
            return new OpenAIProvider(options);
        default:
            throw new Error(`Unknown provider: ${options.provider}. Supported: anthropic, openai, ollama, openai-compatible`);
    }
}
//# sourceMappingURL=provider.js.map