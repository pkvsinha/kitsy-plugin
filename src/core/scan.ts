import fg from 'fast-glob';
import fs from 'node:fs/promises';
import path from 'node:path';
import { parse } from '@babel/parser';
import traverse from '@babel/traverse';

const DEFAULT_EXT = ['.js','.jsx','.ts','.tsx','.mjs','.cjs','.html'];

export async function collectClasses(
  root: string,
  include: string[],
  exclude: string[] = [],
) {
  const files = await fg(include, { cwd: root, ignore: exclude, absolute: true });
  const classes = new Set<string>();

  await Promise.all(files.map(async f => {
    const code = await fs.readFile(f, 'utf8');
    const ext = path.extname(f).toLowerCase();
    if (ext === '.html') {
      extractFromHtml(code, classes);
    } else if (DEFAULT_EXT.includes(ext)) {
      extractFromCode(code, classes, f);
    } else {
      extractByRegex(code, classes);
    }
  }));

  return classes;
}

function extractFromHtml(html: string, out: Set<string>) {
  const re = /class(Name)?=(["'])(.*?)\2/g;
  let m;
  while ((m = re.exec(html))) {
    m[3].split(/\s+/).filter(Boolean).forEach(c => out.add(c));
  }
}

function extractFromCode(code: string, out: Set<string>, filename: string) {
  const ast = parse(code, {
    sourceType: 'unambiguous',
    plugins: ['jsx','typescript','classProperties','decorators-legacy','importMeta','dynamicImport'],
  });

  traverse(ast as any, {
    JSXAttribute(path: any) {
      const name = path.node.name;
      if (!name || (name.type !== 'JSXIdentifier')) return;
      if (name.name !== 'className' && name.name !== 'class') return;

      const v = path.node.value;
      if (!v) return;

      if (v.type === 'StringLiteral') {
        v.value.split(/\s+/).filter(Boolean).forEach((c: string) => out.add(c));
      } else if (v.type === 'JSXExpressionContainer') {
        const expr = v.expression;
        if (expr.type === 'TemplateLiteral') {
          expr.quasis.forEach((q: any) => q.value.raw.split(/\s+/).forEach((c: string) => c && out.add(c)));
        }
        const codeSlice = code.slice(expr.start!, expr.end!);
        extractByRegex(codeSlice, out);
      }
    },
    CallExpression(p: any) {
      const callee = p.node.callee;
      const id = callee.type === 'Identifier' ? callee.name : undefined;
      if (id === 'tw' || id === 'cx' || id === 'clsx' || id === 'classnames') {
        p.node.arguments.forEach((arg: any) => {
          if (arg.type === 'StringLiteral') {
            arg.value.split(/\s+/).filter(Boolean).forEach((c: string) => out.add(c));
          } else if (arg.type === 'TemplateLiteral') {
            arg.quasis.forEach((q: any) => q.value.raw.split(/\s+/).forEach((c: string) => c && out.add(c)));
          }
        });
      }
    }
  });
}

function extractByRegex(src: string, out: Set<string>) {
  const re = /[A-Za-z0-9:_@\-\/\[\]\(\)\.]+/g;
  let m;
  while ((m = re.exec(src))) {
    const token = m[0];
    if (looksLikeClass(token)) out.add(token);
  }
}

function looksLikeClass(s: string) {
  return /-|:/.test(s) || /^(w|h|m|p|text|bg|grid|flex|items|justify|border|rounded|shadow|sm:|md:|lg:|xl:|xs:)/.test(s);
}