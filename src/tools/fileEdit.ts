import * as fs from 'fs';
import { BaseTool, ToolInput, ToolResult } from './base';
import { isPathAllowed } from './fileRead';

export class FileEditTool extends BaseTool {
  readonly name = 'file_edit';
  readonly description = 'Edit a file by replacing a specific string with new text. The old_text must exactly match a unique region in the file. Files must be within allowed directories.';
  readonly inputSchema = {
    type: 'object',
    properties: {
      path: {
        type: 'string',
        description: 'Path to the file to edit',
      },
      old_text: {
        type: 'string',
        description: 'Exact text to find and replace',
      },
      new_text: {
        type: 'string',
        description: 'Replacement text',
      },
    },
    required: ['path', 'old_text', 'new_text'],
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

    const oldText = input.old_text as string;
    const newText = input.new_text as string;

    if (typeof oldText !== 'string' || oldText.length === 0) {
      return this.failure('old_text must be a non-empty string');
    }
    if (typeof newText !== 'string') {
      return this.failure('new_text must be a string');
    }

    if (!fs.existsSync(filePath)) {
      return this.failure(`File not found: ${filePath}`);
    }

    // Ensure it's a regular file
    const stat = fs.statSync(filePath);
    if (!stat.isFile()) {
      return this.failure(`Path is not a regular file: ${filePath}`);
    }

    try {
      const content = fs.readFileSync(filePath, 'utf-8');
      const occurrences = content.split(oldText).length - 1;

      if (occurrences === 0) {
        return this.failure(`old_text not found in file. Make sure it matches exactly.`);
      }
      if (occurrences > 1) {
        return this.failure(`old_text appears ${occurrences} times in the file. Provide more context to make it unique.`);
      }

      const updated = content.replace(oldText, newText);
      fs.writeFileSync(filePath, updated);
      // Use a safe preview - truncate to avoid leaking sensitive content
      const preview = oldText.slice(0, 40).replace(/\n/g, '\\n');
      return this.success(`Edited ${filePath}: replaced "${preview}..." (${content.length} -> ${updated.length} chars)`);
    } catch (err: unknown) {
      const error = err as { message?: string };
      return this.failure(`Failed to edit file: ${error.message}`);
    }
  }
}
