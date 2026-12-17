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
| 🍽️ 식단 | 식사 사진 기록 + 총 칼로리 카드. 사진은 640px JPEG 로 줄여 저장, 분석 결과가 오면 kcal·메뉴·탄단지 표시 |
| 📅 달력 | 완료일 도장, 연속 달성일 스트릭, 이번 달 완료일. 날짜를 누르면 그날 운동 + 식단·총 kcal 상세 |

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

## 식단 경로 (같은 날짜 노드 안)

```
https://heung-office-default-rtdb.firebaseio.com/apps/workout-2026/days/{YYYY-MM-DD}/meals/{mealId}.json
```

```json
{
  "id": "meal_1765937400000",
  "mealType": "점심",
  "memo": "아이스아메리카노랑 빵 반쪽",
  "imageData": "data:image/jpeg;base64,...",
  "createdAt": "2026-12-17T11:10:00+09:00",
  "analyzed": false,
  "calories": null,
  "summary": null,
  "comment": null,
  "details": null
}
```

- 사진은 긴 쪽 640px 이하 JPEG(quality 0.68) 로 줄여 `imageData` 에 Data URL 문자열로 저장합니다(보통 40~100KB).
- `mealType` 은 `아침` / `점심` / `저녁` / `간식` 중 하나.
- **운동 필드와 섞이지 않게 주의**: 운동 저장은 `days/{날짜}.json` 에 `completed`·`jumpRopeSets`·`squatSets`·`completedAt` 만 PATCH 하고,
  식단은 `days/{날짜}/meals/{mealId}.json` 노드만 PUT/DELETE 합니다. 어느 쪽도 `days/{날짜}.json` 을 PUT 으로 통째 덮어쓰지 않습니다.

### 분석 결과 채우는 법 (자동 분석 작업용)

사진을 보고 아래처럼 PATCH 하면 앱이 바로 `OOO kcal` 카드로 보여 줍니다.

```bash
curl -s -X PATCH \
  "https://heung-office-default-rtdb.firebaseio.com/apps/workout-2026/days/2026-12-17/meals/meal_1765937400000.json" \
  -H 'Content-Type: application/json' \
  -d '{"analyzed":true,"calories":520,"summary":"아이스 아메리카노 + 크루아상","comment":"빵 반쪽이라 탄수화물은 적당해요.","details":{"carbs":62,"protein":11,"fat":18},"analyzedAt":"2026-12-17T11:20:00+09:00"}'
```

- `calories`: 숫자(kcal). `summary`: 메뉴명. `comment`: 한 줄 요약. `details`: 탄/단/지 등(객체·문자열 모두 허용).
- `analyzed: true` 이고 `calories > 0` 인 것만 오늘 총 칼로리에 더해집니다(분석 전 기록은 `⏳ 칼로리 분석 대기 중`).
- 사진을 수정하면 앱이 `analyzed` 를 `false` 로 되돌리므로 다시 분석하면 됩니다.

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
