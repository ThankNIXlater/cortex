import { sync as globSync } from 'glob';
import { BaseTool, ToolInput, ToolResult } from './base';

export class GlobTool extends BaseTool {
  readonly name = 'glob';
  readonly description = 'Find files matching a glob pattern. Returns a list of matching file paths.';
  readonly inputSchema = {
    type: 'object',
    properties: {
      pattern: {
        type: 'string',
        description: 'Glob pattern (e.g. "src/**/*.ts", "**/*.json")',
      },
      cwd: {
        type: 'string',
        description: 'Base directory for the search (default: current directory)',
      },
      ignore: {
        type: 'array',
        items: { type: 'string' },
        description: 'Patterns to ignore (e.g. ["node_modules/**"])',
      },
      maxResults: {
        type: 'number',
        description: 'Maximum number of results (default: 100)',
      },
    },
    required: ['pattern'],
  };

  async execute(input: ToolInput): Promise<ToolResult> {
    const pattern = input.pattern as string;

    if (!pattern || typeof pattern !== 'string') {
      return this.failure('pattern must be a non-empty string');
    }

    const cwd = (input.cwd as string) ?? process.cwd();
    const ignore = (input.ignore as string[]) ?? ['node_modules/**', '.git/**', 'dist/**'];
    const rawMaxResults = (input.maxResults as number) ?? 100;
    const maxResults = Math.max(1, Math.min(1000, rawMaxResults));

    try {
      const matches = globSync(pattern, {
        cwd,
        ignore,
        nodir: false,
      }).slice(0, maxResults);

      if (matches.length === 0) {
        return this.success('No files matched the pattern.');
      }

      return this.success(matches.join('\n'));
    } catch (err: unknown) {
      const error = err as { message?: string };
      return this.failure(`Glob failed: ${error.message}`);
    }
  }
}
