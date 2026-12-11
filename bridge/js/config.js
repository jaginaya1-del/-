/* =========================================================
   더 브릿지 (THE BRIDGE) — 사이트 설정
   이 파일의 값만 고치면 사이트 전체 표기가 바뀝니다.
   ========================================================= */
window.BRIDGE = {

  site: {
    name:     '더 브릿지',
    nameEn:   'THE BRIDGE',
    tagline:  '사람과 지역, 세상을 잇는 미디어',
    // 경기도청 인터넷신문 등록 정보 (등록증이 나오면 아래 값을 채워 주세요)
    regNo:    '등록 신청 예정',
    regDate:  '등록 신청 예정',
    publisher:'길성은',   // 발행인
    editor:   '길성은',   // 편집인
    youth:    '길성은',   // 청소년보호책임자
    address:  '경기도 광주시 (상세 주소 추후 반영)',
    email:    'jaginaya1@gmail.com',
    phone:    '',
    domain:   'thebridgenews.kr'
  },

  // 기사 저장소 — 지금 쓰고 계신 Firebase Realtime Database의 하위 경로
  db: {
    base: 'https://heung-office-default-rtdb.firebaseio.com',
    root: '/thebridgenews'
  },

  categories: [
    { key:'all',     label:'전체',        en:'ALL' },
    { key:'local',   label:'지역·사회',   en:'LOCAL' },
    { key:'economy', label:'경제·상권',   en:'BIZ' },
    { key:'culture', label:'문화·라이프', en:'LIFE' },
    { key:'people',  label:'피플·인터뷰', en:'PEOPLE' },
    { key:'opinion', label:'오피니언',    en:'OPINION' }
  ],

  // 관리자 첫 비밀번호: thebridge2026  (관리자 화면 [설정] 탭에서 바꿀 수 있습니다)
  // 아래는 그 비밀번호의 SHA-256 값입니다. 비밀번호 자체는 저장되지 않습니다.
  adminHash: '2c916965ff8713248501240d7928fd228472ff4fa418521738ffa8b33ac10619',

  // 발행 전에는 항상 true 로 두세요. (등록 완료 후 관리자 화면에서 끄면 기사가 공개됩니다)
  defaultSiteOpen: false
};
