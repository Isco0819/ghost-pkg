import pLimit from 'p-limit';
import { findDidYouMean } from './levenshtein.js';

const REGISTRY = 'https://registry.npmjs.org';

async function checkOne(pkg, fetchFn) {
  try {
    const res = await fetchFn(`${REGISTRY}/${encodeURIComponent(pkg)}`);
    if (res.status === 404) {
      const suggestions = await findDidYouMean(pkg, fetchFn);
      return { pkg, exists: false, suggestions };
    }
    return { pkg, exists: true };
  } catch (err) {
    return { pkg, exists: null, error: err.message };
  }
}

export async function checkPackages(pkgs, concurrency = 10, fetchFn = fetch) {
  const limit = pLimit(concurrency);
  return Promise.all(pkgs.map(pkg => limit(() => checkOne(pkg, fetchFn))));
}
