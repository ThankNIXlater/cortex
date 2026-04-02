#!/usr/bin/env node

import * as readline from 'readline';
import * as fs from 'fs';
import * as path from 'path';
import { Command } from 'commander';
import chalk from 'chalk';

import { loadConfig, saveConfig, ensureDirs, CortexConfig } from './utils/config';
import { banner, Colors, formatIdentity, formatMemoryLoad, formatDream, promptLine } from './utils/format';
import { loadOrCreateIdentity } from './core/identity';
import { Memory } from './core/memory';
import { DreamEngine } from './core/dream';
import { createProvider } from './core/provider';
import { Engine } from './core/engine';
import { PluginLoader } from './plugins/loader';

import { BashTool } from './tools/bash';
import { FileReadTool } from './tools/fileRead';
import { FileWriteTool } from './tools/fileWrite';
import { FileEditTool } from './tools/fileEdit';
import { GrepTool } from './tools/grep';
import { GlobTool } from './tools/glob';
import { WebSearchTool } from './tools/webSearch';
import { WebFetchTool } from './tools/webFetch';
import { AgentTool } from './tools/agent';
import { BaseTool } from './tools/base';

const program = new Command();

program
  .name('cortex')
  .description('CORTEX - AI Agent Operating System. Memory. Identity. Multi-model. Multi-agent.')
  .version('0.1.0');

program
  .command('chat', { isDefault: true })
  .description('Start an interactive chat session')
  .option('-p, --provider <provider>', 'AI provider (anthropic, openai, ollama)')
  .option('-m, --model <model>', 'Model to use')
  .option('-k, --api-key <key>', 'API key (or set via env var)')
  .option('-u, --base-url <url>', 'Custom base URL (for OpenAI-compatible endpoints)')
  .option('-v, --verbose', 'Show tool calls and debug info')
  .option('--one-shot', 'Read one message from stdin, respond, and exit')
  .option('--system <prompt>', 'Custom system prompt')
  .option('--no-memory', 'Disable memory loading for this session')
  .option('--dream', 'Run dream consolidation and exit')
  .action(async (options) => {
    const config = loadConfig();

    // Override config with CLI flags
    if (options.provider) config.provider = options.provider;
    if (options.model) config.model = options.model;
    if (options.apiKey) config.apiKey = options.apiKey;
    if (options.baseUrl) config.baseUrl = options.baseUrl;

    ensureDirs(config);

    const identity = loadOrCreateIdentity();
    const memory = new Memory(config.memoryDir);
    const dreamEngine = new DreamEngine(memory, config.memoryDir);

    // Dream-only mode
    if (options.dream) {
      console.log(Colors.dream('[dream] running memory consolidation...'));
      await dreamEngine.dream(true);
      console.log(Colors.dream('[dream] done'));
      return;
    }

    // Print banner unless one-shot
    if (!options.oneShot) {
      console.log(Colors.identity(banner()));
      console.log(formatIdentity(identity.fingerprint));
      if (options.noMemory !== true) {
        console.log(formatMemoryLoad(memory.getFragmentCount()));
      }
      console.log(Colors.dim(`provider: ${config.provider} | model: ${config.model}`));
      console.log(Colors.dim('Type your message. Commands: /quit /reset /memory /dream /identity'));
      console.log();
    }

    // Build provider
    const provider = createProvider({
      provider: config.provider,
      model: config.model,
      apiKey: config.apiKey,
      baseUrl: config.baseUrl,
      maxTokens: config.maxTokens,
      temperature: config.temperature,
    });

    // Load built-in tools
    const builtinTools: BaseTool[] = [
      new BashTool(),
      new FileReadTool(),
      new FileWriteTool(),
      new FileEditTool(),
      new GrepTool(),
      new GlobTool(),
      new WebSearchTool(),
      new WebFetchTool(),
      new AgentTool(),
    ];

    // Load plugins
    const pluginLoader = new PluginLoader(config.pluginsDir);
    const plugins = pluginLoader.loadAll();
    const pluginTools = plugins.flatMap(p => p.tools);

    const allTools = [...builtinTools, ...pluginTools];

    // Build engine
    const engine = new Engine({
      provider,
      memory: options.noMemory ? new Memory('/tmp/cortex-no-memory') : memory,
      identity,
      tools: allTools,
      systemPrompt: options.system ?? config.systemPrompt,
      verbose: options.verbose ?? false,
    });

    // One-shot mode: read stdin, respond, exit
    if (options.oneShot) {
      const input = await readStdin();
      if (!input.trim()) {
        process.exit(0);
      }
      try {
        const result = await engine.process(input.trim());
        console.log(result.response);
      } catch (err: unknown) {
        const error = err as { message?: string };
        console.error(`Error: ${error.message}`);
        process.exit(1);
      }
      return;
    }

    // Check if dream is due
    if (dreamEngine.shouldDream(config.dreamInterval)) {
      console.log(formatDream('background consolidation running...'));
      dreamEngine.dream(false).catch(() => {});
    }

    // Interactive REPL
    await runRepl(engine, memory, dreamEngine, config, identity);
  });

program
  .command('config')
  .description('View or set configuration')
  .option('--set <key=value>', 'Set a config value')
  .option('--get <key>', 'Get a config value')
  .option('--show', 'Show all config')
  .action((options) => {
    const config = loadConfig();

    if (options.show) {
      const safe = { ...config, apiKey: config.apiKey ? '***' : undefined };
      console.log(JSON.stringify(safe, null, 2));
      return;
    }

    if (options.get) {
      const val = (config as unknown as Record<string, unknown>)[options.get];
      console.log(val ?? '(not set)');
      return;
    }

    if (options.set) {
      const [key, ...rest] = options.set.split('=');
      const value = rest.join('=');
      saveConfig({ [key]: value } as Partial<CortexConfig>);
      console.log(Colors.success(`Set ${key} = ${key === 'apiKey' ? '***' : value}`));
      return;
    }

    program.help();
  });

program
  .command('identity')
  .description('Show or reset agent identity')
  .option('--reset', 'Generate a new Ed25519 identity')
  .action((options) => {
    if (options.reset) {
      const identityPath = path.join(require('os').homedir(), '.cortex', 'identity.json');
      if (fs.existsSync(identityPath)) {
        fs.unlinkSync(identityPath);
      }
      console.log(Colors.warning('Identity reset. A new identity will be generated on next run.'));
      return;
    }

    const identity = loadOrCreateIdentity();
    console.log(Colors.identity('## CORTEX Agent Identity'));
    console.log(`ID:          ${identity.id}`);
    console.log(`Fingerprint: ${identity.fingerprint}`);
    console.log(`Created:     ${identity.createdAt}`);
    console.log(`Version:     ${identity.version}`);
    console.log(`\nPublic Key (Ed25519):`);
    console.log(Colors.dim(identity.publicKey));
  });

program
  .command('memory')
  .description('Inspect or manage agent memory')
  .option('--show', 'Show current memory contents')
  .option('--dream', 'Run dream consolidation now')
  .option('--clear', 'Clear all memory (destructive!)')
  .action(async (options) => {
    const config = loadConfig();
    ensureDirs(config);
    const memory = new Memory(config.memoryDir);

    if (options.show) {
      const context = memory.getContext();
      if (!context) {
        console.log(Colors.dim('No memory yet. Start chatting to build memory.'));
      } else {
        console.log(Colors.memory('## Agent Memory'));
        console.log(context);
      }
      return;
    }

    if (options.dream) {
      const dreamEngine = new DreamEngine(memory, config.memoryDir);
      await dreamEngine.dream(true);
      return;
    }

    if (options.clear) {
      try {
        const files = fs.readdirSync(config.memoryDir);
        let cleared = 0;
        const errors: string[] = [];
        for (const f of files) {
          try {
            fs.unlinkSync(path.join(config.memoryDir, f));
            cleared++;
          } catch (err: unknown) {
            const error = err as { message?: string };
            errors.push(`${f}: ${error.message}`);
          }
        }
        if (errors.length > 0) {
          console.log(Colors.warning(`Memory partially cleared (${cleared} files). Errors:\n${errors.join('\n')}`));
        } else {
          console.log(Colors.warning(`Memory cleared (${cleared} files).`));
        }
      } catch (err: unknown) {
        const error = err as { message?: string };
        console.error(Colors.error(`Failed to clear memory: ${error.message}`));
      }
      return;
    }

    const count = memory.getFragmentCount();
    const dreamEngine = new DreamEngine(memory, config.memoryDir);
    const stats = dreamEngine.getStats();
    console.log(Colors.memory('## Memory Status'));
    console.log(`Fragments:  ${count}`);
    console.log(`Dream runs: ${stats.dreamCount}`);
    console.log(`Last dream: ${stats.lastDream}`);
    console.log(`Days since: ${stats.daysSince}`);
  });

program
  .command('plugins')
  .description('Manage CORTEX plugins')
  .option('--list', 'List installed plugins')
  .option('--scaffold <name>', 'Create a new plugin skeleton')
  .action((options) => {
    const config = loadConfig();
    ensureDirs(config);

    if (options.list) {
      const loader = new PluginLoader(config.pluginsDir);
      const plugins = loader.loadAll();
      if (plugins.length === 0) {
        console.log(Colors.dim(`No plugins installed. Drop them in: ${config.pluginsDir}`));
      } else {
        for (const p of plugins) {
          console.log(`${Colors.bold(p.manifest.name)} v${p.manifest.version} - ${p.manifest.description}`);
          console.log(Colors.dim(`  Tools: ${p.tools.map(t => t.name).join(', ')}`));
        }
      }
      return;
    }

    if (options.scaffold) {
      PluginLoader.scaffold(config.pluginsDir, options.scaffold);
      return;
    }

    program.help();
  });

async function runRepl(
  engine: Engine,
  memory: Memory,
  dreamEngine: DreamEngine,
  config: CortexConfig,
  identity: ReturnType<typeof loadOrCreateIdentity>
): Promise<void> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: true,
  });

  const prompt = () => {
    rl.question(promptLine(config.model), async (input) => {
      const trimmed = input.trim();

      if (!trimmed) {
        prompt();
        return;
      }

      // Handle slash commands
      if (trimmed.startsWith('/')) {
        await handleCommand(trimmed, engine, memory, dreamEngine, config, identity, rl);
        prompt();
        return;
      }

      try {
        process.stdout.write(Colors.dim('  ...thinking\n'));
        const result = await engine.process(trimmed);

        console.log('\n' + Colors.agent(result.response) + '\n');

        if (result.toolsUsed.length > 0) {
          console.log(Colors.dim(`[tools: ${result.toolsUsed.join(', ')} | tokens: ${result.tokenUsage.input}in/${result.tokenUsage.output}out]`));
        }
      } catch (err: unknown) {
        const error = err as { message?: string };
        console.error(Colors.error(`Error: ${error.message}`));
        if (error.message?.includes('API') || error.message?.includes('key')) {
          console.log(Colors.dim('Tip: Set your API key with: cortex config --set apiKey=YOUR_KEY'));
          console.log(Colors.dim('     Or export ANTHROPIC_API_KEY=YOUR_KEY'));
        }
      }

      prompt();
    });
  };

  rl.on('close', () => {
    console.log('\n' + Colors.dim('Session ended. Memory saved.'));
    process.exit(0);
  });

  prompt();
}

async function handleCommand(
  input: string,
  engine: Engine,
  memory: Memory,
  dreamEngine: DreamEngine,
  _config: CortexConfig,
  identity: ReturnType<typeof loadOrCreateIdentity>,
  rl: readline.Interface
): Promise<void> {
  const [cmd, ...args] = input.slice(1).split(' ');

  switch (cmd) {
    case 'quit':
    case 'exit':
    case 'q':
      rl.close();
      break;

    case 'reset':
      engine.resetConversation();
      console.log(Colors.dim('[context cleared]'));
      break;

    case 'memory':
      console.log(Colors.memory(memory.getContext() || '(no memory yet)'));
      break;

    case 'dream':
      console.log(formatDream('running now...'));
      await dreamEngine.dream(true);
      break;

    case 'identity':
      console.log(formatIdentity(identity.fingerprint));
      console.log(Colors.dim(`ID: ${identity.id}`));
      break;

    case 'help':
      console.log(Colors.bold('Commands:'));
      console.log('  /quit      - Exit CORTEX');
      console.log('  /reset     - Clear conversation context');
      console.log('  /memory    - Show current memory');
      console.log('  /dream     - Run memory consolidation');
      console.log('  /identity  - Show agent identity');
      console.log('  /history   - Show conversation history');
      console.log('  /help      - Show this help');
      break;

    case 'history':
      const conv = engine.getConversation();
      for (const msg of conv) {
        const color = msg.role === 'user' ? Colors.user : Colors.agent;
        console.log(color(`[${msg.role}] ${msg.content.slice(0, 200)}`));
      }
      break;

    default:
      console.log(Colors.error(`Unknown command: /${cmd}. Type /help for available commands.`));
  }

  void args;
}

async function readStdin(): Promise<string> {
  return new Promise((resolve) => {
    // Handle case where stdin is a TTY (no piped input) - check BEFORE registering handlers
    if (process.stdin.isTTY) {
      resolve('');
      return;
    }

    let data = '';
    process.stdin.setEncoding('utf-8');
    process.stdin.on('data', (chunk: string) => { data += chunk; });
    process.stdin.on('end', () => resolve(data));
    process.stdin.on('error', () => resolve(data));
  });
}

program.parse(process.argv);
