import { execSync } from 'child_process';
import { BaseTool, ToolInput, ToolResult } from './base';

// Maximum timeout cap: 5 minutes
const MAX_TIMEOUT_MS = 300000;
const MIN_TIMEOUT_MS = 1000;

export class BashTool extends BaseTool {
  readonly name = 'bash';
  readonly description = 'Execute a shell command and return the output. Use for running scripts, checking system state, installing packages, etc.';
  readonly inputSchema = {
    type: 'object',
    properties: {
      command: {
        type: 'string',
        description: 'The shell command to execute',
      },
      timeout: {
        type: 'number',
        description: 'Timeout in milliseconds (default: 30000, max: 300000)',
      },
      cwd: {
        type: 'string',
        description: 'Working directory for the command',
      },
    },
    required: ['command'],
  };

  async execute(input: ToolInput): Promise<ToolResult> {
    const command = input.command as string;

    if (!command || typeof command !== 'string' || !command.trim()) {
      return this.failure('command must be a non-empty string');
    }

    const rawTimeout = (input.timeout as number) ?? 30000;
    // Clamp timeout to valid range
    const timeout = Math.max(MIN_TIMEOUT_MS, Math.min(MAX_TIMEOUT_MS, rawTimeout));
    const cwd = (input.cwd as string) ?? process.cwd();

    try {
      const output = execSync(command, {
        timeout,
        cwd,
        encoding: 'utf-8',
        stdio: ['pipe', 'pipe', 'pipe'],
      });
      return this.success(output || '(no output)');
    } catch (err: unknown) {
      const error = err as { stdout?: string; stderr?: string; message?: string };
      const combined = [
        error.stdout && `stdout: ${error.stdout}`,
        error.stderr && `stderr: ${error.stderr}`,
        !error.stdout && !error.stderr && `error: ${error.message}`,
      ]
        .filter(Boolean)
        .join('\n');
      return this.failure(combined || 'Command failed');
    }
  }
}
