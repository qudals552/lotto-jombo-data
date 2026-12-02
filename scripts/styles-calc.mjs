// 스타일 고르기 화면 데이터: (1) 기본 조건 통과 후보 수(8,145,060조합 전수) (2) 스타일별 가상 N명 존버 손익
import { buildGames } from '../engine/engine.mjs';
import { holdResult } from '../engine/jombo.mjs';
import { STYLES } from '../engine/styles.mjs';

export function computeStyles(draws, prizes, N = 400) {
  let count = 0, total = 0;
  for (let a = 1; a <= 40; a++) for (let b = a + 1; b <= 41; b++) for (let c = b + 1; c <= 42; c++) for (let d = c + 1; d <= 43; d++) for (let e = d + 1; e <= 44; e++) for (let f = e + 1; f <= 45; f++) {
    total++;
    const sum = a + b + c + d + e + f; if (sum < 100 || sum > 175) continue;
    const odd = (a & 1) + (b & 1) + (c & 1) + (d & 1) + (e & 1) + (f & 1); if (odd < 2 || odd > 4) continue;
    const low = (a <= 22) + (b <= 22) + (c <= 22) + (d <= 22) + (e <= 22) + (f <= 22); if (low < 2 || low > 4) continue;
    if ((b === a + 1 && c === b + 1) || (c === b + 1 && d === c + 1) || (d === c + 1 && e === d + 1) || (e === d + 1 && f === e + 1)) continue;
    count++;
  }
  const styles = {};
  for (const s of STYLES) {
    const nets = [];
    for (let i = 0; i < N; i++) nets.push(holdResult(buildGames(draws, { games: 5, method: s.method, rules: {}, seed: 1000 + i * 7919 }).tickets, draws, prizes, { keepSeries: false }).net);
    nets.sort((x, y) => x - y);
    styles[s.id] = { n: N, mean: Math.round(nets.reduce((x, y) => x + y, 0) / N), median: nets[N >> 1], profitable: nets.filter((x) => x > 0).length };
  }
  return { rounds: draws.length, accept: { count, total, pct: count / total }, styles };
}
