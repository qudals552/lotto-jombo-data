// 존버 계산: 고정한 번호를 1회부터 매주 샀다면 (가상) 쓴 돈·받은 돈·손익
// draws: [[회차,n1..n6,보너스]...], prizes: data/prizes.json 의 rows ([회차,날짜,p1..p5,w1..w5])
import { mulberry32, numsOf } from './engine.mjs';

export const priceOf = (round) => (round <= 87 ? 2000 : 1000);   // 1~87회 2,000원, 88회~ 1,000원 (데이터로 확인)

// 일치 개수 + 보너스 → 등수 (0 = 낙첨)
export function rankOf(match, bonusHit) {
  if (match === 6) return 1;
  if (match === 5) return bonusHit ? 2 : 3;
  if (match === 4) return 4;
  if (match === 3) return 5;
  return 0;
}

export function holdResult(tickets, draws, prizes, { keepSeries = true } = {}) {
  let spent = 0, won = 0, best = { round: 0, rank: 0, amount: 0 };
  const rankCounts = [0, 0, 0, 0, 0, 0];
  const series = [];           // 회차별 누적 손익
  for (let i = 0; i < draws.length; i++) {
    const d = draws[i], nums = new Set(numsOf(d)), bonus = d[7];
    const cost = priceOf(d[0]) * tickets.length;
    spent += cost;
    for (const t of tickets) {
      let m = 0; for (const x of t) if (nums.has(x)) m++;
      const rk = rankOf(m, t.includes(bonus));
      if (rk) {
        const amt = prizes[i][1 + rk];     // rows: [회차,날짜,p1..p5,...] → p_k = rows[2+k-1]
        won += amt; rankCounts[rk]++;
        if (amt > best.amount) best = { round: d[0], rank: rk, amount: amt };
      }
    }
    if (keepSeries) series.push(won - spent);
  }
  return { spent, won, net: won - spent, best, rankCounts, series, rounds: draws.length };
}

// 가상 참가자 N명: 각자 무작위 5게임을 고정하고 같은 기간 존버. 최종 손익 배열 반환(오름차순).
export function simulateCrowd(draws, prizes, { players = 10000, games = 5, seed = 4242 } = {}) {
  const rng = mulberry32(seed);
  const nets = new Float64Array(players);
  for (let p = 0; p < players; p++) {
    const tk = [];
    for (let g = 0; g < games; g++) {
      const s = new Set(); while (s.size < 6) s.add(1 + Math.floor(rng() * 45));
      tk.push([...s]);
    }
    nets[p] = holdResult(tk, draws, prizes, { keepSeries: false }).net;
  }
  return Array.from(nets).sort((a, b) => a - b);
}

// 내 손익보다 잘한 가상 참가자의 비율 → "상위 N%" (작을수록 좋음)
export function topPercent(net, sortedNets) {
  let better = 0; for (let i = sortedNets.length - 1; i >= 0 && sortedNets[i] > net; i--) better++;
  return Math.max(1, Math.round((better / sortedNets.length) * 100));
}
