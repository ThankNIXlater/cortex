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
// Validate that a plugin name is safe (alphanumeric + hyphens only)
function isValidPluginName(name) {
    return /^[a-zA-Z0-9][a-zA-Z0-9\-_]{0,63}$/.test(name);
}
// Validate that a tool path stays within its plugin directory
function isToolPathSafe(pluginDir, toolRelativePath) {
    // Disallow absolute paths
    if (path.isAbsolute(toolRelativePath))
        return false;
    // Resolve and check containment
    const resolved = path.resolve(pluginDir, toolRelativePath);
    return resolved.startsWith(pluginDir + path.sep) || resolved === pluginDir;
}
class PluginLoader {
    pluginsDir;
    constructor(pluginsDir) {
        this.pluginsDir = path.resolve(pluginsDir);
    }
    loadAll() {
        if (!fs.existsSync(this.pluginsDir)) {
            return [];
        }
        const plugins = [];
        let entries;
        try {
            entries = fs.readdirSync(this.pluginsDir, { withFileTypes: true });
        }
        catch (err) {
            const error = err;
            console.error(`[plugins] failed to read plugins dir: ${error.message}`);
            return [];
        }
        for (const entry of entries) {
            if (!entry.isDirectory())
                continue;
            // Validate plugin directory name
            if (!isValidPluginName(entry.name)) {
                console.warn(`[plugins] skipping plugin with invalid name: ${entry.name}`);
                continue;
            }
            const pluginDir = path.join(this.pluginsDir, entry.name);
            // Verify the plugin dir is actually inside pluginsDir (symlink attack prevention)
            const resolvedPluginDir = fs.realpathSync(pluginDir);
            if (!resolvedPluginDir.startsWith(this.pluginsDir + path.sep)) {
                console.warn(`[plugins] skipping plugin outside plugins dir: ${entry.name}`);
                continue;
            }
            const manifestPath = path.join(pluginDir, 'manifest.json');
            if (!fs.existsSync(manifestPath))
                continue;
            try {
                const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
                // Validate manifest fields
                if (!manifest.name || !isValidPluginName(manifest.name)) {
                    console.warn(`[plugins] skipping plugin with invalid manifest name: ${entry.name}`);
                    continue;
                }
                if (!Array.isArray(manifest.tools)) {
                    console.warn(`[plugins] skipping plugin with invalid tools list: ${entry.name}`);
                    continue;
                }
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
            // Validate tool path is safe - must be relative and within pluginDir
            if (!isToolPathSafe(pluginDir, toolPath)) {
                console.error(`[plugins] rejected tool path outside plugin dir: ${toolPath}`);
                continue;
            }
            const fullPath = path.resolve(pluginDir, toolPath);
            // Final check: ensure resolved path is inside pluginDir
            if (!fullPath.startsWith(pluginDir + path.sep) && fullPath !== pluginDir) {
                console.error(`[plugins] rejected resolved tool path outside plugin dir: ${fullPath}`);
                continue;
            }
            // Only allow .js files (not arbitrary extensions)
            if (!fullPath.endsWith('.js')) {
                console.error(`[plugins] rejected non-.js tool path: ${toolPath}`);
                continue;
            }
            if (!fs.existsSync(fullPath)) {
                console.error(`[plugins] tool file not found: ${fullPath}`);
                continue;
            }
            try {
                // eslint-disable-next-line @typescript-eslint/no-require-imports
                const mod = require(fullPath);
                // Find exported classes that extend BaseTool
                for (const key of Object.keys(mod)) {
                    const Ctor = mod[key];
                    if (typeof Ctor === 'function') {
                        try {
                            const instance = new Ctor();
                            if (instance instanceof base_1.BaseTool) {
                                // Validate the tool has required properties
                                if (!instance.name || !instance.description) {
                                    console.warn(`[plugins] tool missing name/description: ${key}`);
                                    continue;
                                }
                                tools.push(instance);
                            }
                        }
                        catch {
                            // Not a valid BaseTool constructor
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
        if (!isValidPluginName(name)) {
            console.error(`[plugins] invalid plugin name: ${name}. Use alphanumeric characters and hyphens only.`);
            return;
        }
        const pluginDir = path.join(pluginsDir, name);
        fs.mkdirSync(pluginDir, { recursive: true, mode: 0o700 });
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