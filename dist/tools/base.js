"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BaseTool = void 0;
class BaseTool {
    toDefinition() {
        return {
            name: this.name,
            description: this.description,
            inputSchema: this.inputSchema,
        };
    }
    success(output) {
        return { success: true, output };
    }
    failure(error) {
        return { success: false, output: '', error };
    }
}
exports.BaseTool = BaseTool;
//# sourceMappingURL=base.js.map