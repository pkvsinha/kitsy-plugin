import path from 'node:path';
import fs from 'node:fs';

export function findConfig(root: string, explicit?: string) {
  const candidates = explicit
    ? [explicit]
    : ['xd.config.ts','xd.config.js','pkv.config.ts','pkv.config.js']
        .map(f => path.join(root, f));
  return candidates.find(f => fs.existsSync(f));
}

export async function loadUserConfig(root: string, explicit?: string) {
  const file = findConfig(root, explicit);
  if (!file) return {};
  try {
    const mod = await import(pathToFileUrl(file).toString());
    // @ts-ignore
    return (mod.default ?? mod) as Record<string, unknown>;
  } catch {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    return require(file);
  }
}

function pathToFileUrl(p: string) {
  const { URL } = require('node:url');
  const u = new URL('file:');
  let pathname = p.replace(/\\/g, '/');
  if (!pathname.startsWith('/')) pathname = `/${pathname}`;
  u.pathname = pathname;
  return u;
}