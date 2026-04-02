import { execSync } from 'child_process';
import { BaseTool, ToolInput, ToolResult } from './base';

export class GrepTool extends BaseTool {
  readonly name = 'grep';
  readonly description = 'Search for a pattern in files using grep. Returns matching lines with file names and line numbers.';
  readonly inputSchema = {
    type: 'object',
    properties: {
      pattern: {
        type: 'string',
        description: 'Regular expression pattern to search for',
      },
      path: {
        type: 'string',
        description: 'File or directory to search in (default: current directory)',
      },
      recursive: {
        type: 'boolean',
        description: 'Search recursively in directories (default: true)',
      },
      ignoreCase: {
        type: 'boolean',
        description: 'Case-insensitive search (default: false)',
      },
      include: {
        type: 'string',
        description: 'File pattern to include (e.g. "*.ts")',
      },
      maxResults: {
        type: 'number',
        description: 'Maximum number of results to return (default: 50)',
      },
    },
    required: ['pattern'],
  };

  async execute(input: ToolInput): Promise<ToolResult> {
    const pattern = input.pattern as string;
    const searchPath = (input.path as string) ?? '.';
    const recursive = (input.recursive as boolean) ?? true;
    const ignoreCase = (input.ignoreCase as boolean) ?? false;
    const include = input.include as string | undefined;
    const maxResults = (input.maxResults as number) ?? 50;

    const flags = [
      '-n',
      recursive ? '-r' : '',
      ignoreCase ? '-i' : '',
      include ? `--include="${include}"` : '',
    ]
      .filter(Boolean)
      .join(' ');

    const cmd = `grep ${flags} ${JSON.stringify(pattern)} ${JSON.stringify(searchPath)} 2>/dev/null | head -${maxResults}`;

    try {
      const output = execSync(cmd, { encoding: 'utf-8', timeout: 15000 });
      if (!output.trim()) {
        return this.success('No matches found.');
      }
      return this.success(output);
    } catch (err: unknown) {
      const error = err as { status?: number; message?: string };
      if (error.status === 1) {
        return this.success('No matches found.');
      }
      return this.failure(`Grep failed: ${error.message}`);
    }
  }
}
