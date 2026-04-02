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

// Validate that a plugin name is safe (alphanumeric + hyphens only)
function isValidPluginName(name: string): boolean {
  return /^[a-zA-Z0-9][a-zA-Z0-9\-_]{0,63}$/.test(name);
}

// Validate that a tool path stays within its plugin directory
function isToolPathSafe(pluginDir: string, toolRelativePath: string): boolean {
  // Disallow absolute paths
  if (path.isAbsolute(toolRelativePath)) return false;
  // Resolve and check containment
  const resolved = path.resolve(pluginDir, toolRelativePath);
  return resolved.startsWith(pluginDir + path.sep) || resolved === pluginDir;
}

export class PluginLoader {
  private pluginsDir: string;

  constructor(pluginsDir: string) {
    this.pluginsDir = path.resolve(pluginsDir);
  }

  loadAll(): LoadedPlugin[] {
    if (!fs.existsSync(this.pluginsDir)) {
      return [];
    }

    const plugins: LoadedPlugin[] = [];
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(this.pluginsDir, { withFileTypes: true });
    } catch (err: unknown) {
      const error = err as { message?: string };
      console.error(`[plugins] failed to read plugins dir: ${error.message}`);
      return [];
    }

    for (const entry of entries) {
      if (!entry.isDirectory()) continue;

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

      if (!fs.existsSync(manifestPath)) continue;

      try {
        const manifest: PluginManifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));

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
        const mod = require(fullPath) as Record<string, unknown>;
        // Find exported classes that extend BaseTool
        for (const key of Object.keys(mod)) {
          const Ctor = mod[key];
          if (typeof Ctor === 'function') {
            try {
              const instance = new (Ctor as new () => BaseTool)();
              if (instance instanceof BaseTool) {
                // Validate the tool has required properties
                if (!instance.name || !instance.description) {
                  console.warn(`[plugins] tool missing name/description: ${key}`);
                  continue;
                }
                tools.push(instance);
              }
            } catch {
              // Not a valid BaseTool constructor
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
    if (!isValidPluginName(name)) {
      console.error(`[plugins] invalid plugin name: ${name}. Use alphanumeric characters and hyphens only.`);
      return;
    }

    const pluginDir = path.join(pluginsDir, name);
    fs.mkdirSync(pluginDir, { recursive: true, mode: 0o700 });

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
