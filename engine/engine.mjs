// 로또 6/45 분석·조합 구성 엔진 (순수 JS, 브라우저·Node 공용)
// 입력 draws: [[회차, n1..n6, 보너스], ...] (1회차부터 순서대로)
// 이 엔진은 "예측"을 하지 않아요. 과거 통계를 보여 주고, 사용자가 고른 조건에 맞는 조합을 구성할 뿐이에요.

export const N = 45, K = 6;
export const TOTAL_COMBOS = 8145060;          // C(45,6)
export const LOW_MAX = 22;                    // 저: 1~22, 고: 23~45

// ───── 난수 (시드 고정 가능) ─────
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ───── 한 회차 → 번호 6개 ─────
export const numsOf = (row) => row.slice(1, 7);

// ───── 조합 하나의 특성 ─────
export function ticketProfile(nums) {
  const s = [...nums].sort((a, b) => a - b);
  let consec = 0, maxRun = 1, run = 1;
  for (let i = 1; i < s.length; i++) {
    if (s[i] - s[i - 1] === 1) { consec++; run++; maxRun = Math.max(maxRun, run); } else run = 1;
  }
  const lastDigits = s.map((n) => n % 10);
  return {
    nums: s,
    sum: s.reduce((a, b) => a + b, 0),
    odd: s.filter((n) => n % 2 === 1).length,
    low: s.filter((n) => n <= LOW_MAX).length,
    consecPairs: consec,        // 이웃한 번호 쌍 수
    maxRun,                     // 가장 긴 연속 길이
    sameLastDigit: 6 - new Set(lastDigits).size, // 끝자리가 겹치는 정도
    range: s[5] - s[0],
  };
}

// ───── 데이터 통계 (upTo: 앞에서 몇 회차까지 쓸지. 백테스트에서 미래 누수 방지에 사용) ─────
export function computeStats(draws, upTo = draws.length) {
  const n = upTo;
  const freq = new Array(N + 1).fill(0);
  const lastSeen = new Array(N + 1).fill(0);   // 마지막으로 나온 회차(없으면 0)
  for (let i = 0; i < n; i++) {
    for (const x of numsOf(draws[i])) { freq[x]++; lastSeen[x] = draws[i][0]; }
  }
  const lastNo = n ? draws[n - 1][0] : 0;
  const gap = freq.map((_, x) => (x === 0 ? 0 : lastNo - lastSeen[x]));  // 몇 회 동안 안 나왔나
  const recent = (w) => {
    const r = new Array(N + 1).fill(0);
    for (let i = Math.max(0, n - w); i < n; i++) for (const x of numsOf(draws[i])) r[x]++;
    return r;
  };
  const p = K / N;
  return {
    draws: n, lastNo, freq, gap,
    recent50: recent(50), recent100: recent(100),
    expected: n * p,                                  // 번호 하나의 이론 기대 출현 횟수
    sigma: Math.sqrt(n * p * (1 - p)),                // 이항분포 표준편차
    expectedRecent: (w) => Math.min(w, n) * p,
    // 한 번호의 이론 평균 간격 = 45/6 = 7.5회
    gapMean: N / K,
  };
}

// 홀짝·저고·합계·연속·끝자리 분포 (역대 전체)
export function distributions(draws, upTo = draws.length) {
  const odd = new Array(7).fill(0), low = new Array(7).fill(0), run = new Array(7).fill(0);
  const sums = [], lastDigit = new Array(10).fill(0);
  for (let i = 0; i < upTo; i++) {
    const t = ticketProfile(numsOf(draws[i]));
    odd[t.odd]++; low[t.low]++; run[t.maxRun]++; sums.push(t.sum);
    for (const x of t.nums) lastDigit[x % 10]++;
  }
  const mean = sums.reduce((a, b) => a + b, 0) / sums.length;
  const sd = Math.sqrt(sums.reduce((a, b) => a + (b - mean) ** 2, 0) / sums.length);
  const sorted = [...sums].sort((a, b) => a - b);
  const q = (f) => sorted[Math.min(sorted.length - 1, Math.floor(f * sorted.length))];
  const withConsec = run.slice(2).reduce((a, b) => a + b, 0);
  return {
    draws: upTo, odd, low, maxRun: run, lastDigit,
    sum: { mean, sd, p10: q(0.1), p25: q(0.25), p50: q(0.5), p75: q(0.75), p90: q(0.9), min: sorted[0], max: sorted[sorted.length - 1] },
    consecRate: withConsec / upTo,   // 연속 번호가 한 쌍이라도 있었던 회차 비율
  };
}

// 번호쌍 동시출현 (pair[a][b] = 같이 나온 횟수), 기대값 = 회차 × (6·5)/(45·44)
export function pairCounts(draws, upTo = draws.length) {
  const pair = Array.from({ length: N + 1 }, () => new Array(N + 1).fill(0));
  for (let i = 0; i < upTo; i++) {
    const s = numsOf(draws[i]);
    for (let a = 0; a < 6; a++) for (let b = a + 1; b < 6; b++) { pair[s[a]][s[b]]++; pair[s[b]][s[a]]++; }
  }
  const expected = upTo * (K * (K - 1)) / (N * (N - 1));
  return { pair, expected };
}

// ───── 가중치 방식 ─────
// 각 방식은 번호별 "뽑힐 가중치"만 바꿔요. 어떤 방식이든 당첨 확률이 달라지지 않아요.
export const METHODS = {
  random:   { label: '완전 무작위',     desc: '모든 번호를 같은 비중으로 뽑아요' },
  rules:    { label: '조건만 맞춤',     desc: '번호 비중은 같고, 고른 조건(홀짝·합계 등)만 맞춰요' },
  freq:     { label: '많이 나온 번호',  desc: '역대 출현이 많은 번호를 조금 더 자주 넣어요' },
  recent50: { label: '최근 50회',       desc: '최근 50회에 자주 나온 번호를 조금 더 자주 넣어요' },
  recent100:{ label: '최근 100회',      desc: '최근 100회에 자주 나온 번호를 조금 더 자주 넣어요' },
  gap:      { label: '오래 안 나온 번호', desc: '나온 지 오래된 번호를 조금 더 자주 넣어요' },
  mix:      { label: '골고루 섞기',     desc: '위 세 가지 기준을 평균내서 섞어요' },
};

export function weightsFor(method, stats) {
  const w = new Array(N + 1).fill(0);
  const norm = (arr) => { // 평균 1이 되도록
    let s = 0; for (let x = 1; x <= N; x++) s += arr[x];
    const m = s / N; return arr.map((v) => (m ? v / m : 1));
  };
  const f = norm(stats.freq.map((v) => v + 1));
  const r50 = norm(stats.recent50.map((v) => v + 1));
  const r100 = norm(stats.recent100.map((v) => v + 1));
  const g = norm(stats.gap.map((v) => v + 1));
  for (let x = 1; x <= N; x++) {
    switch (method) {
      case 'freq': w[x] = f[x]; break;
      case 'recent50': w[x] = r50[x]; break;
      case 'recent100': w[x] = r100[x]; break;
      case 'gap': w[x] = g[x]; break;
      case 'mix': w[x] = (f[x] + r50[x] + g[x]) / 3; break;
      default: w[x] = 1;
    }
  }
  return w;
}

// 가중치 비복원 추출 6개
function sampleWeighted(w, rng, banned) {
  const picked = [];
  const ww = w.slice();
  for (const b of banned) ww[b] = 0;
  for (let k = 0; k < K; k++) {
    let tot = 0; for (let x = 1; x <= N; x++) tot += ww[x];
    if (tot <= 0) return null;
    let r = rng() * tot, x = 1;
    for (; x <= N; x++) { r -= ww[x]; if (r <= 0) break; }
    if (x > N) x = N;
    picked.push(x); ww[x] = 0;
  }
  return picked.sort((a, b) => a - b);
}

// ───── 조건 ─────
export const DEFAULT_RULES = {
  oddMin: 2, oddMax: 4,       // 홀수 개수 범위 (3:3 이 가운데)
  lowMin: 2, lowMax: 4,       // 저(1~22) 개수 범위
  sumMin: 100, sumMax: 175,   // 합계 범위
  maxRun: 2,                  // 연속 번호 길이 상한 (2 = 3연속 이상 제외)
  exclude: [],                // 제외할 번호
  include: [],                // 꼭 넣을 번호 (최대 2개 권장)
};

export function satisfies(nums, rules) {
  const r = { ...DEFAULT_RULES, ...rules };
  const t = ticketProfile(nums);
  if (t.odd < r.oddMin || t.odd > r.oddMax) return false;
  if (t.low < r.lowMin || t.low > r.lowMax) return false;
  if (t.sum < r.sumMin || t.sum > r.sumMax) return false;
  if (t.maxRun > r.maxRun) return false;
  if (nums.some((x) => r.exclude.includes(x))) return false;
  if (r.include.some((x) => !nums.includes(x))) return false;
  return true;
}

// 조건에 맞는 조합 하나 (가중치 + 거절 샘플링)
export function drawTicket(w, rng, rules, banned = [], maxTries = 4000) {
  const r = { ...DEFAULT_RULES, ...rules };
  const ban = [...new Set([...r.exclude, ...banned.filter((b) => !r.include.includes(b))])];
  for (let i = 0; i < maxTries; i++) {
    let nums = sampleWeighted(w, rng, ban);
    if (!nums) return null;
    if (r.include.length) {
      // 꼭 넣을 번호를 먼저 놓고 나머지를 채워요
      const rest = sampleWeighted(w.map((v, x) => (r.include.includes(x) ? 0 : v)), rng, ban);
      if (!rest) return null;
      nums = [...r.include, ...rest].slice(0, K).sort((a, b) => a - b);
    }
    if (satisfies(nums, r)) return nums;
  }
  return null;
}

const overlapOf = (a, b) => a.filter((x) => b.includes(x)).length;

// 번호 겹침 표 (게임 수 × 게임 수)
export function overlapMatrix(tickets) {
  return tickets.map((a) => tickets.map((b) => overlapOf(a, b)));
}

// ───── 여러 게임 구성: 서로 최대한 안 겹치게 ─────
// 게임 수 × 6 ≤ 45 면 모든 게임이 서로 다른 번호로만 이뤄지게 먼저 시도해요.
export function buildGames(draws, opts = {}) {
  const { games = 5, method = 'mix', rules = {}, seed = 1, upTo = draws.length, pool = 300 } = opts;
  const stats = computeStats(draws, upTo);
  const w = weightsFor(method, stats);
  const rng = mulberry32(seed);
  const chosen = [];
  for (let g = 0; g < games; g++) {
    const used = new Set(chosen.flat());
    let best = null, bestScore = Infinity;
    for (let c = 0; c < pool; c++) {
      // 앞 게임에서 쓴 번호는 비중을 크게 낮춰서(0 에 가깝게) 겹침을 줄여요
      const ww = w.map((v, x) => (used.has(x) ? v * 0.02 : v));
      const nums = drawTicket(ww, rng, rules, [], 400);
      if (!nums) continue;
      if (chosen.some((t) => t.join() === nums.join())) continue;
      const ov = chosen.map((t) => overlapOf(t, nums));
      const score = (ov.length ? Math.max(...ov) * 100 + ov.reduce((a, b) => a + b, 0) : 0) + rng() * 0.01;
      if (score < bestScore) { bestScore = score; best = nums; if (score < 1) break; }
    }
    if (!best) break;
    chosen.push(best);
  }
  return { tickets: chosen, method, seed, upTo, stats, rules: { ...DEFAULT_RULES, ...rules } };
}

// ───── 조합 하나의 "근거" (화면 상세용). 모든 숫자는 데이터에서 계산한 값이에요. ─────
export function explainTicket(draws, nums, ctx = {}) {
  const stats = ctx.stats || computeStats(draws);
  const dist = ctx.dist || distributions(draws);
  const t = ticketProfile(nums);
  const perNumber = t.nums.map((x) => ({
    n: x,
    freq: stats.freq[x],
    freqDiff: stats.freq[x] - stats.expected,
    freqZ: (stats.freq[x] - stats.expected) / stats.sigma,
    recent50: stats.recent50[x],
    recent100: stats.recent100[x],
    gap: stats.gap[x],
  }));
  // 합계가 역대 당첨 합계 중 어느 위치인지 (백분위)
  const sums = draws.slice(0, stats.draws).map((r) => ticketProfile(numsOf(r)).sum);
  const below = sums.filter((s) => s < t.sum).length;
  const sumPercentile = Math.round((below / sums.length) * 100);
  // 같은 조합이 과거에 나온 적 있나 / 6개 일치 외 최고 일치
  let bestMatch = 0, bestNo = 0;
  for (let i = 0; i < stats.draws; i++) {
    const m = overlapOf(numsOf(draws[i]), t.nums);
    if (m > bestMatch) { bestMatch = m; bestNo = draws[i][0]; }
  }
  const pairs = ctx.pairs || pairCounts(draws);
  let pairMax = 0, pairMaxAt = null;
  for (let a = 0; a < 6; a++) for (let b = a + 1; b < 6; b++) {
    const c = pairs.pair[t.nums[a]][t.nums[b]];
    if (c > pairMax) { pairMax = c; pairMaxAt = [t.nums[a], t.nums[b]]; }
  }
  return {
    profile: t, perNumber, sumPercentile,
    sumMeanHistory: dist.sum.mean,
    bestPastMatch: { match: bestMatch, drawNo: bestNo },
    pairMax: { count: pairMax, nums: pairMaxAt, expected: pairs.expected },
    // 무작위 조합과의 차이: 이 조합의 특성이 무작위 조합에서 얼마나 흔한지
    // 모두 "이 조합만 특별히 당첨되기 쉽다"는 뜻이 아니에요.
    firstPrizeOdds: 1 / TOTAL_COMBOS,
  };
}

// 무작위 조합 중 이 조건에 맞는 비율 (조건이 얼마나 까다로운지) — 몬테카를로
export function ruleAcceptRate(rules, samples = 20000, seed = 7) {
  const rng = mulberry32(seed);
  const w = new Array(N + 1).fill(1);
  let ok = 0;
  for (let i = 0; i < samples; i++) if (satisfies(sampleWeighted(w, rng, []), rules)) ok++;
  return ok / samples;
}
