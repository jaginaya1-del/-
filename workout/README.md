# 오늘의 운동 — 줄넘기·스쿼트 (PWA)

성은 님의 매일 운동 기록 앱. GitHub Pages에서 바로 설치해 쓰는 정적 PWA입니다.
빌드 도구 없음 — `index.html` 하나에 화면·로직·스타일이 모두 들어 있습니다.

- 주소: <https://jaginaya1-del.github.io/-/workout/>
- 저장소 경로: `workout/` (main 브랜치) → `deploy_pages.sh` 가 gh-pages 로 복사

## 화면

| 탭 | 내용 |
| --- | --- |
| ⏳ 줄넘기 | 모래시계 애니메이션 + 남은 시간(기본 10:00), 2세트 진행. 시작/일시정지/리셋 |
| 🦵 스쿼트 | 화면 가득 대왕 숫자(기본 30개×3세트). 직접 터치 / 자동 템포(2·2.5·3초) |
| 📅 달력 | 완료일 도장, 연속 달성일 스트릭, 이번 달 완료일 |

기본값: 줄넘기 10분 × 2세트, 스쿼트 30개 × 3세트, 자동 템포 2.5초.
설정(⚙)에서 분/개수/간격을 바꿀 수 있고, 값은 기기에만 저장(localStorage)됩니다.

두 운동을 모두 채우면 자동으로 오늘 완료 처리되고, 상단 **[오늘 운동 완료!]** 로 수동 확정·취소도 됩니다.
세트 알약(✓ 1세트 …)을 누르면 그 세트 완료를 취소할 수 있습니다.

## 저장 경로 (Firebase RTDB)

```
https://heung-office-default-rtdb.firebaseio.com/apps/workout-2026/days/{YYYY-MM-DD}.json
```

하루 기록 구조(항상 4개 필드를 꽉 채워 PATCH):

```json
{ "completed": true, "jumpRopeSets": 2, "squatSets": 3, "completedAt": "2026-12-17T01:35:49.352Z" }
```

- 날짜 키는 Asia/Seoul 기준 `YYYY-MM-DD`.
- 진행 중이면 `completed: false`, `completedAt` 은 `null`(삭제).
- 리마인드 알림(check.sh)은 이 URL을 GET 해서 `completed !== true` 이면 알리면 됩니다.
  기록이 아예 없으면 응답이 `null` 입니다(그날 아무것도 안 한 상태).

예시 확인:

```bash
curl -s "https://heung-office-default-rtdb.firebaseio.com/apps/workout-2026/days/$(TZ=Asia/Seoul date +%F).json"
```

## 파일

| 파일 | 설명 |
| --- | --- |
| `index.html` | 앱 전체 (CSS·JS 인라인) |
| `manifest.webmanifest` | PWA 설정 — `id`/`start_url`/`scope` 모두 `/-/workout/` |
| `sw.js` | 앱 껍데기 캐시. `VERSION` 상수를 올리면 새 캐시로 교체 |
| `icon-*.png`, `apple-touch-icon.png`, `favicon-32.png` | 아이콘 |
| `../tools/make_workout_icon.py` | 아이콘 생성 스크립트(원본 `tools/workout-icon-source.png`) |

## 배포

```bash
git add -A && git commit -m "..." && git push origin main
./deploy_pages.sh      # main → gh-pages 복사 (Pages 소스가 gh-pages)
```

파일을 고치면 `index.html` 의 `?v=` 값(manifest·아이콘·sw.js)과 `sw.js` 의 `VERSION` 을 함께 올려 주세요.
GitHub Pages 캐시 때문에 그대로 두면 옛 파일이 남습니다.
