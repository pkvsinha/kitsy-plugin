import type { Plugin } from 'vite';
import { collectClasses } from './core/scan.js';
import { buildCss } from './core/generate.js';
import { loadUserConfig } from './core/config.js';
import { hashStrings, readCache, writeCache } from './core/cache.js';
import type { XDPluginOptions, XDResolvedConfig } from './types.js';

const DEFAULT_VIRTUAL = 'virtual:xd.css';

export default function xdVitePlugin(userOpts: XDPluginOptions = {}): Plugin {
  let config: XDResolvedConfig;
  let cssText = '';
  const virtualId = userOpts.virtualId ?? DEFAULT_VIRTUAL;
  const resolvedVirtualId = '\0' + (virtualId);

  return {
    name: 'xd-plugin',
    enforce: 'pre',

    async configResolved(vite) {
      const root = vite.root;
      const mode = vite.mode === 'production' ? 'production' : 'development';
      const userCfg = await loadUserConfig(root, userOpts.configFile);
      config = {
        root,
        mode,
        env: mode === 'production' ? 'prod' : 'dev',
        include: ['src/**/*.{ts,tsx,js,jsx,html}', ...(userOpts.include ?? [])],
        exclude: ['**/node_modules/**', ...(userOpts.exclude ?? [])],
        safelist: userOpts.safelist ?? (userCfg.safelist as string[] ?? []),
        blocklist: userOpts.blocklist ?? (userCfg.blocklist as string[] ?? []),
        alias: { ...(userCfg.alias as Record<string,string> ?? {}), ...(userOpts.alias ?? {}) },
        outFile: userOpts.outFile ?? 'xd.css',
        layers: userOpts.layers ?? (userCfg.layers as string[] ?? ['utilities']),
        virtualId,
      } as XDResolvedConfig & XDPluginOptions;
    },

    async buildStart() {
      await regenerate();
    },

    async handleHotUpdate(ctx) {
      if (ctx.file.includes('node_modules')) return;
      await regenerate();
      const mod = ctx.server.moduleGraph.getModuleById(resolvedVirtualId);
      if (mod) ctx.server.moduleGraph.invalidateModule(mod);
      return [];
    },

    resolveId(id) {
      if (id === virtualId) return resolvedVirtualId;
      return null;
    },

    load(id) {
      if (id === resolvedVirtualId) {
        return `/* xd virtual */\n${cssAsJs(cssText)}`;
      }
      return null;
    },

    async generateBundle() {
      this.emitFile({ type: 'asset', name: config.outFile!, source: cssText });
    },
  };

  async function regenerate() {
    const classes = await collectClasses(config.root, config.include!, config.exclude!);
    const key = hashStrings([JSON.stringify([...classes]), JSON.stringify(config)]);
    const cached = await readCache(config.root, key);
    if (cached?.css) { cssText = cached.css; return; }

    cssText = await buildCss(classes, {
      layers: config.layers, env: config.env as any, alias: config.alias as any,
      safelist: config.safelist as any, blocklist: config.blocklist as any
    });

    await writeCache(config.root, key, { css: cssText });
  }
}

function cssAsJs(css: string) {
  return `export default ${JSON.stringify(css)};`;
}