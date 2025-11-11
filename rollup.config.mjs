import path from 'node:path';
import { fileURLToPath } from 'node:url';
import resolve from '@rollup/plugin-node-resolve';
import commonjs from '@rollup/plugin-commonjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const input = {
  index: 'src/index.ts',
  vite: 'src/vite.ts',
  webpack: 'src/webpack.ts',
  loader: 'src/loader.ts'
};

function out(name, format) {
  const ext = format === 'cjs' ? 'cjs' : 'mjs';
  return {
    file: `dist/${name}.${ext}`,
    format,
    sourcemap: true,
    exports: 'named'
  }
}

const external = id => !id.startsWith('.') && !path.isAbsolute(id);

export default [
  {
    input,
    external,
    plugins: [resolve({ preferBuiltins: true }), commonjs()],
    output: [
      { dir: 'dist', entryFileNames: '[name].mjs', format: 'es', sourcemap: true },
      { dir: 'dist', entryFileNames: '[name].cjs', format: 'cjs', sourcemap: true }
    ]
  }
];