# 더 브릿지 (THE BRIDGE)

사람과 지역, 세상을 잇는 미디어 — 지역 인터넷신문 홈페이지.

- 미리보기: <https://jaginaya1-del.github.io/thebridgenews/>
- 기사 관리자: <https://jaginaya1-del.github.io/thebridgenews/admin.html>
- 도메인(연결 예정): <https://thebridgenews.kr>

## 구조

| 파일 | 설명 |
|---|---|
| `index.html` | 홈 (제호·네비게이션·톱 헤드라인·주요 소식·최신 기사) |
| `article.html` | 기사 읽기 화면 `?id=기사ID` |
| `admin.html` | 기사 관리자 (비밀번호 보호) |
| `css/style.css` | 전체 디자인 (종이신문·에디토리얼 톤) |
| `assets/img/` | 지면 예시 이미지 (창간 준비용 편집 예시) |
| `js/config.js` | 제호·발행인·연락처 등 사이트 설정 |
| `js/core.js` | 데이터 연결(Firebase Realtime Database REST), 약관·방침 문서, 공통 UI |
| `js/home.js` | 홈 화면 렌더링 |
| `js/article.js` | 기사 화면 렌더링 |
| `js/admin.js` | 관리자 화면 (기사 작성·수정·삭제, 사진 압축 업로드, 설정) |

## 기사 저장 위치

Firebase Realtime Database `heung-office-default-rtdb`의 하위 경로를 사용합니다.

- `/thebridgenews/articles/{기사ID}` — 기사 본문
- `/thebridgenews/meta` — 사이트 공개 여부, 관리자 비밀번호 해시, 등록 정보

## 디자인

따뜻한 미색 종이 바탕(#F6F3EC)과 먹색 잉크(#1E1C1A), 얇은 구분선(#CFC8BA)으로 구성한
종이신문 지면 스타일입니다. 제호·영문 라벨·날짜·쪽번호는 Playfair Display,
한글 본문과 헤드라인은 Noto Serif KR 을 씁니다.

- 상단: 날짜 / VOL.·NO. / 제호 / 슬로건 / 카테고리
- 지면: 리드 기사 · 대표 사진 · TOP STORIES 3단 → COMMUNITY · LIFESTYLE · QUOTE 3단 → LATEST 목록
- 창간 준비 중에는 실제 기사 대신 편집 예시 지면이 보입니다. (등록 후 사이트 공개를 켜면 실제 기사로 바뀝니다)

## 운영 메모

1. **등록 전에는 사이트 공개를 켜지 않습니다.** 홈은 ‘창간 준비 중’ 화면을 보여 주고, 기사는 임시저장만 합니다.
2. 기사는 `status: published` 이면서 `meta.siteOpen === true` 일 때만 홈에 나타납니다.
3. 등록증이 나오면 관리자 → 설정에서 등록번호·등록일·발행소 주소를 입력하면 하단 표기에 바로 반영됩니다.
4. 도메인 연결 시 이 저장소 루트에 `CNAME` 파일(`thebridgenews.kr`)을 추가하고, 가비아 DNS에 GitHub Pages 주소를 설정합니다.

## 법적 표기

푸터에 제호 / 등록번호 / 등록일 / 발행인·편집인 / 청소년보호책임자 / 발행소 / 연락처를 표기하고,
이용약관 · 개인정보처리방침 · 청소년보호정책은 모달로 전문이 열립니다.
