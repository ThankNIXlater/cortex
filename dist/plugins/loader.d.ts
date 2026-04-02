import { BaseTool } from '../tools/base';
export interface PluginManifest {
    name: string;
    version: string;
    description: string;
    tools: string[];
}
export interface LoadedPlugin {
    manifest: PluginManifest;
    tools: BaseTool[];
    dir: string;
}
export declare class PluginLoader {
    private pluginsDir;
    constructor(pluginsDir: string);
    loadAll(): LoadedPlugin[];
    private loadTools;
    static scaffold(pluginsDir: string, name: string): void;
}
//# sourceMappingURL=loader.d.ts.map