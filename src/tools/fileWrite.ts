import * as fs from 'fs';
import * as path from 'path';
import { BaseTool, ToolInput, ToolResult } from './base';
import { isPathAllowed } from './fileRead';

export class FileWriteTool extends BaseTool {
  readonly name = 'file_write';
  readonly description = 'Write content to a file. Creates parent directories if needed. Overwrites existing files. Files must be within the home directory, /tmp, or current working directory.';
  readonly inputSchema = {
    type: 'object',
    properties: {
      path: {
        type: 'string',
        description: 'Absolute or relative path to the file',
      },
      content: {
        type: 'string',
        description: 'Content to write to the file',
      },
      append: {
        type: 'boolean',
        description: 'If true, append to existing file instead of overwriting',
      },
    },
    required: ['path', 'content'],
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

    const content = input.content as string;

    if (typeof content !== 'string') {
      return this.failure('content must be a string');
    }

    const append = (input.append as boolean) ?? false;

    try {
      const dir = path.dirname(path.resolve(filePath));

      // Also check the resolved directory is allowed
      if (!isPathAllowed(dir)) {
        return this.failure(`Access denied: target directory is outside allowed directories`);
      }

      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      if (append) {
        fs.appendFileSync(filePath, content);
      } else {
        fs.writeFileSync(filePath, content);
      }

      const bytes = Buffer.byteLength(content, 'utf-8');
      const action = append ? 'Appended' : 'Wrote';
      return this.success(`${action} ${bytes} bytes to ${filePath}`);
    } catch (err: unknown) {
      const error = err as { message?: string };
      return this.failure(`Failed to write file: ${error.message}`);
    }
  }
}
