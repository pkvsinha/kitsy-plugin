# @pkvsinha/xd-plugin

Build-time plugin for **@pkvsinha/xd** to scan your source files and emit tree‑shaken CSS,
with first-class **Vite** and **Webpack** support.

## Install

```bash
npm i -D @pkvsinha/xd-plugin
# peer deps you likely already have:
npm i -D vite webpack
```

> Also install your engine: `npm i -D @pkvsinha/xd`

## Vite usage

`vite.config.ts`
```ts
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { vitePluginXd } from '@pkvsinha/xd-plugin'

export default defineConfig({
  plugins: [
    react(),
    vitePluginXd({
      include: ['src/**/*.{ts,tsx,js,jsx,html}'],
      safelist: ['prose','container'],
      alias: { 'text-body': 'text-base' },
      layers: ['utilities','components'],
    }),
  ],
})
```

In your app:
```ts
import css from 'virtual:xd.css'
if (typeof document !== 'undefined') {
  const style = document.createElement('style')
  style.setAttribute('data-xd','true')
  style.appendChild(document.createTextNode(css))
  document.head.appendChild(style)
}
```

Or link the emitted asset:
```html
<link rel="stylesheet" href="/xd.css">
```

## Webpack usage

`webpack.config.js`
```js
const path = require('path')
const { XDWebpackPlugin, xdVirtualCssLoaderOptions } = require('@pkvsinha/xd-plugin')

module.exports = (env, argv) => ({
  mode: argv.mode || 'development',
  context: __dirname,
  entry: './src/main.tsx',
  module: {
    rules: [
      {
        test: /virtual:xd\.css$/,
        type: 'javascript/auto',
        use: [{
          loader: require.resolve('@pkvsinha/xd-plugin/dist/loader.cjs'),
          options: (compiler) => xdVirtualCssLoaderOptions(compiler),
        }]
      },
    ]
  },
  plugins: [
    new XDWebpackPlugin({
      include: ['src/**/*.{ts,tsx,js,jsx,html}'],
      safelist: ['prose'],
      alias: { 'btn': 'px-3 py-2 rounded-md' },
      layers: ['utilities','components'],
    }),
  ],
  output: {
    path: path.resolve(__dirname, 'dist'),
    filename: 'bundle.js',
    clean: true,
  }
})
```

In your code:
```ts
import css from 'virtual:xd.css'
```

## Config file (optional)

Place `xd.config.ts` or `pkv.config.ts` in repo root:
```ts
import type { XDPluginOptions } from '@pkvsinha/xd-plugin'
export default <XDPluginOptions>{
  layers: ['settings','tools','components','utilities'],
  safelist: ['container','prose','md:prose'],
  alias: { 'text-body':'text-base', 'd-flex':'flex' }
}
```

## Notes
- Emits one consolidated `xd.css`. Per-chunk CSS is a future enhancement.
- HMR: Vite auto-updates styles; Webpack re-emits on watch rebuild.
- Requires `compileUtilitiesToCss` from `@pkvsinha/xd` (see `src/core/generate.ts`).