// 번호 스타일: 번호 비중 방식 + 조건(홀짝·구간·합계·연속). 모든 스타일의 당첨 확률은 같아요.
import { satisfies, numsOf } from './engine.mjs';

export const DEFAULT_STYLE = 'mix';
export const STYLES = [
  { id: 'mix',      name: '골고루 섞기형',     dot: '#262B78', method: 'mix',      desc: '많이 나온 번호·최근 번호·오래 쉰 번호를 평균내서 섞어요 (기본)' },
  { id: 'balanced', name: '균형형',           dot: '#c9a227', method: 'rules',    desc: '번호 비중은 똑같이, 홀짝·구간·합계만 고르게 맞춰요' },
  { id: 'hot',      name: '요즘 뜨는 번호형', dot: '#F04452', method: 'recent50', desc: '최근 50회에 자주 나온 번호를 조금 더 자주 넣어요' },
  { id: 'rest',     name: '오래 쉰 번호형',   dot: '#2b96dc', method: 'gap',      desc: '한동안 안 나온 번호를 조금 더 자주 넣어요' },
  { id: 'freq',     name: '많이 나온 번호형', dot: '#8cc63f', method: 'freq',     desc: '역대 많이 나온 번호를 조금 더 자주 넣어요' },
];
export const styleOf = (id) => STYLES.find((s) => s.id === id) || STYLES[0];

// 과거 당첨번호 중 이 조건(기본 조건)에 맞은 비율
export function pastPassRate(draws, rules = {}) {
  let ok = 0; for (const r of draws) if (satisfies(numsOf(r), rules)) ok++;
  return ok / draws.length;
}
