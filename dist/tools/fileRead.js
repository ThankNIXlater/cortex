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
exports.FileReadTool = void 0;
exports.isPathAllowed = isPathAllowed;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const os = __importStar(require("os"));
const base_1 = require("./base");
// Allowed root directories for file operations.
// Restricts reads to home dir and /tmp to prevent reading /etc/shadow etc.
const ALLOWED_ROOTS = [
    os.homedir(),
    '/tmp',
    process.cwd(),
];
function isPathAllowed(filePath) {
    const resolved = path.resolve(filePath);
    return ALLOWED_ROOTS.some(root => {
        const resolvedRoot = path.resolve(root);
        return resolved === resolvedRoot || resolved.startsWith(resolvedRoot + path.sep);
    });
}
class FileReadTool extends base_1.BaseTool {
    name = 'file_read';
    description = 'Read the contents of a file. Supports optional line offset and limit for large files. Files must be within the home directory, /tmp, or current working directory.';
    inputSchema = {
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
    async execute(input) {
        const filePath = input.path;
        if (!filePath || typeof filePath !== 'string') {
            return this.failure('path must be a non-empty string');
        }
        // Prevent path traversal attacks
        if (!isPathAllowed(filePath)) {
            return this.failure(`Access denied: path is outside allowed directories`);
        }
        const offset = input.offset ?? 1;
        const limit = input.limit ?? undefined;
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
        }
        catch (err) {
            const error = err;
            return this.failure(`Failed to read file: ${error.message}`);
        }
    }
}
exports.FileReadTool = FileReadTool;
//# sourceMappingURL=fileRead.js.map