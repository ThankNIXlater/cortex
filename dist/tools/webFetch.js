"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WebFetchTool = void 0;
const base_1 = require("./base");
function htmlToText(html) {
    return html
        .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
        .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
        .replace(/<[^>]+>/g, ' ')
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/\s+/g, ' ')
        .trim();
}
class WebFetchTool extends base_1.BaseTool {
    name = 'web_fetch';
    description = 'Fetch and extract readable text content from a URL. Strips HTML tags and returns plain text.';
    inputSchema = {
        type: 'object',
        properties: {
            url: {
                type: 'string',
                description: 'URL to fetch',
            },
            maxChars: {
                type: 'number',
                description: 'Maximum characters to return (default: 8000)',
            },
        },
        required: ['url'],
    };
    async execute(input) {
        const url = input.url;
        const maxChars = input.maxChars ?? 8000;
        try {
            const response = await fetch(url, {
                headers: {
                    'User-Agent': 'CORTEX-Agent/0.1 (AI research assistant)',
                    'Accept': 'text/html,application/xhtml+xml,text/plain',
                },
                signal: AbortSignal.timeout(15000),
            });
            if (!response.ok) {
                return this.failure(`HTTP ${response.status}: ${response.statusText}`);
            }
            const contentType = response.headers.get('content-type') ?? '';
            const text = await response.text();
            let content;
            if (contentType.includes('text/html')) {
                content = htmlToText(text);
            }
            else {
                content = text;
            }
            const truncated = content.length > maxChars
                ? content.slice(0, maxChars) + `\n... [truncated at ${maxChars} chars]`
                : content;
            return this.success(truncated);
        }
        catch (err) {
            const error = err;
            return this.failure(`Fetch failed: ${error.message}`);
        }
    }
}
exports.WebFetchTool = WebFetchTool;
//# sourceMappingURL=webFetch.js.map