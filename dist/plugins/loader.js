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
exports.PluginLoader = void 0;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const base_1 = require("../tools/base");
class PluginLoader {
    pluginsDir;
    constructor(pluginsDir) {
        this.pluginsDir = pluginsDir;
    }
    loadAll() {
        if (!fs.existsSync(this.pluginsDir)) {
            return [];
        }
        const plugins = [];
        const entries = fs.readdirSync(this.pluginsDir, { withFileTypes: true });
        for (const entry of entries) {
            if (!entry.isDirectory())
                continue;
            const pluginDir = path.join(this.pluginsDir, entry.name);
            const manifestPath = path.join(pluginDir, 'manifest.json');
            if (!fs.existsSync(manifestPath))
                continue;
            try {
                const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
                const tools = this.loadTools(pluginDir, manifest.tools);
                plugins.push({ manifest, tools, dir: pluginDir });
                console.log(`[plugins] loaded: ${manifest.name} (${tools.length} tools)`);
            }
            catch (err) {
                const error = err;
                console.error(`[plugins] failed to load ${entry.name}: ${error.message}`);
            }
        }
        return plugins;
    }
    loadTools(pluginDir, toolPaths) {
        const tools = [];
        for (const toolPath of toolPaths) {
            const fullPath = path.join(pluginDir, toolPath);
            try {
                const mod = require(fullPath);
                // Find exported classes that extend BaseTool
                for (const key of Object.keys(mod)) {
                    const Ctor = mod[key];
                    if (typeof Ctor === 'function') {
                        const instance = new Ctor();
                        if (instance instanceof base_1.BaseTool) {
                            tools.push(instance);
                        }
                    }
                }
            }
            catch (err) {
                const error = err;
                console.error(`[plugins] failed to load tool ${toolPath}: ${error.message}`);
            }
        }
        return tools;
    }
    // Create a sample plugin skeleton
    static scaffold(pluginsDir, name) {
        const pluginDir = path.join(pluginsDir, name);
        fs.mkdirSync(pluginDir, { recursive: true });
        const manifest = {
            name,
            version: '0.1.0',
            description: `${name} plugin for CORTEX`,
            tools: ['index.js'],
        };
        fs.writeFileSync(path.join(pluginDir, 'manifest.json'), JSON.stringify(manifest, null, 2));
        fs.writeFileSync(path.join(pluginDir, 'index.js'), `const { BaseTool } = require('cortex-agent/dist/tools/base');

class ${name.charAt(0).toUpperCase() + name.slice(1)}Tool extends BaseTool {
  name = '${name}';
  description = 'A custom ${name} tool for CORTEX';
  inputSchema = {
    type: 'object',
    properties: {
      input: { type: 'string', description: 'Input data' },
    },
    required: ['input'],
  };

  async execute(input) {
    return { success: true, output: \`${name} processed: \${input.input}\` };
  }
}

module.exports = { ${name.charAt(0).toUpperCase() + name.slice(1)}Tool };
`);
        console.log(`[plugins] scaffolded plugin: ${pluginDir}`);
    }
}
exports.PluginLoader = PluginLoader;
//# sourceMappingURL=loader.js.map