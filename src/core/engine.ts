import { BaseProvider, Message, ToolDefinition } from './provider';
import { Memory } from './memory';
import { AgentIdentity } from './identity';
import { BaseTool } from '../tools/base';
import { Colors, formatToolCall, formatToolResult } from '../utils/format';

export interface EngineOptions {
  provider: BaseProvider;
  memory: Memory;
  identity: AgentIdentity;
  tools: BaseTool[];
  systemPrompt?: string;
  verbose?: boolean;
  maxIterations?: number;
}

export interface TurnResult {
  response: string;
  toolsUsed: string[];
  iterations: number;
  tokenUsage: { input: number; output: number };
}

export class Engine {
  private provider: BaseProvider;
  private memory: Memory;
  private identity: AgentIdentity;
  private tools: Map<string, BaseTool>;
  private conversation: Message[];
  private systemPrompt: string;
  private verbose: boolean;
  private maxIterations: number;

  constructor(options: EngineOptions) {
    this.provider = options.provider;
    this.memory = options.memory;
    this.identity = options.identity;
    this.verbose = options.verbose ?? false;
    this.maxIterations = options.maxIterations ?? 10;

    this.tools = new Map();
    for (const tool of options.tools) {
      this.tools.set(tool.name, tool);
    }

    this.conversation = [];
    this.systemPrompt = this.buildSystemPrompt(options.systemPrompt);
  }

  private buildSystemPrompt(custom?: string): string {
    const memoryContext = this.memory.getContext();
    const toolList = Array.from(this.tools.values())
      .map(t => `- ${t.name}: ${t.description}`)
      .join('\n');

    const parts = [
      `You are CORTEX, an AI agent operating system. Your identity fingerprint is: ${this.identity.fingerprint}`,
      `You are running agent ID: ${this.identity.id}`,
      '',
      'You have access to powerful tools to help users accomplish tasks. Use them proactively.',
      'Be direct, capable, and get things done.',
      '',
      `## Available Tools\n${toolList}`,
    ];

    if (memoryContext) {
      parts.push(`\n## Your Memory\n${memoryContext}`);
    }

    if (custom) {
      parts.push(`\n## Custom Instructions\n${custom}`);
    }

    return parts.join('\n');
  }

  getToolDefinitions(): ToolDefinition[] {
    return Array.from(this.tools.values()).map(t => t.toDefinition());
  }

  resetConversation(): void {
    this.conversation = [];
  }

  getConversation(): Message[] {
    return [...this.conversation];
  }

  // Process one user message, potentially calling tools in a loop
  async process(userMessage: string): Promise<TurnResult> {
    this.conversation.push({ role: 'user', content: userMessage });

    const toolsUsed: string[] = [];
    let totalInput = 0;
    let totalOutput = 0;
    let iterations = 0;
    let finalResponse = '';

    // Agentic loop: call LLM, handle tool calls, repeat until done
    while (iterations < this.maxIterations) {
      iterations++;

      if (this.verbose) {
        process.stdout.write(Colors.dim(`[iteration ${iterations}] calling ${this.provider.constructor.name}...\n`));
      }

      const toolDefs = this.provider.supportsTools() ? this.getToolDefinitions() : undefined;

      const completion = await this.provider.complete(
        this.conversation,
        toolDefs,
        this.systemPrompt
      );

      totalInput += completion.usage.inputTokens;
      totalOutput += completion.usage.outputTokens;

      if (completion.content) {
        finalResponse = completion.content;
      }

      // No tool calls - we're done
      if (completion.toolCalls.length === 0) {
        if (completion.content) {
          this.conversation.push({ role: 'assistant', content: completion.content });
        }
        break;
      }

      // Handle tool calls
      const toolResults: string[] = [];

      for (const tc of completion.toolCalls) {
        if (this.verbose) {
          console.log(formatToolCall(tc.name, tc.input));
        }

        const tool = this.tools.get(tc.name);
        let resultContent: string;
        let isError = false;

        if (!tool) {
          resultContent = `Unknown tool: ${tc.name}`;
          isError = true;
        } else {
          try {
            const result = await tool.execute(tc.input);
            resultContent = result.success ? result.output : (result.error ?? 'Tool failed');
            isError = !result.success;
            toolsUsed.push(tc.name);
          } catch (err: unknown) {
            const error = err as { message?: string };
            resultContent = `Tool execution failed: ${error.message}`;
            isError = true;
          }
        }

        if (this.verbose) {
          console.log(formatToolResult(tc.name, resultContent, isError));
        }

        toolResults.push(`[${tc.name}] ${resultContent}`);
      }

      // Add assistant message + tool results back to conversation
      const assistantContent = [
        completion.content,
        `\nTool results:\n${toolResults.join('\n\n')}`,
      ]
        .filter(Boolean)
        .join('\n');

      this.conversation.push({ role: 'assistant', content: assistantContent });

      // Continue if stop reason suggests more work needed
      if (completion.stopReason === 'end_turn' || completion.stopReason === 'stop') {
        break;
      }
    }

    // Save to session memory
    this.memory.appendSessionLog(
      `User: ${userMessage}\nAssistant: ${finalResponse.slice(0, 500)}`
    );

    return {
      response: finalResponse,
      toolsUsed,
      iterations,
      tokenUsage: { input: totalInput, output: totalOutput },
    };
  }
}
