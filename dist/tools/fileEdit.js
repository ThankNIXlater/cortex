"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.FileEditTool = void 0;
const fs = __importStar(require("fs"));
const base_1 = require("./base");
const fileRead_1 = require("./fileRead");
class FileEditTool extends base_1.BaseTool {
    name = 'file_edit';
    description = 'Edit a file by replacing a specific string with new text. The old_text must exactly match a unique region in the file. Files must be within allowed directories.';
    inputSchema = {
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
    async execute(input) {
        const filePath = input.path;
        if (!filePath || typeof filePath !== 'string') {
            return this.failure('path must be a non-empty string');
        }
        // Prevent path traversal attacks
        if (!(0, fileRead_1.isPathAllowed)(filePath)) {
            return this.failure(`Access denied: path is outside allowed directories`);
        }
        const oldText = input.old_text;
        const newText = input.new_text;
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
        }
        catch (err) {
            const error = err;
            return this.failure(`Failed to edit file: ${error.message}`);
        }
    }
}
exports.FileEditTool = FileEditTool;
//# sourceMappingURL=fileEdit.js.map