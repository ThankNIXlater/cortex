import * as fs from 'fs';
import { BaseTool, ToolInput, ToolResult } from './base';

export class FileReadTool extends BaseTool {
  readonly name = 'file_read';
  readonly description = 'Read the contents of a file. Supports optional line offset and limit for large files.';
  readonly inputSchema = {
    type: 'object',
    properties: {
      path: {
        type: 'string',
        description: 'Absolute or relative path to the file',
      },
      offset: {
        type: 'number',
        description: 'Line number to start reading from (1-indexed)',
      },
      limit: {
        type: 'number',
        description: 'Maximum number of lines to read',
      },
    },
    required: ['path'],
  };

  async execute(input: ToolInput): Promise<ToolResult> {
    const filePath = input.path as string;
    const offset = (input.offset as number) ?? 1;
    const limit = (input.limit as number) ?? undefined;

    if (!fs.existsSync(filePath)) {
      return this.failure(`File not found: ${filePath}`);
    }

    try {
      const content = fs.readFileSync(filePath, 'utf-8');
      const lines = content.split('\n');

      const startLine = Math.max(0, offset - 1);
      const endLine = limit ? startLine + limit : lines.length;
      const slice = lines.slice(startLine, endLine).join('\n');

      return this.success(slice);
    } catch (err: unknown) {
      const error = err as { message?: string };
      return this.failure(`Failed to read file: ${error.message}`);
    }
  }
}
