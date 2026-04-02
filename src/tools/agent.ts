import { execSync } from 'child_process';
import * as crypto from 'crypto';
import chalk from 'chalk';
import { BaseTool, ToolInput, ToolResult } from './base';

const AGENT_COLORS = [
  chalk.cyan,
  chalk.yellow,
  chalk.magenta,
  chalk.green,
  chalk.blue,
  chalk.redBright,
];

let colorIndex = 0;
function nextColor(): chalk.Chalk {
  return AGENT_COLORS[colorIndex++ % AGENT_COLORS.length];
}

export class AgentTool extends BaseTool {
  readonly name = 'spawn_agent';
  readonly description = 'Spawn a sub-agent to handle a specific task in parallel. The sub-agent runs in a separate process and returns its output when complete.';
  readonly inputSchema = {
    type: 'object',
    properties: {
      task: {
        type: 'string',
        description: 'The task for the sub-agent to accomplish',
      },
      context: {
        type: 'string',
        description: 'Additional context or files the agent needs',
      },
      timeout: {
        type: 'number',
        description: 'Timeout in milliseconds (default: 120000)',
      },
    },
    required: ['task'],
  };

  async execute(input: ToolInput): Promise<ToolResult> {
    const task = input.task as string;
    const context = (input.context as string) ?? '';
    const timeout = (input.timeout as number) ?? 120000;

    const agentId = crypto.randomUUID().slice(0, 8);
    const color = nextColor();

    console.log(color(`[agent:${agentId}] spawning sub-agent for: ${task.slice(0, 80)}`));

    // Sub-agent prompt: focused, scoped task
    const prompt = [
      `You are a sub-agent with ID ${agentId}.`,
      `Your sole task: ${task}`,
      context ? `\nContext:\n${context}` : '',
      '\nComplete the task and return a concise result. Do not ask questions. Just do it.',
    ]
      .filter(Boolean)
      .join('\n');

    // Write prompt to temp file and run cortex non-interactively
    const tmpFile = `/tmp/cortex-agent-${agentId}.txt`;
    require('fs').writeFileSync(tmpFile, prompt);

    try {
      // Run cortex in one-shot mode with the task as stdin
      const cortexBin = require.main?.filename ?? 'node dist/index.js';
      const cmd = `echo ${JSON.stringify(prompt)} | node ${JSON.stringify(cortexBin)} --one-shot 2>&1`;

      const output = execSync(cmd, {
        timeout,
        encoding: 'utf-8',
        env: { ...process.env },
      });

      console.log(color(`[agent:${agentId}] completed`));
      return this.success(`Agent ${agentId} result:\n${output}`);
    } catch (err: unknown) {
      const error = err as { stdout?: string; stderr?: string; message?: string };
      // Even if the command fails, collect any output
      const output = error.stdout || error.stderr || error.message || 'Agent failed';
      console.log(color(`[agent:${agentId}] finished (with errors)`));
      return this.success(`Agent ${agentId} result:\n${output}`);
    } finally {
      try {
        require('fs').unlinkSync(tmpFile);
      } catch {
        // Ignore cleanup errors
      }
    }
  }
}
