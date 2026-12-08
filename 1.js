const rl = require("readline").createInterface({ input: process.stdin });
var iter = rl[Symbol.asyncIterator]();
const readline = async () => (await iter.next()).value;

function scaleRate(rateStr) {
  const parts = rateStr.split('.');
  const intPart = parts[0];
  let fracPart = (parts[1] || '').padEnd(4, '0');
  if (fracPart.length > 4) fracPart = fracPart.slice(0, 4);
  return BigInt(intPart) * 10000n + BigInt(fracPart);
}

function roundTo4(scaledProduct, n) {
  if (n === 0) return 10000n;
  const D = 10n ** BigInt(4 * (n - 1));
  let q = scaledProduct / D;
  const r = scaledProduct % D;
  if (r * 2n >= D) q += 1n;
  return q;
}

function formatRate(qBigInt) {
  const q = Number(qBigInt);
  const intPart = Math.floor(q / 10000);
  const fracPart = q % 10000;
  return intPart + '.' + fracPart.toString().padStart(4, '0');
}

function compareRates(sp1, n1, sp2, n2) {
  const left = sp1 * (10n ** BigInt(4 * n2));
  const right = sp2 * (10n ** BigInt(4 * n1));
  return left > right ? 1 : left < right ? -1 : 0;
}

function solve(input) {
  const edges = input.edges;
  const queries = input.queries;

  const adj = new Map();
  const allNodes = new Set();

  for (const [from, to, rateStr] of edges) {
    if (from === to) continue;
    allNodes.add(from);
    allNodes.add(to);
    if (!adj.has(from)) adj.set(from, []);
    adj.get(from).push({ to, scaled: scaleRate(rateStr) });
  }

  for (const neighbors of adj.values()) {
    neighbors.sort((a, b) => a.to.localeCompare(b.to));
  }

  const results = [];

  for (const [from, to] of queries) {
    if (!allNodes.has(from) || !allNodes.has(to)) {
      results.push(from + '-' + to + ',-1');
      continue;
    }
    if (from === to) {
      results.push(from + '-' + to + ',1.0000,' + from + ',1.0000');
      continue;
    }

    let bestSP = 0n;
    let bestN = 0;
    let bestPath = null;

    let shortestLen = Infinity;
    let shortestPath = null;
    let shortestSP = 0n;

    const visited = new Set([from]);
    const path = [from];

    function dfs(node, currentSP, currentN) {
      if (node === to) {
        if (bestPath === null || compareRates(currentSP, currentN, bestSP, bestN) > 0) {
          bestSP = currentSP;
          bestN = currentN;
          bestPath = path.slice();
        }
        if (currentN < shortestLen) {
          shortestLen = currentN;
          shortestPath = path.slice();
          shortestSP = currentSP;
        }
        return;
      }

      const neighbors = adj.get(node) || [];
      for (const { to: next, scaled } of neighbors) {
        if (visited.has(next)) continue;
        visited.add(next);
        path.push(next);
        dfs(next, currentSP * scaled, currentN + 1);
        path.pop();
        visited.delete(next);
      }
    }

    dfs(from, 1n, 0);

    if (bestPath === null) {
      results.push(from + '-' + to + ',-1');
    } else {
      const optStr = formatRate(roundTo4(bestSP, bestN));
      const spStr = formatRate(roundTo4(shortestSP, shortestLen));
      const pathStr = shortestPath.join('-');
      results.push(from + '-' + to + ',' + optStr + ',' + pathStr + ',' + spStr);
    }
  }

  return results.join('\n');
}

void async function () {
  let lines = [];
  while (true) {
    const line = await readline();
    if (line === undefined || line === null) break;
    lines.push(line);
  }
  const input = JSON.parse(lines.join('\n'));
  console.log(solve(input));
}();
