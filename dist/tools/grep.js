"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GrepTool = void 0;
const child_process_1 = require("child_process");
const base_1 = require("./base");
class GrepTool extends base_1.BaseTool {
    name = 'grep';
    description = 'Search for a pattern in files using grep. Returns matching lines with file names and line numbers.';
    inputSchema = {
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
    async execute(input) {
        const pattern = input.pattern;
        if (!pattern || typeof pattern !== 'string') {
            return this.failure('pattern must be a non-empty string');
        }
        const searchPath = input.path ?? '.';
        const recursive = input.recursive ?? true;
        const ignoreCase = input.ignoreCase ?? false;
        const include = input.include;
        const rawMaxResults = input.maxResults ?? 50;
        // Clamp max results to reasonable range
        const maxResults = Math.max(1, Math.min(500, rawMaxResults));
        // Build args array - avoids shell injection by using spawnSync (no shell)
        const args = ['-n'];
        if (recursive)
            args.push('-r');
        if (ignoreCase)
            args.push('-i');
        if (include) {
            // Validate include pattern - only allow safe glob characters
            if (!/^[a-zA-Z0-9.*_\-{}[\],]+$/.test(include)) {
                return this.failure('include pattern contains invalid characters');
            }
            args.push(`--include=${include}`);
        }
        args.push(pattern);
        args.push(searchPath);
        try {
            // Use spawnSync instead of execSync to avoid shell injection
            const result = (0, child_process_1.spawnSync)('grep', args, {
                encoding: 'utf-8',
                timeout: 15000,
                maxBuffer: 10 * 1024 * 1024,
            });
            if (result.error) {
                return this.failure(`Grep failed: ${result.error.message}`);
            }
            // grep exits with status 1 when no matches found (not an error)
            if (result.status === 1) {
                return this.success('No matches found.');
            }
            if (result.status !== 0 && result.status !== null) {
                return this.failure(`Grep failed with status ${result.status}: ${result.stderr}`);
            }
            const output = result.stdout ?? '';
            if (!output.trim()) {
                return this.success('No matches found.');
            }
            // Limit output lines
            const lines = output.split('\n').slice(0, maxResults);
            return this.success(lines.join('\n'));
        }
        catch (err) {
            const error = err;
            return this.failure(`Grep failed: ${error.message}`);
        }
    }
}
exports.GrepTool = GrepTool;
//# sourceMappingURL=grep.js.map