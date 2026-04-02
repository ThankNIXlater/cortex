"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GlobTool = void 0;
const glob_1 = require("glob");
const base_1 = require("./base");
class GlobTool extends base_1.BaseTool {
    name = 'glob';
    description = 'Find files matching a glob pattern. Returns a list of matching file paths.';
    inputSchema = {
        type: 'object',
        properties: {
            pattern: {
                type: 'string',
                description: 'Glob pattern (e.g. "src/**/*.ts", "**/*.json")',
            },
            cwd: {
                type: 'string',
                description: 'Base directory for the search (default: current directory)',
            },
            ignore: {
                type: 'array',
                items: { type: 'string' },
                description: 'Patterns to ignore (e.g. ["node_modules/**"])',
            },
            maxResults: {
                type: 'number',
                description: 'Maximum number of results (default: 100)',
            },
        },
        required: ['pattern'],
    };
    async execute(input) {
        const pattern = input.pattern;
        if (!pattern || typeof pattern !== 'string') {
            return this.failure('pattern must be a non-empty string');
        }
        const cwd = input.cwd ?? process.cwd();
        const ignore = input.ignore ?? ['node_modules/**', '.git/**', 'dist/**'];
        const rawMaxResults = input.maxResults ?? 100;
        const maxResults = Math.max(1, Math.min(1000, rawMaxResults));
        try {
            const matches = (0, glob_1.sync)(pattern, {
                cwd,
                ignore,
                nodir: false,
            }).slice(0, maxResults);
            if (matches.length === 0) {
                return this.success('No files matched the pattern.');
            }
            return this.success(matches.join('\n'));
        }
        catch (err) {
            const error = err;
            return this.failure(`Glob failed: ${error.message}`);
        }
    }
}
exports.GlobTool = GlobTool;
//# sourceMappingURL=glob.js.map