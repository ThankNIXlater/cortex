"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BashTool = void 0;
const child_process_1 = require("child_process");
const base_1 = require("./base");
class BashTool extends base_1.BaseTool {
    name = 'bash';
    description = 'Execute a shell command and return the output. Use for running scripts, checking system state, installing packages, etc.';
    inputSchema = {
        type: 'object',
        properties: {
            command: {
                type: 'string',
                description: 'The shell command to execute',
            },
            timeout: {
                type: 'number',
                description: 'Timeout in milliseconds (default: 30000)',
            },
            cwd: {
                type: 'string',
                description: 'Working directory for the command',
            },
        },
        required: ['command'],
    };
    async execute(input) {
        const command = input.command;
        const timeout = input.timeout ?? 30000;
        const cwd = input.cwd ?? process.cwd();
        try {
            const output = (0, child_process_1.execSync)(command, {
                timeout,
                cwd,
                encoding: 'utf-8',
                stdio: ['pipe', 'pipe', 'pipe'],
            });
            return this.success(output || '(no output)');
        }
        catch (err) {
            const error = err;
            const combined = [
                error.stdout && `stdout: ${error.stdout}`,
                error.stderr && `stderr: ${error.stderr}`,
                !error.stdout && !error.stderr && `error: ${error.message}`,
            ]
                .filter(Boolean)
                .join('\n');
            return this.failure(combined || 'Command failed');
        }
    }
}
exports.BashTool = BashTool;
//# sourceMappingURL=bash.js.map