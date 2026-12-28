import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

// Next pre-renders these responses at build time. The interactive pages load
// their own JS and styles, isolated from the One Juan React layout.
export async function portfolioPage(page: '' | 'play' | 'projects/caloriecue' | 'projects/taqvo') {
  const html = await readFile(join(process.cwd(), 'portfolio/dist', page, 'index.html'), 'utf8');
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
