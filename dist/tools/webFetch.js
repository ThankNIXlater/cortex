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
// Block private/internal IP ranges and localhost to prevent SSRF
function isBlockedUrl(urlStr) {
    let parsed;
    try {
        parsed = new URL(urlStr);
    }
    catch {
        return true; // Invalid URL - block it
    }
    // Only allow http and https
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return true;
    }
    const hostname = parsed.hostname.toLowerCase();
    // Block localhost variants
    if (hostname === 'localhost' || hostname === '::1')
        return true;
    // Block IPv4 private ranges and link-local
    const ipv4Pattern = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;
    const ipv4Match = hostname.match(ipv4Pattern);
    if (ipv4Match) {
        const [, a, b] = ipv4Match.map(Number);
        if (a === 10)
            return true; // 10.0.0.0/8
        if (a === 172 && b >= 16 && b <= 31)
            return true; // 172.16.0.0/12
        if (a === 192 && b === 168)
            return true; // 192.168.0.0/16
        if (a === 127)
            return true; // 127.0.0.0/8 loopback
        if (a === 169 && b === 254)
            return true; // 169.254.0.0/16 link-local
        if (a === 0)
            return true; // 0.0.0.0/8
        if (a === 100 && b >= 64 && b <= 127)
            return true; // 100.64.0.0/10 CGNAT
    }
    // Block common metadata endpoints
    if (hostname === '169.254.169.254')
        return true; // AWS/GCP/Azure metadata
    if (hostname === 'metadata.google.internal')
        return true;
    return false;
}
class WebFetchTool extends base_1.BaseTool {
    name = 'web_fetch';
    description = 'Fetch and extract readable text content from a URL. Strips HTML tags and returns plain text. Only public internet URLs are allowed.';
    inputSchema = {
        type: 'object',
        properties: {
            url: {
                type: 'string',
                description: 'URL to fetch (must be a public internet URL)',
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
        if (!url || typeof url !== 'string') {
            return this.failure('url must be a non-empty string');
        }
        // SSRF protection: block internal/private URLs
        if (isBlockedUrl(url)) {
            return this.failure('Access denied: URL resolves to a blocked/internal address');
        }
        const rawMaxChars = input.maxChars ?? 8000;
        // Clamp to reasonable range
        const maxChars = Math.max(100, Math.min(100000, rawMaxChars));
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