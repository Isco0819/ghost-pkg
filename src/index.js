#!/usr/bin/env node
import { program } from 'commander';
import { scanFiles } from './scanner.js';
import { checkPackages } from './checker.js';
import { printResults } from './output.js';

program
  .name('ghost-pkg')
  .description('Detect ghost (missing) npm packages referenced in your JS/TS source files')
  .version('0.1.0')
  .argument('[dir]', 'directory to scan', '.')
  .option('-c, --concurrency <n>', 'parallel registry requests', '10')
  .action(async (dir, opts) => {
    const concurrency = Math.max(1, parseInt(opts.concurrency, 10) || 10);

    console.log(`Scanning: ${dir}`);
    const { packages, fileCount } = await scanFiles(dir);

    if (packages.size === 0) {
      console.log('No imports found.');
      process.exit(0);
    }

    console.log(`Found ${packages.size} unique package(s). Checking registry…`);
    const results = await checkPackages([...packages], concurrency);
    const hasGhosts = printResults(results, fileCount);

    process.exit(hasGhosts ? 1 : 0);
  });

program.parseAsync().catch(err => {
  console.error(err.message);
  process.exit(1);
});
