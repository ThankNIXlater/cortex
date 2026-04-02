"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Engine = void 0;
const format_1 = require("../utils/format");
class Engine {
    provider;
    memory;
    identity;
    tools;
    conversation;
    systemPrompt;
    verbose;
    maxIterations;
    constructor(options) {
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
    buildSystemPrompt(custom) {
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
    getToolDefinitions() {
        return Array.from(this.tools.values()).map(t => t.toDefinition());
    }
    resetConversation() {
        this.conversation = [];
    }
    getConversation() {
        return [...this.conversation];
    }
    // Process one user message, potentially calling tools in a loop
    async process(userMessage) {
        this.conversation.push({ role: 'user', content: userMessage });
        const toolsUsed = [];
        let totalInput = 0;
        let totalOutput = 0;
        let iterations = 0;
        let finalResponse = '';
        // Agentic loop: call LLM, handle tool calls, repeat until done
        while (iterations < this.maxIterations) {
            iterations++;
            if (this.verbose) {
                process.stdout.write(format_1.Colors.dim(`[iteration ${iterations}] calling ${this.provider.constructor.name}...\n`));
            }
            const toolDefs = this.provider.supportsTools() ? this.getToolDefinitions() : undefined;
            const completion = await this.provider.complete(this.conversation, toolDefs, this.systemPrompt);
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
            const toolResults = [];
            for (const tc of completion.toolCalls) {
                if (this.verbose) {
                    console.log((0, format_1.formatToolCall)(tc.name, tc.input));
                }
                const tool = this.tools.get(tc.name);
                let resultContent;
                let isError = false;
                if (!tool) {
                    resultContent = `Unknown tool: ${tc.name}`;
                    isError = true;
                }
                else {
                    try {
                        const result = await tool.execute(tc.input);
                        resultContent = result.success ? result.output : (result.error ?? 'Tool failed');
                        isError = !result.success;
                        toolsUsed.push(tc.name);
                    }
                    catch (err) {
                        const error = err;
                        resultContent = `Tool execution failed: ${error.message}`;
                        isError = true;
                    }
                }
                if (this.verbose) {
                    console.log((0, format_1.formatToolResult)(tc.name, resultContent, isError));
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
        this.memory.appendSessionLog(`User: ${userMessage}\nAssistant: ${finalResponse.slice(0, 500)}`);
        return {
            response: finalResponse,
            toolsUsed,
            iterations,
            tokenUsage: { input: totalInput, output: totalOutput },
        };
    }
}
exports.Engine = Engine;
//# sourceMappingURL=engine.js.map