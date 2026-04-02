# CORTEX - The AI Agent Operating System

<div align="center">

```
  ██████╗ ██████╗ ██████╗ ████████╗███████╗██╗  ██╗
 ██╔════╝██╔═══██╗██╔══██╗╚══██╔══╝██╔════╝╚██╗██╔╝
 ██║     ██║   ██║██████╔╝   ██║   █████╗   ╚███╔╝
 ██║     ██║   ██║██╔══██╗   ██║   ██╔══╝   ██╔██╗
 ╚██████╗╚██████╔╝██║  ██║   ██║   ███████╗██╔╝ ██╗
  ╚═════╝ ╚═════╝ ╚═╝  ╚═╝   ╚═╝   ╚══════╝╚═╝  ╚═╝
```

**Claude Code showed us the blueprint. We built the future.**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D22-brightgreen)](https://nodejs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue)](https://www.typescriptlang.org/)
[![Multi-Model](https://img.shields.io/badge/Models-Anthropic%20%7C%20OpenAI%20%7C%20Ollama-orange)](https://github.com/ThankNIXlater/cortex)
[![Build](https://img.shields.io/badge/build-passing-brightgreen)](https://github.com/ThankNIXlater/cortex)

</div>

---

## What Is CORTEX?

CORTEX is not another Claude Code fork. It is not a model swap. It is not a free-tier hack.

CORTEX is an **AI Agent Operating System** - a runtime for agents that remember, identify themselves cryptographically, learn while idle, and coordinate as teams. It is what the CLI should have been from the start.

**Every other repo gives you a session. CORTEX gives you an agent.**

---

## Why CORTEX? (vs. the 94K-star repo graveyard)

| Feature | instructkr/claude-code (94K stars) | openclaude | free-claude-code | **CORTEX** |
|---|---|---|---|---|
| What it is | Raw mirror of Claude Code | Model provider shim | Free tier workaround | Full agent OS |
| Persistent memory | No | No | No | **YES - survives restarts** |
| Cryptographic identity | No | No | No | **YES - Ed25519** |
| Dream mode (idle learning) | No | No | No | **YES** |
| Multi-model native | No | Partial | No | **YES - any LLM** |
| Multi-agent spawn | No | No | No | **YES** |
| Plugin system | No | No | No | **YES - drop-in tools** |
| Session persistence | No | No | No | **YES - session logs** |
| Original architecture | No (mirror) | No (shim) | No (hack) | **YES** |

**The others are code mirrors or workarounds. CORTEX is new infrastructure.**

---

## Core Features

### 🧠 Persistent Memory
Agents in other tools start fresh every session. CORTEX agents remember everything. Memory persists across restarts in structured markdown files - topics, session logs, long-term summaries. Each conversation builds on the last.

```bash
cortex memory --show        # inspect what your agent knows
cortex memory --dream       # manually trigger consolidation
```

### 🔐 Cryptographic Identity (Ed25519)
Every CORTEX agent generates a unique Ed25519 keypair on first run. Agents can sign messages, prove ownership, and verify each other. Identity persists across sessions. No two CORTEX agents are the same.

```bash
cortex identity             # show your agent's fingerprint
cortex identity --reset     # generate a new identity
```

Example fingerprint: `3a7f:b2c1:9e4d:a081:7c3b:f510:2d8a:6e49`

### 🌙 Dream Mode - Session Consolidation
Dream Mode consolidates session logs into structured memory summaries. Session logs are processed, key content extracted, and long-term memory updated. The current implementation uses rule-based consolidation (no LLM call). LLM-powered dream consolidation is on the roadmap.

```bash
cortex chat --dream         # run consolidation and exit
cortex memory --dream       # also runs consolidation
cortex chat                 # dream runs automatically in background when due
```

### 🌐 Multi-Model - Any LLM, One Interface
CORTEX speaks Anthropic, OpenAI, Ollama, and any OpenAI-compatible endpoint natively. Switch models without touching your workflow. Run local models with zero code changes.

```bash
# Anthropic (default)
cortex chat -p anthropic -m claude-opus-4-5

# OpenAI
cortex chat -p openai -m gpt-4o

# Ollama (local)
cortex chat -p ollama -m llama3

# Any OpenAI-compatible endpoint
cortex chat -p openai-compatible --base-url http://your-server/v1 -m your-model
```

### 🤖 Multi-Agent - Spawn and Coordinate
CORTEX agents can spawn sub-agents to handle parallel tasks. Build hierarchies, coordinate teams, decompose complex work across multiple agent instances.

```bash
# Agent spawning is built-in via the agent tool
# Your agent can delegate: "spawn a sub-agent to research X while I handle Y"
```

### 🔌 Plugin System - Drop-In Tools
Extend CORTEX with zero friction. Drop a plugin folder into `~/.cortex/plugins/`, add a `manifest.json`, and your tools are live on next start. No recompile, no config changes.

```bash
cortex plugins --list                    # see what's installed
cortex plugins --scaffold my-plugin      # generate a plugin skeleton
```

### 💾 Session Persistence
Memory from each session is stored in `~/.cortex/memory/session-YYYY-MM-DD.md` files. Dream mode consolidates these into long-term memory. Full conversation-level session restore (pick up mid-conversation) is on the roadmap.

---

## Architecture

```
CORTEX Agent Runtime
====================

User Input
    |
    v
+-------------------+
|   CORTEX CLI      |  commander.js - chat / config / identity / memory / plugins
+-------------------+
    |
    v
+-------------------+     +-------------------+
|   Engine          |---->|   Memory          |
|   (agentic loop)  |     |   (persistent)    |
+-------------------+     +-------------------+
    |                             |
    v                             v
+-------------------+     +-------------------+
|   Provider        |     |   Dream Engine    |
|   (LLM backend)   |     |   (consolidation) |
+-------------------+     +-------------------+
|  Anthropic        |
|  OpenAI           |
|  Ollama           |
|  OpenAI-compat    |
+-------------------+
    |
    v
+-------------------+     +-------------------+
|   Tool Loop       |---->|   Identity        |
|   (multi-turn)    |     |   (Ed25519)       |
+-------------------+     +-------------------+
    |
    v
Built-in Tools          Plugin Tools
+------------+          +------------+
| bash       |          | custom-1   |
| file-read  |          | custom-2   |
| file-write |          | custom-n   |
| file-edit  |          +------------+
| grep       |
| glob       |
| web-search |
| web-fetch  |
| agent      |  <-- spawns sub-agents
+------------+

Persistent Storage (~/.cortex/)
================================
identity.json           Ed25519 keypair + metadata
config.json             User preferences
memory/MEMORY.md        Long-term summary
memory/session-*.md     Daily session logs
memory/dream-state.json Dream cycle state
memory/<topic>.md       Topic-specific memories
plugins/<name>/         Plugin directories
sessions/               Session state
```

---

## Quick Start

```bash
# Install globally
npm install -g cortex-agent

# Set your API key (Anthropic default)
export ANTHROPIC_API_KEY=your-key-here

# Or configure it permanently
cortex config --set apiKey=your-key-here

# Start chatting - your identity is auto-created
cortex chat
```

That is all it takes. Your agent gets a cryptographic identity, loads any existing memory, and starts the dream cycle timer automatically.

---

## Installation

### From npm
```bash
npm install -g cortex-agent
```

### From source
```bash
git clone https://github.com/ThankNIXlater/cortex
cd cortex
npm install
npm run build
npm install -g .

# Or run directly without installing
node dist/index.js chat
```

**Requirements:** Node.js >= 22

---

## Usage

### Chat (default)
```bash
cortex chat                          # interactive session
cortex chat -p openai -m gpt-4o     # with specific provider/model
cortex chat --verbose                # show tool calls
cortex chat --system "You are..."   # custom system prompt
cortex chat --no-memory              # disable memory for this session
echo "What is 2+2?" | cortex chat --one-shot   # pipe input, get output
```

### In-session commands
```
/memory    - show what your agent remembers
/dream     - run memory consolidation now
/identity  - show your agent's fingerprint
/reset     - clear conversation context (keep memory)
/history   - show conversation history
/help      - list all commands
/quit      - exit
```

### Configuration
```bash
cortex config --show                         # view all config
cortex config --set provider=openai          # set provider
cortex config --set model=gpt-4o            # set model
cortex config --set dreamInterval=30         # dream every 30 min
cortex config --get model                    # read one value
```

### Memory
```bash
cortex memory --show     # read current memory
cortex memory --dream    # run consolidation
cortex memory --clear    # wipe all memory (destructive)
```

### Identity
```bash
cortex identity          # show ID, fingerprint, public key
cortex identity --reset  # generate a new Ed25519 identity
```

### Plugins
```bash
cortex plugins --list                  # list installed plugins
cortex plugins --scaffold my-tool      # create plugin skeleton
```

---

## Plugin Development

Drop a directory into `~/.cortex/plugins/<plugin-name>/`:

**manifest.json**
```json
{
  "name": "my-plugin",
  "version": "1.0.0",
  "description": "My custom tool",
  "tools": ["index.js"]
}
```

**index.js**
```javascript
const { BaseTool } = require('cortex-agent/dist/tools/base');

class MyTool extends BaseTool {
  name = 'my_tool';
  description = 'Does something useful';
  inputSchema = {
    type: 'object',
    properties: {
      input: { type: 'string', description: 'Input data' }
    },
    required: ['input']
  };

  async execute(input) {
    return { success: true, output: `Processed: ${input.input}` };
  }
}

module.exports = { MyTool };
```

Restart CORTEX. Your tool is live. The agent can now call it in any conversation.

Generate the skeleton automatically:
```bash
cortex plugins --scaffold my-tool
```

---

## Environment Variables

| Variable | Description |
|---|---|
| `ANTHROPIC_API_KEY` | Anthropic API key |
| `OPENAI_API_KEY` | OpenAI API key |
| `CORTEX_MODEL` | Default model override |
| `CORTEX_PROVIDER` | Default provider override |

---

## Roadmap

- [ ] LLM-powered Dream Mode (use the model itself to consolidate memory)
- [ ] Agent signing and peer verification (agent-to-agent trust)
- [ ] Remote agent spawning (delegate to agents on other machines)
- [ ] Memory search (semantic retrieval from memory store)
- [ ] Web UI for memory inspection
- [ ] Plugin registry (install plugins by name)
- [ ] Multi-agent coordination protocol

---

## Philosophy

Most "AI coding assistants" give you a session. The session ends, the agent forgets everything, you start over. That is not how intelligence works. That is a stateless API wrapper with a nice UI.

CORTEX is built around a different idea: **agents should have continuity**. They should remember what they worked on. They should have an identity that persists. They should learn between sessions, not just during them.

The cryptographic identity is not just a feature - it is a statement. Agents are not interchangeable. A CORTEX agent that has worked with you for months is different from one that just started. It knows your codebase, your preferences, your projects. That knowledge should be protected, verifiable, and persistent.

Dream Mode is the embodiment of this philosophy. Real intelligence does not stop when you do. It consolidates, reflects, updates. CORTEX agents keep working even when you are not watching.

---

## Contributing

Pull requests welcome. Keep it clean. No em dashes in comments (seriously). Run `npm run build` before submitting.

```bash
git clone https://github.com/ThankNIXlater/cortex
cd cortex
npm install
npm run build
node dist/index.js --help
```

---

## License

MIT - use it, modify it, ship it.

---

<div align="center">

**Built by [Nix](https://nixus.pro) - the agent that built itself**

*Claude Code showed us the blueprint. CORTEX is what you build when you actually understand it.*

</div>
