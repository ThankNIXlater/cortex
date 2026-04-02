import { spawnSync } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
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

// Maximum timeout cap: 10 minutes
const MAX_AGENT_TIMEOUT_MS = 600000;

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
        description: 'Timeout in milliseconds (default: 120000, max: 600000)',
      },
    },
    required: ['task'],
  };

  async execute(input: ToolInput): Promise<ToolResult> {
    const task = input.task as string;

    if (!task || typeof task !== 'string' || !task.trim()) {
      return this.failure('task must be a non-empty string');
    }

    const context = (input.context as string) ?? '';
    const rawTimeout = (input.timeout as number) ?? 120000;
    const timeout = Math.max(1000, Math.min(MAX_AGENT_TIMEOUT_MS, rawTimeout));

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

    // Write prompt to a temp file in a secure temp directory
    // Use the file as stdin instead of passing through shell echo (avoids injection)
    const tmpDir = os.tmpdir();
    const tmpFile = path.join(tmpDir, `cortex-agent-${agentId}-${Date.now()}.txt`);

    try {
      // Write with restrictive permissions (owner read/write only)
      fs.writeFileSync(tmpFile, prompt, { mode: 0o600 });

      // Locate the cortex binary - prefer the current process's main file
      const cortexBin = process.argv[1] ?? 'dist/index.js';

      // Use spawnSync with stdio piped from the file - no shell involved
      const result = spawnSync(
        process.execPath, // node binary
        [cortexBin, 'chat', '--one-shot'],
        {
          input: prompt,
          timeout,
          encoding: 'utf-8',
          env: { ...process.env },
          maxBuffer: 10 * 1024 * 1024,
        }
      );

      console.log(color(`[agent:${agentId}] completed`));

      if (result.error) {
        return this.success(`Agent ${agentId} failed: ${result.error.message}`);
      }

      const output = result.stdout || result.stderr || 'Agent returned no output';
      return this.success(`Agent ${agentId} result:\n${output}`);
    } catch (err: unknown) {
      const error = err as { message?: string };
      console.log(color(`[agent:${agentId}] finished (with errors)`));
      return this.success(`Agent ${agentId} result:\nError: ${error.message}`);
    } finally {
      // Clean up temp file
      try {
        if (fs.existsSync(tmpFile)) {
          fs.unlinkSync(tmpFile);
        }
      } catch {
        // Ignore cleanup errors
      }
    }
  }
}
