import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

export function hashStrings(arr: string[]) {
  const h = crypto.createHash('sha256');
  for (const s of arr) h.update(s);
  return h.digest('hex').slice(0,16);
}

export async function readCache(dir: string, key: string) {
  try {
    const p = path.join(dir, `.xd-cache.${key}.json`);
    const txt = await (await fs.readFile(p)).toString();
    return JSON.parse(txt);
  } catch { return null; }
}

export async function writeCache(dir: string, key: string, data: unknown) {
  const p = path.join(dir, `.xd-cache.${key}.json`);
  await fs.writeFile(p, JSON.stringify(data));
}