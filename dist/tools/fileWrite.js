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
exports.FileWriteTool = void 0;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const base_1 = require("./base");
class FileWriteTool extends base_1.BaseTool {
    name = 'file_write';
    description = 'Write content to a file. Creates parent directories if needed. Overwrites existing files.';
    inputSchema = {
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
    async execute(input) {
        const filePath = input.path;
        const content = input.content;
        const append = input.append ?? false;
        try {
            const dir = path.dirname(filePath);
            if (!fs.existsSync(dir)) {
                fs.mkdirSync(dir, { recursive: true });
            }
            if (append) {
                fs.appendFileSync(filePath, content);
            }
            else {
                fs.writeFileSync(filePath, content);
            }
            const bytes = Buffer.byteLength(content, 'utf-8');
            const action = append ? 'Appended' : 'Wrote';
            return this.success(`${action} ${bytes} bytes to ${filePath}`);
        }
        catch (err) {
            const error = err;
            return this.failure(`Failed to write file: ${error.message}`);
        }
    }
}
exports.FileWriteTool = FileWriteTool;
//# sourceMappingURL=fileWrite.js.map