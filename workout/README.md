# 오늘의 운동 — 줄넘기·스쿼트·킥백 (PWA)

성은 님의 매일 운동 기록 앱. GitHub Pages에서 바로 설치해 쓰는 정적 PWA입니다.
빌드 도구 없음 — `index.html` 하나에 화면·로직·스타일이 모두 들어 있습니다.

- 주소: <https://jaginaya1-del.github.io/-/workout/>
- 저장소 경로: `workout/` (main 브랜치) → `deploy_pages.sh` 가 gh-pages 로 복사

## 화면

| 탭 | 내용 |
| --- | --- |
| ⏳ 줄넘기 | 모래시계 애니메이션 + 남은 시간, 2세트 진행. **⏱ 시간 모드**(`5분` / `10분` 선택 → 카운트다운 종료 시 세트 도장, 기본 10분)와 **🔢 100개씩 모드**(목표 `300·500·1,000개` 중 선택, `+100개` 버튼으로 묶음 카운트 → 목표 달성 또는 `세트 완료!` 시 세트 도장) 전환 |
| 🦵 스쿼트 | 화면 가득 대왕 숫자(기본 30개×3세트). 직접 터치 / 자동 템포(2·2.5·3초) |
| 🍑 킥백 | 스탠딩 킥백 3세트(1세트 = 오른쪽 50개 + 왼쪽 50개). 직접 터치(화면을 눌러 세기, 좌우 선택 가능) / 자동 템포(0.5·1·1.5·2초, 기본 1초 — 오른쪽 50회 → 반대쪽 준비 5초 카운트다운 → 왼쪽 50회 자동 진행, 완료 시 자동 도장) |
| 🍽️ 식단 | 식사 기록(사진 또는 글 메모) + 총 칼로리 카드. 상단 카드에 하루 목표 칼로리(기본 1,500 kcal)·목표 단백질(기본 85 g) 대비 진행 게이지와 남은 양 표시(목표 달성 시 `✓ 목표 달성!`). 사진은 640px JPEG 로 줄여 저장, 분석 결과가 오면 kcal·메뉴·탄단지 표시. **사진 없이 먹은 내용만 적어도 저장됩니다.** 날짜 이동·수정·삭제·사진 크게보기 |
| 📅 달력 | 완료일 도장, 연속 달성일 스트릭, 이번 달 완료일, 오늘의 운동 시간표(세트 달성 시 ✓). 날짜를 누르면 그날 운동 + 식단·총 kcal 상세 |

기본값: 줄넘기 10분 × 2세트(시간 모드 5분/10분 선택 또는 100개씩 모드 목표 1,000개), 스쿼트 30개 × 3세트, 스탠딩 킥백 오른쪽 50개 + 왼쪽 50개 × 3세트, 스쿼트 자동 템포 2.5초, 스탠딩 킥백 자동 템포 1초, 하루 목표 칼로리 1,500 kcal, 하루 목표 단백질 85 g.
설정(⚙)에서 분/개수/간격과 식단 목표(칼로리 100 kcal 단위·단백질 5 g 단위, 프리셋 포함)를 바꿀 수 있고, 값은 기기에만 저장됩니다 — 줄넘기 시간·스쿼트·식단 설정은 localStorage `workout.settings.v1`, 스탠딩 킥백 자동 템포는 별도 키 `workout.kickbackTempo.v1`, 줄넘기 100개씩 모드(모드·목표·오늘 센 개수)는 `workout.ropeCount.v1` 에 저장됩니다.
줄넘기 100개씩 모드의 `+100개` 개수는 날짜별로 초기화되고, 목표에 도달하면 시간 모드와 똑같이 `jumpRopeSets`를 1 올려 저장합니다(목표 전 `세트 완료!`로 마감해도 동일).
목표 게이지는 그날 `meals` 중 `analyzed === true` 인 항목의 `calories` 합과 `details.protein` 합으로 계산합니다.

### 오늘의 운동 시간표 (달력 탭 하단)

| 시간 | 운동 |
| --- | --- |
| 09:30 | 줄넘기 1세트 |
| 11:00 | 스쿼트 1세트 + 스탠딩 킥백 1세트 |
| 14:00 | 스탠딩 킥백 2세트 (오른쪽 50 · 왼쪽 50) |
| 15:00 | 스쿼트 2세트 |
| 16:00 | 줄넘기 2세트 |
| 18:00 | 스쿼트 3세트 |
| 20:00 | 스탠딩 킥백 3세트 (오른쪽 50 · 왼쪽 50) |

줄넘기 2세트 + 스쿼트 3세트 + 스탠딩 킥백 3세트(총 8세트)를 모두 채우면 자동으로 오늘 완료 처리되고, 상단 **[오늘 운동 완료!]** 로 수동 확정·취소도 됩니다.
세트 알약(✓ 1세트 …)을 누르면 그 세트 완료를 취소할 수 있습니다.

## 저장 경로 (Firebase RTDB)

```
https://heung-office-default-rtdb.firebaseio.com/apps/workout-2026/days/{YYYY-MM-DD}.json
```

하루 기록 구조(항상 5개 필드를 꽉 채워 PATCH):

```json
{ "completed": true, "jumpRopeSets": 2, "squatSets": 3, "kickbackSets": 3, "completedAt": "2026-12-17T01:35:49.352Z" }
```

- 날짜 키는 Asia/Seoul 기준 `YYYY-MM-DD`.
- 진행 중이면 `completed: false`, `completedAt` 은 `null`(삭제).
- `completed(완료)` 는 줄넘기 2세트 + 스쿼트 3세트 + 스탠딩 킥백 3세트를 모두 채우면 자동으로 `true` 가 됩니다(수동 완료 버튼으로 그냥 확정할 수도 있음).
- `kickbackSets` 는 0~3(하루 3세트). 이 필드가 없던 예전 날짜 기록은 `0` 으로 읽습니다(에러 없음).
- 리마인드 알림(check.sh)은 이 URL을 GET 해서 `completed !== true` 이면 알리면 됩니다.
  기록이 아예 없으면 응답이 `null` 입니다(그날 아무것도 안 한 상태).

## 🔥 오운완 챌린지 자동 연동 (운동 세트 수만)

개인 앱의 **운동 세트 도장(완료·취소·수정)** 이 챌린지 앱(`../workout-challenge/`)의 새 Firebase RTDB 로도 자동 전송됩니다.
**식단(`meals`)은 절대 보내지 않습니다.**

- 설정 위치: **📅 달력 탭 하단 '오운완 챌린지 자동 연동' 카드** (방 코드 입력 · 연동 켜기/끄기 · 지금 동기화 · 마지막 동기화 상태)
- 방 코드는 카드에서 입력하거나 `?challengeRoom=코드` 로 열면 저장됩니다.
- 저장 키: `w.challenge.room`(방 코드) · `w.challenge.memberId`(기기 고유값) · `w.challenge.enabled` · `w.challenge.profile.v1`(기본 `{ nickname: '성은', avatar: '🐯', joinedAt }`) · `w.challenge.pending.v1` · `w.challenge.status.v1`
- 전송 주소(`PUT`):

```
https://owunwan-challenge-default-rtdb.asia-southeast1.firebasedatabase.app/rooms/{roomCode}/members/{memberId}/profile.json
https://owunwan-challenge-default-rtdb.asia-southeast1.firebasedatabase.app/rooms/{roomCode}/members/{memberId}/days/{YYYY-MM-DD}.json
```

```json
{ "completed": true, "jumpRopeSets": 2, "squatSets": 3, "kickbackSets": 3, "completedAt": "2026-12-22T01:35:49.352Z" }
```

- 도장을 찍을 때마다 그 날짜 하나를 `PUT` 합니다(350ms 모아서). 실패(오프라인 등)는 개인 기록을 막지 않고 `w.challenge.pending.v1` 대기열에 남아 다음에 다시 보냅니다.
- **[지금 동기화]** 는 프로필과 개인 앱에 기록된 운동 날짜 전체를 `/days.json` 로 한 번에 보냅니다.
- 기존 개인 저장소 `heung-office-default-rtdb` (`apps/workout-2026/days/{날짜}`) 와 식단·8세트 로직·템포·알림 기능은 그대로입니다.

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

- **사진은 선택 항목** — 사진(`imageData`)과 글 메모(`memo`) 중 하나만 있으면 저장됩니다. 둘 다 비어 있을 때만 `사진이나 먹은 내용을 한 줄 적어 주세요` 로 막습니다.
- 사진을 넣으면 긴 쪽 640px 이하 JPEG(quality 0.6) 로 줄여 `imageData` 에 Data URL 문자열로 저장합니다(보통 60~90KB).
- 사진 없이 저장한 기록은 `imageData` 필드를 **아예 보내지 않습니다**. 목록 카드는 `.meal-thumb.empty`(`🍽️`), 달력 상세는 `.ph`(`🍽️`) 자리표시자로 그려지고, 나중에 `✏️ 수정`에서 사진만 더하면 그때 `imageData` 가 붙습니다.
- `mealType` 은 `아침` / `점심` / `저녁` / `간식` 중 하나.
- **운동 필드와 섞이지 않게 주의**: 운동 저장은 `days/{날짜}.json` 에 `completed`·`jumpRopeSets`·`squatSets`·`kickbackSets`·`completedAt` 만 PATCH 하고,
  식단은 `days/{날짜}/meals/{mealId}.json` 노드만 건드립니다. 어느 쪽도 `days/{날짜}.json` 을 PUT 으로 통째 덮어쓰지 않습니다.
- 새 식단은 `PUT`(노드 전체, 사진이 없으면 `imageData` 생략 — 빈 문자열도 넣지 않음), 수정은 `PATCH`(바뀐 필드만: `mealType`·`memo`·`editedAt`, 사진을 바꿨을 때만 `imageData` 와 분석 필드 초기화).
  → 수정할 때 서버가 채워 둔 분석 결과(`analyzed`·`calories`·`summary`·`comment`·`details`)를 지우지 않습니다.
- 연결이 불안정하면 식단 저장은 기기 대기렬(localStorage `workout.meals.pending.v1`)에 남았다가 8초마다 자동 재시도하고,
  그동안 카드에 `☁️ 저장 대기` 배지가 붙습니다. 앱을 닫았다 열어도 대기분은 화면에 남습니다.
- 날짜를 바꿔 지난 식단도 볼 수 있고(‹ ›), 달력에서 날짜를 누르면 그날 운동 + 식단·총 kcal 상세 시트가 열립니다.

### 분석 결과 채우는 법 (자동 분석 작업용)

사진(또는 사진이 없는 기록은 `mealType`+`memo`)을 보고 아래처럼 PATCH 하면 앱이 바로 `OOO kcal` 카드로 보여 줍니다.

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

## 🔔 푸시 알림 (Web Push)

앱 상단(오늘 요약 바 아래)의 **🔔 푸시 알림 켜기** 버튼을 누르면 브라우저 알림 권한을 묻고,
`registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey })` 로 구독한 뒤
Firebase 에 저장합니다. 구독이 있으면 버튼이 **🔔 푸시 알림 켜짐 ✅** 로 바뀌고, 다시 누르면 구독을 해지하고 Firebase 에서 지웁니다.

```
https://heung-office-default-rtdb.firebaseio.com/apps/workout-2026/pushSubscriptions/{safeKey}.json
```

- `safeKey` = 구독 `endpoint` 의 SHA-256 hex(64자) — Firebase 키로 안전한 문자열.
- 구독 JSON:

```json
{
  "endpoint": "https://fcm.googleapis.com/fcm/send/...",
  "keys": { "p256dh": "...", "auth": "..." },
  "userAgent": "Mozilla/5.0 ...",
  "updatedAt": "2026-12-18T03:20:00.000Z"
}
```

- VAPID **공개키**는 `index.html` 의 `VAPID_PUBLIC_KEY` 상수에만 들어 있습니다.
  **개인키**는 저장소가 아니라 예약 액션 `scheduled-actions/🏃‍♀️-매일-운동-알림-및-남편-인증/state/vapid.json` 에만 있습니다(절대 커밋 금지).
- 알림 발송: 같은 예약 액션 폴더의 `send_push.py`
  (`python3 send_push.py --title "..." --body "..."`, `--dry-run`, `--selftest`). 404/410 만료 구독은 자동 삭제합니다.
- `sw.js` 의 `push` 이벤트가 `showNotification(title, { body, icon, badge, vibrate, tag, data })` 로 띄우고,
  알림을 누르면(`notificationclick`) 열려 있는 운동 앱 창을 포커스하거나 앱을 새로 엽니다.
- 아이폰 사파리는 “홈 화면에 추가”로 설치한 앱(standalone)에서만 푸시가 되므로, 일반 탭에서는 안내 문구만 보여 줍니다.
  알림 권한이 차단(`denied`)된 경우에도 사이트 설정에서 허용으로 바꾸라는 안내가 뜹니다.

## 파일

| 파일 | 설명 |
| --- | --- |
| `index.html` | 앱 전체 (CSS·JS 인라인) |
| `manifest.webmanifest` | PWA 설정 — `id`/`start_url`/`scope` 모두 `/-/workout/` |
| `sw.js` | 앱 껍데기 캐시 + Web Push(`push`·`notificationclick`). `VERSION` 상수를 올리면 새 캐시로 교체 |
| `icon-*.png`, `apple-touch-icon.png`, `favicon-32.png` | 아이콘 |
| `../tools/make_workout_icon.py` | 아이콘 생성 스크립트(원본 `tools/workout-icon-source.png`) |

## 배포

```bash
git add -A && git commit -m "..." && git push origin main
./deploy_pages.sh      # main → gh-pages 복사 (Pages 소스가 gh-pages)
```

파일을 고치면 `index.html` 의 `?v=` 값(manifest·아이콘·sw.js)과 `sw.js` 의 `VERSION` 을 함께 올려 주세요.
GitHub Pages 캐시 때문에 그대로 두면 옛 파일이 남습니다.
