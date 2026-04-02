import chalk from 'chalk';

export const Colors = {
  user: chalk.cyan,
  agent: chalk.green,
  tool: chalk.yellow,
  error: chalk.red,
  dim: chalk.gray,
  bold: chalk.bold,
  identity: chalk.magenta,
  memory: chalk.blue,
  dream: chalk.magentaBright,
  success: chalk.greenBright,
  warning: chalk.yellowBright,
};

export function banner(): string {
  return chalk.bold(`
  ██████╗ ██████╗ ██████╗ ████████╗███████╗██╗  ██╗
 ██╔════╝██╔═══██╗██╔══██╗╚══██╔══╝██╔════╝╚██╗██╔╝
 ██║     ██║   ██║██████╔╝   ██║   █████╗   ╚███╔╝ 
 ██║     ██║   ██║██╔══██╗   ██║   ██╔══╝   ██╔██╗ 
 ╚██████╗╚██████╔╝██║  ██║   ██║   ███████╗██╔╝ ██╗
  ╚═════╝ ╚═════╝ ╚═╝  ╚═╝   ╚═╝   ╚══════╝╚═╝  ╚═╝
`);
}

export function formatToolCall(name: string, input: Record<string, unknown>): string {
  const args = Object.entries(input)
    .map(([k, v]) => `${k}=${JSON.stringify(v)}`)
    .join(' ');
  return Colors.tool(`[tool:${name}] ${args}`);
}

export function formatToolResult(name: string, result: string, isError: boolean): string {
  const prefix = isError ? Colors.error(`[error:${name}]`) : Colors.dim(`[done:${name}]`);
  const truncated = result.length > 500 ? result.slice(0, 500) + '...' : result;
  return `${prefix} ${Colors.dim(truncated)}`;
}

export function formatMemoryLoad(count: number): string {
  return Colors.memory(`[memory] loaded ${count} memory fragments`);
}

export function formatIdentity(fingerprint: string): string {
  return Colors.identity(`[identity] ${fingerprint}`);
}

export function formatDream(summary: string): string {
  return Colors.dream(`[dream] ${summary}`);
}

export function formatAgentSpawn(id: string, task: string): string {
  return Colors.agent(`[agent:${id}] spawning - ${task.slice(0, 60)}`);
}

export function promptLine(model: string): string {
  return Colors.dim(`[${model}]`) + Colors.user(' > ');
}

export function thinkingIndicator(): string {
  return Colors.dim('...');
}
