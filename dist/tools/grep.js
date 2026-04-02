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
        const searchPath = input.path ?? '.';
        const recursive = input.recursive ?? true;
        const ignoreCase = input.ignoreCase ?? false;
        const include = input.include;
        const maxResults = input.maxResults ?? 50;
        const flags = [
            '-n',
            recursive ? '-r' : '',
            ignoreCase ? '-i' : '',
            include ? `--include="${include}"` : '',
        ]
            .filter(Boolean)
            .join(' ');
        const cmd = `grep ${flags} ${JSON.stringify(pattern)} ${JSON.stringify(searchPath)} 2>/dev/null | head -${maxResults}`;
        try {
            const output = (0, child_process_1.execSync)(cmd, { encoding: 'utf-8', timeout: 15000 });
            if (!output.trim()) {
                return this.success('No matches found.');
            }
            return this.success(output);
        }
        catch (err) {
            const error = err;
            if (error.status === 1) {
                return this.success('No matches found.');
            }
            return this.failure(`Grep failed: ${error.message}`);
        }
    }
}
exports.GrepTool = GrepTool;
//# sourceMappingURL=grep.js.map