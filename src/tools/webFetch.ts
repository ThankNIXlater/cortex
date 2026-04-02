import { BaseTool, ToolInput, ToolResult } from './base';

function htmlToText(html: string): string {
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

export class WebFetchTool extends BaseTool {
  readonly name = 'web_fetch';
  readonly description = 'Fetch and extract readable text content from a URL. Strips HTML tags and returns plain text.';
  readonly inputSchema = {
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

  async execute(input: ToolInput): Promise<ToolResult> {
    const url = input.url as string;
    const maxChars = (input.maxChars as number) ?? 8000;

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

      let content: string;
      if (contentType.includes('text/html')) {
        content = htmlToText(text);
      } else {
        content = text;
      }

      const truncated = content.length > maxChars
        ? content.slice(0, maxChars) + `\n... [truncated at ${maxChars} chars]`
        : content;

      return this.success(truncated);
    } catch (err: unknown) {
      const error = err as { message?: string };
      return this.failure(`Fetch failed: ${error.message}`);
    }
  }
}
