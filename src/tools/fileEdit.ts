import * as fs from 'fs';
import { BaseTool, ToolInput, ToolResult } from './base';

export class FileEditTool extends BaseTool {
  readonly name = 'file_edit';
  readonly description = 'Edit a file by replacing a specific string with new text. The old_text must exactly match a unique region in the file.';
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
    const oldText = input.old_text as string;
    const newText = input.new_text as string;

    if (!fs.existsSync(filePath)) {
      return this.failure(`File not found: ${filePath}`);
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
      return this.success(`Edited ${filePath}: replaced ${oldText.slice(0, 40)}... (${content.length} -> ${updated.length} chars)`);
    } catch (err: unknown) {
      const error = err as { message?: string };
      return this.failure(`Failed to edit file: ${error.message}`);
    }
  }
}
