"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WebSearchTool = void 0;
const base_1 = require("./base");
class WebSearchTool extends base_1.BaseTool {
    name = 'web_search';
    description = 'Search the web using DuckDuckGo instant answers API. Returns search results with titles, URLs, and snippets.';
    inputSchema = {
        type: 'object',
        properties: {
            query: {
                type: 'string',
                description: 'Search query',
            },
            count: {
                type: 'number',
                description: 'Number of results to return (default: 5)',
            },
        },
        required: ['query'],
    };
    async execute(input) {
        const query = input.query;
        if (!query || typeof query !== 'string' || !query.trim()) {
            return this.failure('query must be a non-empty string');
        }
        const rawCount = input.count ?? 5;
        // Clamp count to valid range
        const count = Math.max(1, Math.min(20, rawCount));
        try {
            // DuckDuckGo instant answer API (no key required)
            const encoded = encodeURIComponent(query);
            const url = `https://api.duckduckgo.com/?q=${encoded}&format=json&no_html=1&skip_disambig=1`;
            const response = await fetch(url, {
                headers: { 'User-Agent': 'CORTEX-Agent/0.1' },
            });
            if (!response.ok) {
                return this.failure(`Search request failed: ${response.status}`);
            }
            const data = await response.json();
            const results = [];
            if (data.AbstractText) {
                results.push(`### Summary\n${data.AbstractText}\nSource: ${data.AbstractURL}`);
            }
            const topics = data.RelatedTopics ?? [];
            let added = 0;
            for (const topic of topics) {
                if (added >= count)
                    break;
                if (topic.FirstURL && topic.Text) {
                    results.push(`- ${topic.Text}\n  ${topic.FirstURL}`);
                    added++;
                }
                else if (topic.Topics) {
                    for (const sub of topic.Topics) {
                        if (added >= count)
                            break;
                        if (sub.FirstURL && sub.Text) {
                            results.push(`- ${sub.Text}\n  ${sub.FirstURL}`);
                            added++;
                        }
                    }
                }
            }
            if (results.length === 0) {
                return this.success(`No results found for: "${query}". Try rephrasing your search.`);
            }
            return this.success(results.join('\n\n'));
        }
        catch (err) {
            const error = err;
            return this.failure(`Search failed: ${error.message}`);
        }
    }
}
exports.WebSearchTool = WebSearchTool;
//# sourceMappingURL=webSearch.js.map