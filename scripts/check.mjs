// 배포된 데이터가 서로 맞는지 점검: 회차 수가 all/prizes/crowd/latest 에서 같아야 해요
import fs from 'node:fs';
const r = (f) => JSON.parse(fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'));
const a = r('all.json'), p = r('prizes.json'), c = r('crowd.json'), l = r('latest.json'), st = r('styles.json');
const ok = a.length === p.rows.length && a.length === c.rounds && a.length === l.latest && c.sorted.length === c.n && st.rounds === a.length && st.accept.total === 8145060;
console.log(ok ? `OK ${a.length}회` : 'MISMATCH', { all: a.length, prizes: p.rows.length, crowd: c.rounds, latest: l.latest, styles: st.rounds });
process.exit(ok ? 0 : 1);
