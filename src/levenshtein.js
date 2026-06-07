export function levenshtein(a, b) {
  const m = a.length, n = b.length;
  // Build (m+1) x (n+1) DP table inline
  const dp = Array.from({ length: m + 1 }, (_, i) =>
    Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
  );
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = a[i - 1] === b[j - 1]
        ? dp[i - 1][j - 1]
        : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return dp[m][n];
}

const SEARCH_URL = 'https://registry.npmjs.org/-/v1/search';

export async function findDidYouMean(pkg, fetchFn = fetch) {
  try {
    const res = await fetchFn(`${SEARCH_URL}?text=${encodeURIComponent(pkg)}&size=10`);
    if (!res.ok) return [];
    const data = await res.json();
    const names = (data.objects ?? []).map(o => o.package.name);
    return names
      .map(name => ({ name, dist: levenshtein(pkg, name) }))
      .sort((a, b) => a.dist - b.dist)
      .slice(0, 5)
      .map(x => x.name);
  } catch {
    return [];
  }
}
