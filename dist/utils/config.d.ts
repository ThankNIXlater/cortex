export interface CortexConfig {
    provider: string;
    model: string;
    apiKey?: string;
    baseUrl?: string;
    maxTokens: number;
    temperature: number;
    systemPrompt?: string;
    memoryDir: string;
    pluginsDir: string;
    dreamInterval: number;
    sessionPersist: boolean;
}
export declare function getCortexDir(): string;
export declare function getConfigPath(): string;
export declare function loadConfig(): CortexConfig;
export declare function saveConfig(config: Partial<CortexConfig>): void;
export declare function ensureDirs(config: CortexConfig): void;
//# sourceMappingURL=config.d.ts.map