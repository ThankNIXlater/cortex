import Anthropic from '@anthropic-ai/sdk';
import OpenAI from 'openai';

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
  usage: { inputTokens: number; outputTokens: number };
}

export interface ProviderOptions {
  provider: string;
  model: string;
  apiKey?: string;
  baseUrl?: string;
  maxTokens?: number;
  temperature?: number;
}

export abstract class BaseProvider {
  protected options: ProviderOptions;

  constructor(options: ProviderOptions) {
    this.options = options;
  }

  abstract complete(
    messages: Message[],
    tools?: ToolDefinition[],
    systemPrompt?: string
  ): Promise<CompletionResponse>;

  abstract supportsTools(): boolean;
}

// ---- Anthropic Provider ----

export class AnthropicProvider extends BaseProvider {
  private client: Anthropic;

  constructor(options: ProviderOptions) {
    super(options);
    this.client = new Anthropic({
      apiKey: options.apiKey ?? process.env.ANTHROPIC_API_KEY,
    });
  }

  supportsTools(): boolean {
    return true;
  }

  async complete(
    messages: Message[],
    tools?: ToolDefinition[],
    systemPrompt?: string
  ): Promise<CompletionResponse> {
    const anthropicMessages = messages
      .filter(m => m.role !== 'system')
      .map(m => ({ role: m.role as 'user' | 'assistant', content: m.content }));

    const anthropicTools: Anthropic.Tool[] | undefined = tools?.map(t => ({
      name: t.name,
      description: t.description,
      input_schema: {
        type: 'object' as const,
        ...(t.inputSchema as { properties?: Record<string, unknown>; required?: string[] }),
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
      .filter((b): b is Anthropic.TextBlock => b.type === 'text')
      .map(b => b.text)
      .join('');

    const toolCalls: ToolCall[] = response.content
      .filter((b): b is Anthropic.ToolUseBlock => b.type === 'tool_use')
      .map(b => ({
        id: b.id,
        name: b.name,
        input: b.input as Record<string, unknown>,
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

// ---- OpenAI Provider ----

export class OpenAIProvider extends BaseProvider {
  private client: OpenAI;

  constructor(options: ProviderOptions) {
    super(options);
    this.client = new OpenAI({
      apiKey: options.apiKey ?? process.env.OPENAI_API_KEY,
      baseURL: options.baseUrl,
    });
  }

  supportsTools(): boolean {
    return true;
  }

  async complete(
    messages: Message[],
    tools?: ToolDefinition[],
    systemPrompt?: string
  ): Promise<CompletionResponse> {
    const allMessages: OpenAI.Chat.ChatCompletionMessageParam[] = [];

    if (systemPrompt) {
      allMessages.push({ role: 'system', content: systemPrompt });
    }

    for (const m of messages) {
      if (m.role === 'system') continue;
      allMessages.push({ role: m.role, content: m.content });
    }

    const openAITools: OpenAI.Chat.ChatCompletionTool[] | undefined = tools?.map(t => ({
      type: 'function' as const,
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
    const toolCalls: ToolCall[] = (choice.message.tool_calls ?? []).map(tc => {
      let parsedInput: Record<string, unknown> = {};
      try {
        parsedInput = JSON.parse(tc.function.arguments) as Record<string, unknown>;
      } catch {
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

// ---- Ollama Provider (OpenAI-compatible) ----

export class OllamaProvider extends OpenAIProvider {
  constructor(options: ProviderOptions) {
    super({
      ...options,
      apiKey: 'ollama',
      baseUrl: options.baseUrl ?? 'http://localhost:11434/v1',
    });
  }
}

// ---- Factory ----

export function createProvider(options: ProviderOptions): BaseProvider {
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
