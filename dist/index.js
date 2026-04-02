#!/usr/bin/env node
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
const readline = __importStar(require("readline"));
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const commander_1 = require("commander");
const config_1 = require("./utils/config");
const format_1 = require("./utils/format");
const identity_1 = require("./core/identity");
const memory_1 = require("./core/memory");
const dream_1 = require("./core/dream");
const provider_1 = require("./core/provider");
const engine_1 = require("./core/engine");
const loader_1 = require("./plugins/loader");
const bash_1 = require("./tools/bash");
const fileRead_1 = require("./tools/fileRead");
const fileWrite_1 = require("./tools/fileWrite");
const fileEdit_1 = require("./tools/fileEdit");
const grep_1 = require("./tools/grep");
const glob_1 = require("./tools/glob");
const webSearch_1 = require("./tools/webSearch");
const webFetch_1 = require("./tools/webFetch");
const agent_1 = require("./tools/agent");
const program = new commander_1.Command();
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
    const config = (0, config_1.loadConfig)();
    // Override config with CLI flags
    if (options.provider)
        config.provider = options.provider;
    if (options.model)
        config.model = options.model;
    if (options.apiKey)
        config.apiKey = options.apiKey;
    if (options.baseUrl)
        config.baseUrl = options.baseUrl;
    (0, config_1.ensureDirs)(config);
    const identity = (0, identity_1.loadOrCreateIdentity)();
    const memory = new memory_1.Memory(config.memoryDir);
    const dreamEngine = new dream_1.DreamEngine(memory, config.memoryDir);
    // Dream-only mode
    if (options.dream) {
        console.log(format_1.Colors.dream('[dream] running memory consolidation...'));
        await dreamEngine.dream(true);
        console.log(format_1.Colors.dream('[dream] done'));
        return;
    }
    // Print banner unless one-shot
    if (!options.oneShot) {
        console.log(format_1.Colors.identity((0, format_1.banner)()));
        console.log((0, format_1.formatIdentity)(identity.fingerprint));
        if (options.noMemory !== true) {
            console.log((0, format_1.formatMemoryLoad)(memory.getFragmentCount()));
        }
        console.log(format_1.Colors.dim(`provider: ${config.provider} | model: ${config.model}`));
        console.log(format_1.Colors.dim('Type your message. Commands: /quit /reset /memory /dream /identity'));
        console.log();
    }
    // Build provider
    const provider = (0, provider_1.createProvider)({
        provider: config.provider,
        model: config.model,
        apiKey: config.apiKey,
        baseUrl: config.baseUrl,
        maxTokens: config.maxTokens,
        temperature: config.temperature,
    });
    // Load built-in tools
    const builtinTools = [
        new bash_1.BashTool(),
        new fileRead_1.FileReadTool(),
        new fileWrite_1.FileWriteTool(),
        new fileEdit_1.FileEditTool(),
        new grep_1.GrepTool(),
        new glob_1.GlobTool(),
        new webSearch_1.WebSearchTool(),
        new webFetch_1.WebFetchTool(),
        new agent_1.AgentTool(),
    ];
    // Load plugins
    const pluginLoader = new loader_1.PluginLoader(config.pluginsDir);
    const plugins = pluginLoader.loadAll();
    const pluginTools = plugins.flatMap(p => p.tools);
    const allTools = [...builtinTools, ...pluginTools];
    // Build engine
    const engine = new engine_1.Engine({
        provider,
        memory: options.noMemory ? new memory_1.Memory('/tmp/cortex-no-memory') : memory,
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
        }
        catch (err) {
            const error = err;
            console.error(`Error: ${error.message}`);
            process.exit(1);
        }
        return;
    }
    // Check if dream is due
    if (dreamEngine.shouldDream(config.dreamInterval)) {
        console.log((0, format_1.formatDream)('background consolidation running...'));
        dreamEngine.dream(false).catch(() => { });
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
    const config = (0, config_1.loadConfig)();
    if (options.show) {
        const safe = { ...config, apiKey: config.apiKey ? '***' : undefined };
        console.log(JSON.stringify(safe, null, 2));
        return;
    }
    if (options.get) {
        const val = config[options.get];
        console.log(val ?? '(not set)');
        return;
    }
    if (options.set) {
        const [key, ...rest] = options.set.split('=');
        const value = rest.join('=');
        (0, config_1.saveConfig)({ [key]: value });
        console.log(format_1.Colors.success(`Set ${key} = ${key === 'apiKey' ? '***' : value}`));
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
        console.log(format_1.Colors.warning('Identity reset. A new identity will be generated on next run.'));
        return;
    }
    const identity = (0, identity_1.loadOrCreateIdentity)();
    console.log(format_1.Colors.identity('## CORTEX Agent Identity'));
    console.log(`ID:          ${identity.id}`);
    console.log(`Fingerprint: ${identity.fingerprint}`);
    console.log(`Created:     ${identity.createdAt}`);
    console.log(`Version:     ${identity.version}`);
    console.log(`\nPublic Key (Ed25519):`);
    console.log(format_1.Colors.dim(identity.publicKey));
});
program
    .command('memory')
    .description('Inspect or manage agent memory')
    .option('--show', 'Show current memory contents')
    .option('--dream', 'Run dream consolidation now')
    .option('--clear', 'Clear all memory (destructive!)')
    .action(async (options) => {
    const config = (0, config_1.loadConfig)();
    (0, config_1.ensureDirs)(config);
    const memory = new memory_1.Memory(config.memoryDir);
    if (options.show) {
        const context = memory.getContext();
        if (!context) {
            console.log(format_1.Colors.dim('No memory yet. Start chatting to build memory.'));
        }
        else {
            console.log(format_1.Colors.memory('## Agent Memory'));
            console.log(context);
        }
        return;
    }
    if (options.dream) {
        const dreamEngine = new dream_1.DreamEngine(memory, config.memoryDir);
        await dreamEngine.dream(true);
        return;
    }
    if (options.clear) {
        try {
            const files = fs.readdirSync(config.memoryDir);
            let cleared = 0;
            const errors = [];
            for (const f of files) {
                try {
                    fs.unlinkSync(path.join(config.memoryDir, f));
                    cleared++;
                }
                catch (err) {
                    const error = err;
                    errors.push(`${f}: ${error.message}`);
                }
            }
            if (errors.length > 0) {
                console.log(format_1.Colors.warning(`Memory partially cleared (${cleared} files). Errors:\n${errors.join('\n')}`));
            }
            else {
                console.log(format_1.Colors.warning(`Memory cleared (${cleared} files).`));
            }
        }
        catch (err) {
            const error = err;
            console.error(format_1.Colors.error(`Failed to clear memory: ${error.message}`));
        }
        return;
    }
    const count = memory.getFragmentCount();
    const dreamEngine = new dream_1.DreamEngine(memory, config.memoryDir);
    const stats = dreamEngine.getStats();
    console.log(format_1.Colors.memory('## Memory Status'));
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
    const config = (0, config_1.loadConfig)();
    (0, config_1.ensureDirs)(config);
    if (options.list) {
        const loader = new loader_1.PluginLoader(config.pluginsDir);
        const plugins = loader.loadAll();
        if (plugins.length === 0) {
            console.log(format_1.Colors.dim(`No plugins installed. Drop them in: ${config.pluginsDir}`));
        }
        else {
            for (const p of plugins) {
                console.log(`${format_1.Colors.bold(p.manifest.name)} v${p.manifest.version} - ${p.manifest.description}`);
                console.log(format_1.Colors.dim(`  Tools: ${p.tools.map(t => t.name).join(', ')}`));
            }
        }
        return;
    }
    if (options.scaffold) {
        loader_1.PluginLoader.scaffold(config.pluginsDir, options.scaffold);
        return;
    }
    program.help();
});
async function runRepl(engine, memory, dreamEngine, config, identity) {
    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout,
        terminal: true,
    });
    const prompt = () => {
        rl.question((0, format_1.promptLine)(config.model), async (input) => {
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
                process.stdout.write(format_1.Colors.dim('  ...thinking\n'));
                const result = await engine.process(trimmed);
                console.log('\n' + format_1.Colors.agent(result.response) + '\n');
                if (result.toolsUsed.length > 0) {
                    console.log(format_1.Colors.dim(`[tools: ${result.toolsUsed.join(', ')} | tokens: ${result.tokenUsage.input}in/${result.tokenUsage.output}out]`));
                }
            }
            catch (err) {
                const error = err;
                console.error(format_1.Colors.error(`Error: ${error.message}`));
                if (error.message?.includes('API') || error.message?.includes('key')) {
                    console.log(format_1.Colors.dim('Tip: Set your API key with: cortex config --set apiKey=YOUR_KEY'));
                    console.log(format_1.Colors.dim('     Or export ANTHROPIC_API_KEY=YOUR_KEY'));
                }
            }
            prompt();
        });
    };
    rl.on('close', () => {
        console.log('\n' + format_1.Colors.dim('Session ended. Memory saved.'));
        process.exit(0);
    });
    prompt();
}
async function handleCommand(input, engine, memory, dreamEngine, _config, identity, rl) {
    const [cmd, ...args] = input.slice(1).split(' ');
    switch (cmd) {
        case 'quit':
        case 'exit':
        case 'q':
            rl.close();
            break;
        case 'reset':
            engine.resetConversation();
            console.log(format_1.Colors.dim('[context cleared]'));
            break;
        case 'memory':
            console.log(format_1.Colors.memory(memory.getContext() || '(no memory yet)'));
            break;
        case 'dream':
            console.log((0, format_1.formatDream)('running now...'));
            await dreamEngine.dream(true);
            break;
        case 'identity':
            console.log((0, format_1.formatIdentity)(identity.fingerprint));
            console.log(format_1.Colors.dim(`ID: ${identity.id}`));
            break;
        case 'help':
            console.log(format_1.Colors.bold('Commands:'));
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
                const color = msg.role === 'user' ? format_1.Colors.user : format_1.Colors.agent;
                console.log(color(`[${msg.role}] ${msg.content.slice(0, 200)}`));
            }
            break;
        default:
            console.log(format_1.Colors.error(`Unknown command: /${cmd}. Type /help for available commands.`));
    }
    void args;
}
async function readStdin() {
    return new Promise((resolve) => {
        // Handle case where stdin is a TTY (no piped input) - check BEFORE registering handlers
        if (process.stdin.isTTY) {
            resolve('');
            return;
        }
        let data = '';
        process.stdin.setEncoding('utf-8');
        process.stdin.on('data', (chunk) => { data += chunk; });
        process.stdin.on('end', () => resolve(data));
        process.stdin.on('error', () => resolve(data));
    });
}
program.parse(process.argv);
//# sourceMappingURL=index.js.map