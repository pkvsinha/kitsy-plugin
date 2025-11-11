import { minify } from 'csso';
// IMPORTANT: your engine must provide this. Replace the import path if needed.
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
import { compileUtilitiesToCss } from '@pkvsinha/xd';

export async function buildCss(
  classes: Set<string>,
  opts: { layers?: string[]; env?: 'dev'|'prod'; alias?: Record<string,string>; safelist?: string[]; blocklist?: string[] }
) {
  const normalized = normalize(classes, opts.alias, opts.safelist, opts.blocklist);
  const css = await compileUtilitiesToCss([...normalized], { layers: opts.layers });
  if (opts.env === 'prod') return minify(css).css;
  return css;
}

function normalize(
  classes: Set<string>,
  alias: Record<string,string> = {},
  safelist: string[] = [],
  blocklist: string[] = [],
) {
  const out = new Set<string>();
  for (const c of classes) {
    if (!c) continue;
    if (blocklist.includes(c)) continue;
    out.add(alias[c] ?? c);
  }
  safelist.forEach(c => out.add(alias[c] ?? c));
  return out;
}