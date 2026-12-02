# lotto-jombo-data
"로또 존버" 앱이 읽는 공개 데이터예요. GitHub Actions 가 매주 갱신하고 GitHub Pages 로 내보내요.
- `all.json` 회차별 번호 `[회차, n1..n6, 보너스]` · `prizes.json` 회차별 등수별 당첨금·당첨자 수 · `crowd.json` 가상 1만 명 존버 손익 분포 · `styles.json` 스타일 고르기용(후보 수 전수 계산·스타일별 가상 400명 존버) · `latest.json` 최신 회차
- 출처: 공개 저장소 smok95/lotto (회차 연속·번호 형식·당첨금 존재를 검증하고, 이전 데이터와 번호가 달라지면 실패해요)
- 로컬: `node scripts/update.mjs && node scripts/check.mjs`
- 엔진(`engine/`)은 앱 저장소의 `engine/`과 같은 파일이에요. 앱 쪽을 고치면 여기에도 복사하세요.
