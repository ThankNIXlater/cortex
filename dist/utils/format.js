"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.Colors = void 0;
exports.banner = banner;
exports.formatToolCall = formatToolCall;
exports.formatToolResult = formatToolResult;
exports.formatMemoryLoad = formatMemoryLoad;
exports.formatIdentity = formatIdentity;
exports.formatDream = formatDream;
exports.formatAgentSpawn = formatAgentSpawn;
exports.promptLine = promptLine;
exports.thinkingIndicator = thinkingIndicator;
const chalk_1 = __importDefault(require("chalk"));
exports.Colors = {
    user: chalk_1.default.cyan,
    agent: chalk_1.default.green,
    tool: chalk_1.default.yellow,
    error: chalk_1.default.red,
    dim: chalk_1.default.gray,
    bold: chalk_1.default.bold,
    identity: chalk_1.default.magenta,
    memory: chalk_1.default.blue,
    dream: chalk_1.default.magentaBright,
    success: chalk_1.default.greenBright,
    warning: chalk_1.default.yellowBright,
};
function banner() {
    return chalk_1.default.bold(`
  ██████╗ ██████╗ ██████╗ ████████╗███████╗██╗  ██╗
 ██╔════╝██╔═══██╗██╔══██╗╚══██╔══╝██╔════╝╚██╗██╔╝
 ██║     ██║   ██║██████╔╝   ██║   █████╗   ╚███╔╝ 
 ██║     ██║   ██║██╔══██╗   ██║   ██╔══╝   ██╔██╗ 
 ╚██████╗╚██████╔╝██║  ██║   ██║   ███████╗██╔╝ ██╗
  ╚═════╝ ╚═════╝ ╚═╝  ╚═╝   ╚═╝   ╚══════╝╚═╝  ╚═╝
`);
}
function formatToolCall(name, input) {
    const args = Object.entries(input)
        .map(([k, v]) => `${k}=${JSON.stringify(v)}`)
        .join(' ');
    return exports.Colors.tool(`[tool:${name}] ${args}`);
}
function formatToolResult(name, result, isError) {
    const prefix = isError ? exports.Colors.error(`[error:${name}]`) : exports.Colors.dim(`[done:${name}]`);
    const truncated = result.length > 500 ? result.slice(0, 500) + '...' : result;
    return `${prefix} ${exports.Colors.dim(truncated)}`;
}
function formatMemoryLoad(count) {
    return exports.Colors.memory(`[memory] loaded ${count} memory fragments`);
}
function formatIdentity(fingerprint) {
    return exports.Colors.identity(`[identity] ${fingerprint}`);
}
function formatDream(summary) {
    return exports.Colors.dream(`[dream] ${summary}`);
}
function formatAgentSpawn(id, task) {
    return exports.Colors.agent(`[agent:${id}] spawning - ${task.slice(0, 60)}`);
}
function promptLine(model) {
    return exports.Colors.dim(`[${model}]`) + exports.Colors.user(' > ');
}
function thinkingIndicator() {
    return exports.Colors.dim('...');
}
//# sourceMappingURL=format.js.map