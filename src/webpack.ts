import type { Compiler } from 'webpack';
import { collectClasses } from './core/scan.js';
import { buildCss } from './core/generate.js';
import { loadUserConfig } from './core/config.js';
import { hashStrings, readCache, writeCache } from './core/cache.js';
import type { XDPluginOptions, XDResolvedConfig } from './types.js';

const DEFAULT_VIRTUAL = 'virtual:xd.css';

export class XDWebpackPlugin {
  private user: XDPluginOptions;
  private cfg!: XDResolvedConfig;
  private css = '';

  constructor(userOptions: XDPluginOptions = {}) {
    this.user = userOptions;
  }

  apply(compiler: Compiler) {
    const mode = (compiler.options.mode === 'production') ? 'production' : 'development';
    const root = compiler.options.context || process.cwd();

    compiler.hooks.initialize.tapPromise('XDWebpackPlugin', async () => {
      const userCfg = await loadUserConfig(root, this.user.configFile);
      this.cfg = {
        root,
        mode: mode,
        env: mode === 'production' ? 'prod' : 'dev',
        include: ['src/**/*.{ts,tsx,js,jsx,html}', ...(this.user.include ?? [])],
        exclude: ['**/node_modules/**', ...(this.user.exclude ?? [])],
        safelist: this.user.safelist ?? (userCfg.safelist as string[] ?? []),
        blocklist: this.user.blocklist ?? (userCfg.blocklist as string[] ?? []),
        alias: { ...(userCfg.alias as Record<string,string> ?? {}), ...(this.user.alias ?? {}) },
        outFile: this.user.outFile ?? 'xd.css',
        layers: this.user.layers ?? (userCfg.layers as string[] ?? ['utilities']),
        virtualId: this.user.virtualId ?? DEFAULT_VIRTUAL,
      } as XDResolvedConfig & XDPluginOptions;

      await this.rebuild();
    });

    compiler.hooks.thisCompilation.tap('XDWebpackPlugin', (compilation) => {
      compilation.hooks.additionalAssets.tapPromise('XDWebpackPlugin', async () => {
        // @ts-ignore
        compilation.emitAsset(this.cfg.outFile!, new compiler.webpack.sources.RawSource(this.css));
      });
    });

    compiler.hooks.beforeCompile.tapPromise('XDWebpackPlugin', async () => {
      await this.rebuild();
    });

    (compiler as any).__xd_getCss = () => this.css;
  }

  private async rebuild() {
    const classes = await collectClasses(this.cfg.root, this.cfg.include!, this.cfg.exclude!);
    const key = hashStrings([JSON.stringify([...classes]), JSON.stringify(this.cfg)]);
    const cached = await readCache(this.cfg.root, key);
    if (cached?.css) { this.css = cached.css; return; }

    this.css = await buildCss(classes, {
      layers: this.cfg.layers, env: this.cfg.env as any, alias: this.cfg.alias as any,
      safelist: this.cfg.safelist as any, blocklist: this.cfg.blocklist as any
    });

    await writeCache(this.cfg.root, key, { css: this.css });
  }
}

export function xdVirtualCssLoaderOptions(compiler: any) {
  const css = compiler.__xd_getCss ? compiler.__xd_getCss() : '';
  return { css };
}