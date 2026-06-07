import { glob } from 'glob';
import { readFile } from 'fs/promises';
import { builtinModules } from 'node:module';

const BUILTINS = new Set(builtinModules);

const PATTERNS = [
  /\bfrom\s+['"]([^'"]+)['"]/g,
  /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
  /\brequire\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
  /\bimport\s+['"]([^'"]+)['"]/g,
];

function isBareSpecifier(spec) {
  if (spec.startsWith('.') || spec.startsWith('/')) return false;
  if (/^(node:|bun:|https?:)/.test(spec)) return false;
  return true;
}

export function extractPackageName(spec) {
  if (!isBareSpecifier(spec)) return null;
  if (spec.startsWith('@')) {
    const parts = spec.split('/');
    return parts.length >= 2 ? `${parts[0]}/${parts[1]}` : null;
  }
  const name = spec.split('/')[0];
  if (!name || BUILTINS.has(name)) return null;
  return name;
}

export async function scanFiles(dir) {
  const files = await glob('**/*.{js,ts,jsx,tsx}', {
    cwd: dir,
    ignore: ['**/node_modules/**', '**/dist/**', '**/build/**', '**/.next/**'],
    absolute: true,
  });

  const packages = new Set();

  await Promise.all(files.map(async (file) => {
    let content;
    try {
      content = await readFile(file, 'utf-8');
    } catch {
      return;
    }
    for (const re of PATTERNS) {
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(content)) !== null) {
        const name = extractPackageName(m[1]);
        if (name) packages.add(name);
      }
    }
  }));

  return { packages, fileCount: files.length };
}
