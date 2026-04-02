import * as fs from 'fs';
import * as path from 'path';
import { BaseTool } from '../tools/base';

export interface PluginManifest {
  name: string;
  version: string;
  description: string;
  tools: string[]; // relative paths to tool modules
}

export interface LoadedPlugin {
  manifest: PluginManifest;
  tools: BaseTool[];
  dir: string;
}

export class PluginLoader {
  private pluginsDir: string;

  constructor(pluginsDir: string) {
    this.pluginsDir = pluginsDir;
  }

  loadAll(): LoadedPlugin[] {
    if (!fs.existsSync(this.pluginsDir)) {
      return [];
    }

    const plugins: LoadedPlugin[] = [];
    const entries = fs.readdirSync(this.pluginsDir, { withFileTypes: true });

    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const pluginDir = path.join(this.pluginsDir, entry.name);
      const manifestPath = path.join(pluginDir, 'manifest.json');

      if (!fs.existsSync(manifestPath)) continue;

      try {
        const manifest: PluginManifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
        const tools = this.loadTools(pluginDir, manifest.tools);

        plugins.push({ manifest, tools, dir: pluginDir });
        console.log(`[plugins] loaded: ${manifest.name} (${tools.length} tools)`);
      } catch (err: unknown) {
        const error = err as { message?: string };
        console.error(`[plugins] failed to load ${entry.name}: ${error.message}`);
      }
    }

    return plugins;
  }

  private loadTools(pluginDir: string, toolPaths: string[]): BaseTool[] {
    const tools: BaseTool[] = [];

    for (const toolPath of toolPaths) {
      const fullPath = path.join(pluginDir, toolPath);
      try {
        const mod = require(fullPath) as Record<string, unknown>;
        // Find exported classes that extend BaseTool
        for (const key of Object.keys(mod)) {
          const Ctor = mod[key];
          if (typeof Ctor === 'function') {
            const instance = new (Ctor as new () => BaseTool)();
            if (instance instanceof BaseTool) {
              tools.push(instance);
            }
          }
        }
      } catch (err: unknown) {
        const error = err as { message?: string };
        console.error(`[plugins] failed to load tool ${toolPath}: ${error.message}`);
      }
    }

    return tools;
  }

  // Create a sample plugin skeleton
  static scaffold(pluginsDir: string, name: string): void {
    const pluginDir = path.join(pluginsDir, name);
    fs.mkdirSync(pluginDir, { recursive: true });

    const manifest: PluginManifest = {
      name,
      version: '0.1.0',
      description: `${name} plugin for CORTEX`,
      tools: ['index.js'],
    };

    fs.writeFileSync(
      path.join(pluginDir, 'manifest.json'),
      JSON.stringify(manifest, null, 2)
    );

    fs.writeFileSync(
      path.join(pluginDir, 'index.js'),
      `const { BaseTool } = require('cortex-agent/dist/tools/base');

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
`
    );

    console.log(`[plugins] scaffolded plugin: ${pluginDir}`);
  }
}
