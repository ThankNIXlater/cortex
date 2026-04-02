import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';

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
  dreamInterval: number; // minutes between dream cycles
  sessionPersist: boolean;
}

const DEFAULT_CONFIG: CortexConfig = {
  provider: 'anthropic',
  model: 'claude-opus-4-5',
  maxTokens: 8192,
  temperature: 0.7,
  memoryDir: path.join(os.homedir(), '.cortex', 'memory'),
  pluginsDir: path.join(os.homedir(), '.cortex', 'plugins'),
  dreamInterval: 60,
  sessionPersist: true,
};

export function getCortexDir(): string {
  return path.join(os.homedir(), '.cortex');
}

export function getConfigPath(): string {
  return path.join(getCortexDir(), 'config.json');
}

export function loadConfig(): CortexConfig {
  const configPath = getConfigPath();
  if (!fs.existsSync(configPath)) {
    return { ...DEFAULT_CONFIG };
  }
  try {
    const raw = fs.readFileSync(configPath, 'utf-8');
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_CONFIG, ...parsed };
  } catch {
    return { ...DEFAULT_CONFIG };
  }
}

export function saveConfig(config: Partial<CortexConfig>): void {
  const cortexDir = getCortexDir();
  if (!fs.existsSync(cortexDir)) {
    fs.mkdirSync(cortexDir, { recursive: true });
  }
  const existing = loadConfig();
  const merged = { ...existing, ...config };
  fs.writeFileSync(getConfigPath(), JSON.stringify(merged, null, 2));
}

export function ensureDirs(config: CortexConfig): void {
  const dirs = [
    getCortexDir(),
    config.memoryDir,
    config.pluginsDir,
    path.join(getCortexDir(), 'sessions'),
  ];
  for (const d of dirs) {
    if (!fs.existsSync(d)) {
      fs.mkdirSync(d, { recursive: true });
    }
  }
}
