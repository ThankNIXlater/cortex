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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AgentTool = void 0;
const child_process_1 = require("child_process");
const crypto = __importStar(require("crypto"));
const chalk_1 = __importDefault(require("chalk"));
const base_1 = require("./base");
const AGENT_COLORS = [
    chalk_1.default.cyan,
    chalk_1.default.yellow,
    chalk_1.default.magenta,
    chalk_1.default.green,
    chalk_1.default.blue,
    chalk_1.default.redBright,
];
let colorIndex = 0;
function nextColor() {
    return AGENT_COLORS[colorIndex++ % AGENT_COLORS.length];
}
class AgentTool extends base_1.BaseTool {
    name = 'spawn_agent';
    description = 'Spawn a sub-agent to handle a specific task in parallel. The sub-agent runs in a separate process and returns its output when complete.';
    inputSchema = {
        type: 'object',
        properties: {
            task: {
                type: 'string',
                description: 'The task for the sub-agent to accomplish',
            },
            context: {
                type: 'string',
                description: 'Additional context or files the agent needs',
            },
            timeout: {
                type: 'number',
                description: 'Timeout in milliseconds (default: 120000)',
            },
        },
        required: ['task'],
    };
    async execute(input) {
        const task = input.task;
        const context = input.context ?? '';
        const timeout = input.timeout ?? 120000;
        const agentId = crypto.randomUUID().slice(0, 8);
        const color = nextColor();
        console.log(color(`[agent:${agentId}] spawning sub-agent for: ${task.slice(0, 80)}`));
        // Sub-agent prompt: focused, scoped task
        const prompt = [
            `You are a sub-agent with ID ${agentId}.`,
            `Your sole task: ${task}`,
            context ? `\nContext:\n${context}` : '',
            '\nComplete the task and return a concise result. Do not ask questions. Just do it.',
        ]
            .filter(Boolean)
            .join('\n');
        // Write prompt to temp file and run cortex non-interactively
        const tmpFile = `/tmp/cortex-agent-${agentId}.txt`;
        require('fs').writeFileSync(tmpFile, prompt);
        try {
            // Run cortex in one-shot mode with the task as stdin
            const cortexBin = require.main?.filename ?? 'node dist/index.js';
            const cmd = `echo ${JSON.stringify(prompt)} | node ${JSON.stringify(cortexBin)} --one-shot 2>&1`;
            const output = (0, child_process_1.execSync)(cmd, {
                timeout,
                encoding: 'utf-8',
                env: { ...process.env },
            });
            console.log(color(`[agent:${agentId}] completed`));
            return this.success(`Agent ${agentId} result:\n${output}`);
        }
        catch (err) {
            const error = err;
            // Even if the command fails, collect any output
            const output = error.stdout || error.stderr || error.message || 'Agent failed';
            console.log(color(`[agent:${agentId}] finished (with errors)`));
            return this.success(`Agent ${agentId} result:\n${output}`);
        }
        finally {
            try {
                require('fs').unlinkSync(tmpFile);
            }
            catch {
                // Ignore cleanup errors
            }
        }
    }
}
exports.AgentTool = AgentTool;
//# sourceMappingURL=agent.js.map