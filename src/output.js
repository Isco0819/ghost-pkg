import chalk from 'chalk';

export function printResults(results, fileCount) {
  const ghosts = results.filter(r => r.exists === false);
  const errors = results.filter(r => r.exists === null);
  const ok = results.filter(r => r.exists === true);

  console.log(`\nScanned ${fileCount} file(s) — ${results.length} unique package(s)\n`);

  for (const r of ok) {
    console.log(chalk.green(`  ✓  ${r.pkg}`));
  }
  for (const r of errors) {
    console.log(chalk.yellow(`  ?  ${r.pkg}  —  registry check failed: ${r.error}`));
  }
  for (const r of ghosts) {
    console.log(chalk.red(`  ✗  ${r.pkg}  —  NOT found on npm (ghost package)`));
    if (r.suggestions?.length) {
      console.log(chalk.dim(`       did you mean: ${r.suggestions.join(', ')}?`));
    }
  }

  if (ghosts.length > 0) {
    console.log(chalk.red.bold(`\n  ${ghosts.length} ghost package(s) detected.\n`));
    return true;
  }

  console.log(chalk.green.bold(`\n  All packages verified. No ghosts found.\n`));
  return false;
}
