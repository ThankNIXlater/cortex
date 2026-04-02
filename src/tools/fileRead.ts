import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import { BaseTool, ToolInput, ToolResult } from './base';

// Allowed root directories for file operations.
// Restricts reads to home dir and /tmp to prevent reading /etc/shadow etc.
const ALLOWED_ROOTS = [
  os.homedir(),
  '/tmp',
  process.cwd(),
];

export function isPathAllowed(filePath: string): boolean {
  const resolved = path.resolve(filePath);
  return ALLOWED_ROOTS.some(root => {
    const resolvedRoot = path.resolve(root);
    return resolved === resolvedRoot || resolved.startsWith(resolvedRoot + path.sep);
  });
}

export class FileReadTool extends BaseTool {
  readonly name = 'file_read';
  readonly description = 'Read the contents of a file. Supports optional line offset and limit for large files. Files must be within the home directory, /tmp, or current working directory.';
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

    if (!filePath || typeof filePath !== 'string') {
      return this.failure('path must be a non-empty string');
    }

    // Prevent path traversal attacks
    if (!isPathAllowed(filePath)) {
      return this.failure(`Access denied: path is outside allowed directories`);
    }

    const offset = (input.offset as number) ?? 1;
    const limit = (input.limit as number) ?? undefined;

    // Validate numeric inputs
    if (offset < 1) {
      return this.failure('offset must be >= 1');
    }
    if (limit !== undefined && limit < 1) {
      return this.failure('limit must be >= 1');
    }

    if (!fs.existsSync(filePath)) {
      return this.failure(`File not found: ${filePath}`);
    }

    // Ensure it's a file, not a directory or device
    const stat = fs.statSync(filePath);
    if (!stat.isFile()) {
      return this.failure(`Path is not a regular file: ${filePath}`);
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
