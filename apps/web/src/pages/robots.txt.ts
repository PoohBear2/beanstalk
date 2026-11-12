import type { APIRoute } from 'astro';
import { config } from '../config';

// Everyone may crawl, search and AI-search bots included.
const bots = ['*', 'OAI-SearchBot', 'Claude-SearchBot', 'PerplexityBot'];

export const GET: APIRoute = () => {
  const rules = bots.map((b) => `User-agent: ${b}\nAllow: /\n`).join('\n');
  return new Response(`${rules}\nSitemap: ${new URL('/sitemap-index.xml', config.siteUrl).href}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
