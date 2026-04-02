import { BaseTool, ToolInput, ToolResult } from './base';
export declare class FileEditTool extends BaseTool {
    readonly name = "file_edit";
    readonly description = "Edit a file by replacing a specific string with new text. The old_text must exactly match a unique region in the file. Files must be within allowed directories.";
    readonly inputSchema: {
        type: string;
        properties: {
            path: {
                type: string;
                description: string;
            };
            old_text: {
                type: string;
                description: string;
            };
            new_text: {
                type: string;
                description: string;
            };
        };
        required: string[];
    };
    execute(input: ToolInput): Promise<ToolResult>;
}
//# sourceMappingURL=fileEdit.d.ts.map