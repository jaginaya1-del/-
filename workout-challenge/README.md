# 오운완 챌린지 — 함께하는 8세트 운동 (PWA)

성은 님의 운동 앱(`../workout/`)을 친구들과 함께 쓰는 **공개 챌린지**로 새로 만든 정적 PWA입니다.
빌드 도구 없음 — `index.html` 하나에 화면·로직·스타일이 모두 들어 있습니다.
(기존 개인 운동 앱 `/-/workout/` 과 기존 `heung-office-default-rtdb` 는 건드리지 않습니다. 식단 기능 없음.)

- 주소: <https://jaginaya1-del.github.io/-/workout-challenge/>
- 저장소 경로: `workout-challenge/` (main) → `deploy_pages.sh` 가 gh-pages 로 복사

## 화면 (탭 4개)

| 탭 | 내용 |
| --- | --- |
| ⏳ 오늘 운동 | 히어로(총 8세트 진행률·도장 알약·연속일) + 운동 3개 세그먼트. **줄넘기 · 제자리 뛰기**(2세트): `5분 타이머`(고정, 기본·첫 화면) 또는 `100개씩`(500개 고정 목표, +100개 버튼). **스쿼트**(3세트 × 30개): `3초 자동 템포`(고정) 또는 직접 터치. **스탠딩 킥백**(3세트 × 좌우 50개): `1.5초 자동 템포`(고정) — 오른쪽 50 → 5초 전환 → 왼쪽 50 → 자동 도장. 8세트를 채우면 오늘 완료 자동 도장 |
| 🏆 챌린지 | 방 코드 생성/입력, 초대 링크(`?room=코드`) 복사, **📈 월간 챌린지 그래프**(1일~말일 × 0~8세트 인라인 SVG — 멤버별 꺾은선, 범례 칩으로 한 명만 강조, 날짜 탭 요약, 이전/다음 달 이동), 오늘 멤버별 도장 현황(줄넘기 0/2 · 스쿼트 0/3 · 킥백 0/3 막대, 연속 출석 배지), 응원 버튼 🔥 👏 💪, 수동 새로고침 |
| 📊 랭킹 | 이번 주(월~일) 총 세트 수 → 완료일수 순위표, 내 순위 강조 |
| ⚙️ 설정 | 닉네임·아바타 이모지(🐯🐰🐱🐶🐻🦊… 14종), 하루 목표 안내, 🔔 운동 알림 받기(Web Push), 홈 화면 추가(PWA), 데이터 초기화 |

## 지금 상태 — 실시간 동기화 모드

`index.html` 상단의 두 상수가 채워져 **실시간 동기화 모드**로 동작합니다.

```js
var FIREBASE_RTDB_URL = 'https://owunwan-challenge-default-rtdb.asia-southeast1.firebasedatabase.app';
var VAPID_PUBLIC_KEY = 'BNmrgSfK5JK7Ttqbc5cNIHMjVo_hchiRRZzVFcDTo0_MwybFtnHd1j29wBuvC8SNw6EjlamwWfFaENg5miu2VDY'; // 공개키 — 개인키는 저장소에 없음
```

- 새 무료 Firebase Realtime Database(`owunwan-challenge-default-rtdb`, asia-southeast1)를 씁니다.
  - ⚠️ 기존 `heung-office-default-rtdb` 는 무료 다운로드 한도 초과 상태라 **재사용하지 않습니다.**
  - 규칙은 테스트 모드(공개 읽기/쓰기, 2027-01-21까지)입니다.
- 방을 만들면 `/rooms/{roomCode}` 에 저장되고, 멤버·기록·응원이 RTDB REST 로 실시간 동기화됩니다.
  - 로컬 체험 모드의 샘플 멤버 3명(민지·현우·서아)은 나오지 않고, 상단 배지가 `실시간 동기화 모드 · 방을 만들어 보세요` / `● 실시간 동기화 중 · 방 {코드}` 로 표시됩니다.
  - 내 기록은 `oc.days.v1` 에도 함께 남고, 저장에 실패하면 `oc.pending.v1` 대기열에 남아 다음 새로고침/저장 때 다시 보냅니다.
- [운동 알림 받기]는 `VAPID_PUBLIC_KEY` 가 채워져 활성화됩니다. 실제 발송에는 GitHub Actions Secrets(`CHALLENGE_FIREBASE_URL`, `CHALLENGE_VAPID_PRIVATE_KEY`, `CHALLENGE_VAPID_PUBLIC_KEY`, `CHALLENGE_VAPID_SUBJECT`) 등록과 워크플로 실행이 필요합니다.
- 개인 운동 앱 `../workout/` 의 **🔥 오운완 챌린지 자동 연동** 카드에서 같은 방 코드를 입력하면,
  운동 세트 도장(완료·취소·수정) 때마다 이 방의 같은 `memberId` 아래로 **운동 세트 수만** `PUT` 됩니다(식단은 보내지 않음).

### 설정 메모 (이미 반영됨 · 남은 작업)

1. ~~새 무료 Firebase 프로젝트 생성 → Realtime Database 만들기~~ 완료 (`owunwan-challenge-default-rtdb`, asia-southeast1).
2. ~~웹 푸시 VAPID 키 쌍 발급 → 공개키를 `VAPID_PUBLIC_KEY` 에 반영~~ 완료 (개인키는 저장소·Git에 두지 않음).
3. **GitHub Secrets 등록** (저장소 Settings → Secrets and variables → Actions):
   `CHALLENGE_FIREBASE_URL`, `CHALLENGE_VAPID_PRIVATE_KEY`, `CHALLENGE_VAPID_PUBLIC_KEY`, `CHALLENGE_VAPID_SUBJECT`(`mailto:...`)
4. **Actions 탭 → `오운완 챌린지 운동 알림 (Web Push)` → Run workflow** 로 수동 실행해 확인합니다.
   Secrets 가 비어 있는 동안에는 안내 로그만 남기고 `exit 0` 으로 끝나 빨간불이 되지 않습니다.
   (워크플로 파일 푸시는 GitHub App 권한 제한으로 막혀 `scripts/workout-challenge-push.yml` 원본을 보관 중)

### 동기화 데이터 모양 (RTDB REST)

```
/rooms/{roomCode}/meta = { createdAt, createdBy, app }
/rooms/{roomCode}/members/{memberId}/profile = { nickname, avatar, joinedAt }
/rooms/{roomCode}/members/{memberId}/days/{YYYY-MM-DD} = { completed, jumpRopeSets, squatSets, kickbackSets, completedAt }
/rooms/{roomCode}/cheers/{YYYY-MM-DD}/{targetMemberId}/{eventId} = { from, type: fire|clap|muscle, at }
/pushSubscriptions/{memberId} = { endpoint, keys:{p256dh, auth}, nickname, avatar, userAgent, updatedAt }
```

- 호출은 **초기 로드 · 기록 저장 시 · 수동 새로고침 버튼 · 탭 전환(챌린지/랭킹) · 온라인 복귀** 때만 일어납니다(주기 폴링 없음 — 무료 한도 보호).
- 개인 운동 앱 `../workout/` 은 이 중 `members/{memberId}/profile` 과 `members/{memberId}/days/{YYYY-MM-DD}` 만 `PUT` 합니다(식단 `meals` 미포함).

### 운동 알림 시간표 (KST) — GitHub Actions `workout-challenge-push.yml`

| KST | UTC cron | 멘트 |
| --- | --- | --- |
| 09:30 | `30 0 * * *` | ⏳ 줄넘기·제자리 뛰기 1세트 |
| 11:00 | `0 2 * * *` | 🦵🍑 스쿼트 1세트 + 스탠딩 킥백 1세트 |
| 14:00 | `0 5 * * *` | 🍑 스탠딩 킥백 2세트 |
| 15:00 | `0 6 * * *` | 🦵 스쿼트 2세트 |
| 16:00 | `0 7 * * *` | ⏳ 줄넘기·제자리 뛰기 2세트 |
| 18:00 | `0 9 * * *` | 🦵 스쿼트 3세트 |
| 20:00 | `0 11 * * *` | 🍑 스탠딩 킥백 3세트 (오늘 8세트 마무리) |

- 발송기: `scripts/send_challenge_push.py` (pywebpush). `--dry-run`, `--selftest`, `--slot 09:30` 지원.
- 404/410 만료 구독은 자동으로 `/pushSubscriptions/{memberId}` 에서 지웁니다.
- 아이폰은 **공유 → “홈 화면에 추가”** 로 설치한 앱(standalone)에서만 푸시 허용이 됩니다. 안드로이드 크롬은 바로 가능합니다.

## 파일

| 파일 | 설명 |
| --- | --- |
| `index.html` | 앱 전체 (CSS·JS 인라인, `APP_NAME`·`FIREBASE_RTDB_URL`·`VAPID_PUBLIC_KEY` 상수 포함) |
| `manifest.webmanifest` | PWA 설정 — `id`/`start_url`/`scope` 모두 `/-/workout-challenge/` |
| `sw.js` | 앱 껍데기 캐시 + Web Push(`push`·`notificationclick`). `VERSION` 을 올리면 새 캐시로 교체 |
| `icon-*.png`, `apple-touch-icon.png`, `favicon-32.png` | 아이콘 (`../tools/make_challenge_icon.py` 로 생성) |
| `../scripts/send_challenge_push.py` | GitHub Actions Web Push 발송기 |
| `../.github/workflows/workout-challenge-push.yml` | KST 7개 시간대 cron + 수동 실행(workflow_dispatch) |

## 배포

```bash
git add -A && git commit -m "..." && git push origin main
./deploy_pages.sh      # main → gh-pages 복사 (Pages 소스가 gh-pages)
```

파일을 고치면 `index.html` 의 `?v=` 값(manifest·아이콘·sw.js)과 `sw.js` 의 `VERSION` 을 함께 올려 주세요.
