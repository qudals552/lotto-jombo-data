// 로또 존버 데이터 갱신: 공개 저장소 smok95/lotto 의 all.json(번호+등수별 당첨금)을 받아
//   all.json / prizes.json / crowd.json / styles.json / latest.json 을 만들어요. 데이터가 바뀐 경우에만 파일을 써요.
// 사용: node scripts/update.mjs            (원격에서 받기)
//       node scripts/update.mjs --local f  (받아 둔 파일로)
import fs from 'node:fs';
import { simulateCrowd } from '../engine/jombo.mjs';
import { computeStyles } from './styles-calc.mjs';
const SRC = 'https://raw.githubusercontent.com/smok95/lotto/main/results/all.json';
const root = new URL('../', import.meta.url);
const read = (f) => { try { return JSON.parse(fs.readFileSync(new URL(f, root), 'utf8')); } catch { return null; } };
const write = (f, v) => fs.writeFileSync(new URL(f, root), JSON.stringify(v));

const li = process.argv.indexOf('--local');
const raw = li > 0 ? JSON.parse(fs.readFileSync(process.argv[li + 1], 'utf8')) : await (async () => {
  const r = await fetch(SRC, { headers: { 'user-agent': 'lotto-jombo-data' } }); if (!r.ok) throw new Error('받기 실패 ' + r.status); return r.json(); })();
raw.sort((a, b) => a.draw_no - b.draw_no);

// ── 변환 + 검증 (하나라도 어긋나면 실패해서 잘못된 데이터가 올라가지 않게 해요)
const draws = [], rows = [];
raw.forEach((r, i) => {
  if (r.draw_no !== i + 1) throw new Error(`회차 누락/중복: ${i + 1} 자리에 ${r.draw_no}`);
  const nums = (r.numbers || []).slice().sort((a, b) => a - b);
  if (nums.length !== 6 || new Set(nums).size !== 6 || nums.some((x) => !Number.isInteger(x) || x < 1 || x > 45)) throw new Error(`${r.draw_no}회 번호 이상`);
  if (!Number.isInteger(r.bonus_no) || r.bonus_no < 1 || r.bonus_no > 45 || nums.includes(r.bonus_no)) throw new Error(`${r.draw_no}회 보너스 이상`);
  const d = r.divisions || []; if (d.length !== 5) throw new Error(`${r.draw_no}회 등수 정보 ${d.length}개`);
  const prize = d.map((x) => x.prize || 0), win = d.map((x) => x.winners || 0);
  for (let k = 0; k < 5; k++) if (win[k] > 0 && !(prize[k] > 0)) throw new Error(`${r.draw_no}회 ${k + 1}등 당첨금 없음`);
  if (!/^\d{4}-\d{2}-\d{2}/.test(r.date || '')) throw new Error(`${r.draw_no}회 날짜 이상`);
  draws.push([r.draw_no, ...nums, r.bonus_no]); rows.push([r.draw_no, r.date.slice(0, 10), ...prize, ...win]);
});
const old = read('all.json'), oldP = read('prizes.json');
if (old && draws.length < old.length) throw new Error(`회차가 줄었어요(${old.length}→${draws.length}). 소스를 확인하세요.`);
if (old) for (let i = 0; i < old.length; i++) if (JSON.stringify(old[i]) !== JSON.stringify(draws[i])) throw new Error(`${i + 1}회 번호가 이전 데이터와 달라요`);
const changed = !old || draws.length !== old.length || !oldP || JSON.stringify(oldP.rows) !== JSON.stringify(rows);
if (!changed) {
  const sj = read('styles.json');                       // 데이터는 그대로인데 styles.json 이 없거나 회차가 다르면 그것만 다시 만들어요
  if (!sj || sj.rounds !== draws.length) { write('styles.json', computeStyles(draws, rows)); console.log(`styles.json 갱신 (${draws.length}회)`); process.exit(0); }
  console.log(`변경 없음 (${draws.length}회)`); process.exit(0);
}

const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
write('all.json', draws);
write('prizes.json', { source: 'smok95/lotto', updated: today, latest: rows.at(-1)[0], price: { until87: 2000, from88: 1000 },
  fields: ['회차', '날짜', '1등금액', '2등금액', '3등금액', '4등금액', '5등금액', '1등수', '2등수', '3등수', '4등수', '5등수'], rows });
const nets = simulateCrowd(draws, rows, { players: 10000, seed: 4242 });
write('crowd.json', { n: nets.length, rounds: draws.length, profitable: nets.filter((x) => x > 0).length, median: nets[Math.floor(nets.length / 2)], sorted: nets });
write('styles.json', computeStyles(draws, rows));
write('latest.json', { latest: draws.length, date: rows.at(-1)[1], updated: today });
console.log(`갱신 완료: ${draws.length}회 (최신 ${rows.at(-1)[1]})`);
