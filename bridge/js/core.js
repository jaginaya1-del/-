/* =========================================================
   더 브릿지 — 공통 코어 (설정 · 데이터 · 렌더링 · 약관 모달)
   ========================================================= */
(function () {
  'use strict';

  var C = window.BRIDGE;
  var DB = C.db.base.replace(/\/$/, '') + C.db.root;

  /* ---------------- utils ---------------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function fmtDate(ts) {
    if (!ts) return '';
    var d = new Date(ts);
    return d.getFullYear() + '.' + pad(d.getMonth() + 1) + '.' + pad(d.getDate());
  }
  function fmtDateTime(ts) {
    if (!ts) return '';
    var d = new Date(ts);
    return fmtDate(ts) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  function todayKo() {
    var d = new Date();
    var w = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'][d.getDay()];
    return d.getFullYear() + '. ' + pad(d.getMonth() + 1) + '. ' + pad(d.getDate()) + ' ' + w;
  }
  function catLabel(key) {
    for (var i = 0; i < C.categories.length; i++) if (C.categories[i].key === key) return C.categories[i].label;
    return '기타';
  }
  function strip(s, n) {
    var t = String(s || '').replace(/[#>*-]/g, ' ').replace(/\s+/g, ' ').trim();
    return t.length > n ? t.slice(0, n - 1) + '…' : t;
  }
  function toast(msg) {
    var t = $('#toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; document.body.appendChild(t); }
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove('show'); }, 2400);
  }

  /* ---------------- data layer (Firebase RTDB REST) ---------------- */
  function timeout(ms) {
    var c = window.AbortController ? new AbortController() : null;
    var t = setTimeout(function () { if (c) c.abort(); }, ms);
    return { signal: c ? c.signal : undefined, done: function () { clearTimeout(t); } };
  }
  function dbGet(path) {
    var t = timeout(20000);
    return fetch(DB + path + '.json', { cache: 'no-store', signal: t.signal })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (v) { t.done(); return v; }, function (e) { t.done(); throw e; });
  }
  function dbPut(path, val) {
    return fetch(DB + path + '.json', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(val)
    }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  }
  function dbDel(path) {
    return fetch(DB + path + '.json', { method: 'DELETE' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return true; });
  }
  function listOf(obj) {
    if (!obj) return [];
    return Object.keys(obj).map(function (k) { return Object.assign({ id: k }, obj[k]); });
  }
  function byDateDesc(a, b) {
    var A = a.publishedAt || a.createdAt || 0, B = b.publishedAt || b.createdAt || 0;
    return B - A;
  }

  var api = {
    base: DB,
    meta: function () {
      return dbGet('/meta').catch(function (e) { api.lastError = e; return null; });
    },
    saveMeta: function (patch) {
      return fetch(DB + '/meta.json', {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(patch)
      }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
    },
    lastError: null,
    articles: function () {
      return dbGet('/articles').then(function (v) { api.lastError = null; return listOf(v); })
        .catch(function (e) { api.lastError = e; return []; });
    },
    published: function () {
      return api.articles().then(function (all) {
        return all.filter(function (a) { return a.status === 'published'; }).sort(byDateDesc);
      });
    },
    article: function (id) {
      return dbGet('/articles/' + encodeURIComponent(id)).then(function (a) {
        return a ? Object.assign({ id: id }, a) : null;
      });
    },
    save: function (id, data) { return dbPut('/articles/' + encodeURIComponent(id), data); },
    remove: function (id) { return dbDel('/articles/' + encodeURIComponent(id)); }
  };

  /* ---------------- article body renderer ---------------- */
  function renderBody(body) {
    var lines = String(body || '').replace(/\r\n/g, '\n').split('\n');
    var out = [], buf = [], list = null, quote = [];

    function flushP() {
      if (buf.length) { out.push('<p>' + buf.join('<br>') + '</p>'); buf = []; }
    }
    function flushList() {
      if (list) { out.push('<ul>' + list.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>'); list = null; }
    }
    function flushQuote() {
      if (quote.length) { out.push('<blockquote>' + quote.join('<br>') + '</blockquote>'); quote = []; }
    }
    function flushAll() { flushP(); flushList(); flushQuote(); }

    lines.forEach(function (raw) {
      var line = raw.replace(/\s+$/, '');
      if (!line.trim()) { flushAll(); return; }
      if (/^###\s+/.test(line)) { flushAll(); out.push('<h3>' + esc(line.replace(/^###\s+/, '')) + '</h3>'); return; }
      if (/^##\s+/.test(line)) { flushAll(); out.push('<h2>' + esc(line.replace(/^##\s+/, '')) + '</h2>'); return; }
      if (/^>\s?/.test(line)) { flushP(); flushList(); quote.push(esc(line.replace(/^>\s?/, ''))); return; }
      if (/^-\s+/.test(line)) {
        flushP(); flushQuote();
        if (!list) list = [];
        list.push(esc(line.replace(/^-\s+/, '')));
        return;
      }
      flushList(); flushQuote();
      buf.push(esc(line));
    });
    flushAll();
    return out.join('\n');
  }

  /* ---------------- pictures ---------------- */
  function thumbHTML(a, cls) {
    if (a.image) return '<div class="' + cls + '"><img src="' + esc(a.image) + '" alt="' + esc(a.title) + '" loading="lazy"></div>';
    return '<div class="' + cls + '"><div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:repeating-linear-gradient(45deg,#f4f0e8 0 12px,#f8f5ef 12px 24px);color:#c3bba9;font-family:var(--serif);font-size:12px;letter-spacing:.3em">THE BRIDGE</div></div>';
  }

  /* ---------------- legal documents ---------------- */
  var LEGAL = {
    terms: {
      title: '이용약관',
      body: [
        '<div class="meta-line">시행일: 2026년 12월 11일 · 인터넷신문 「더 브릿지」</div>',
        '<h3>제1조 (목적)</h3><p>이 약관은 인터넷신문 「더 브릿지」(이하 "본지"라 합니다)가 운영하는 웹사이트에서 제공하는 인터넷 관련 서비스(이하 "서비스"라 합니다)를 이용함에 있어 본지와 이용자의 권리·의무 및 책임사항을 규정함을 목적으로 합니다.</p>',
        '<h3>제2조 (정의)</h3><ol><li>"이용자"란 본지에 접속하여 이 약관에 따라 본지가 제공하는 서비스를 이용하는 자를 말합니다.</li><li>"기사"란 본지가 취재·작성하여 게재하는 모든 형태의 콘텐츠를 말합니다.</li><li>"게시물"이란 이용자가 서비스 내에 게시한 글, 사진, 댓글 등의 정보를 말합니다.</li></ol>',
        '<h3>제3조 (약관의 효력 및 변경)</h3><ol><li>이 약관은 본지 웹사이트에 게시함으로써 효력이 발생합니다.</li><li>본지는 필요한 경우 관련 법령을 위배하지 않는 범위에서 이 약관을 변경할 수 있으며, 변경된 약관은 시행일 7일 전부터 공지합니다.</li><li>이용자가 변경된 약관의 적용을 거부하는 경우 서비스 이용을 중단할 수 있습니다.</li></ol>',
        '<h3>제4조 (서비스의 제공 및 중단)</h3><ol><li>본지는 다음 각 호의 서비스를 제공합니다: 뉴스 콘텐츠 열람, 검색, 제보 및 문의 접수, 기타 본지가 정하는 서비스.</li><li>본지는 설비의 점검·교체, 통신두절, 천재지변 또는 기타 부득이한 사유가 있는 경우 서비스 제공을 일시적으로 중단할 수 있습니다.</li></ol>',
        '<h3>제5조 (기사의 저작권)</h3><ol><li>본지가 작성한 기사 및 콘텐츠의 저작권은 본지에 귀속됩니다.</li><li>이용자는 본지의 사전 승낙 없이 기사를 무단으로 복제·배포·전송·출판하거나 2차적 저작물을 작성할 수 없습니다.</li><li>인용보도 시에는 출처를 명시하여야 하며, 저작권법이 정한 범위를 초과할 수 없습니다.</li></ol>',
        '<h3>제6조 (게시물의 관리)</h3><ol><li>이용자의 게시물이 다음 각 호에 해당하는 경우 본지는 사전 통지 없이 삭제하거나 이동·등록거부할 수 있습니다: 타인을 비방·모욕하는 내용, 허위사실 유포, 청소년에게 유해한 정보, 개인정보 침해, 저작권 침해, 기타 관련 법령에 위반되는 내용.</li><li>본지는 게시물로 인한 분쟁에 개입하지 않으며, 그 책임은 게시자에게 있습니다.</li></ol>',
        '<h3>제7조 (이용자의 의무)</h3><p>이용자는 다음 행위를 하여서는 안 됩니다: 서비스 운영을 방해하는 행위, 본지의 명예를 훼손하는 행위, 자동화된 수단으로 콘텐츠를 대량 수집하는 행위, 타인의 정보를 도용하는 행위.</p>',
        '<h3>제8조 (면책)</h3><ol><li>본지는 기사의 정확성과 공정성을 위하여 최선의 노력을 다합니다. 다만 취재원의 진술, 자료의 변경 등으로 인하여 발생한 오류에 대하여 고의 또는 중대한 과실이 없는 한 책임을 지지 않습니다.</li><li>본지가 외부 사이트로 연결하는 링크의 내용에 대해서는 책임을 지지 않습니다.</li></ol>',
        '<h3>제9조 (분쟁의 해결)</h3><p>본지와 이용자 간에 발생한 분쟁은 상호 협의로 해결함을 원칙으로 하며, 협의가 이루어지지 않는 경우 민사소송법상의 관할 법원에 제소할 수 있습니다.</p>',
        '<h3>부칙</h3><p>이 약관은 2026년 12월 11일부터 시행합니다.</p>'
      ].join('')
    },

    privacy: {
      title: '개인정보처리방침',
      body: [
        '<div class="meta-line">시행일: 2026년 12월 11일 · 개인정보 보호책임자: 길성은</div>',
        '<p>인터넷신문 「더 브릿지」(이하 "본지")는 이용자의 개인정보를 중요시하며, 「개인정보 보호법」 등 관련 법령을 준수하고 있습니다. 본 방침은 본지가 어떤 개인정보를 어떤 목적으로 수집·이용하며, 어떻게 보호하는지를 안내합니다.</p>',
        '<h3>1. 수집하는 개인정보 항목</h3><ul><li><b>제보·문의 시</b>: 성명(또는 필명), 연락처(전화번호 또는 이메일), 문의 내용</li><li><b>취재 협조 시</b>: 인터뷰 대상자가 자발적으로 제공한 성명, 소속, 연락처, 사진</li><li><b>자동 수집</b>: 접속 기록, 브라우저 종류 등 서비스 이용 과정에서 생성되는 정보</li></ul><p>본지는 민감정보(사상·신념, 건강, 성생활 등)를 원칙적으로 수집하지 않습니다.</p>',
        '<h3>2. 개인정보의 수집·이용 목적</h3><ul><li>제보의 확인 및 취재</li><li>문의에 대한 응답 및 민원 처리</li><li>기사 작성·보도 및 사실 확인</li></ul>',
        '<h3>3. 개인정보의 보유 및 이용 기간</h3><p>수집한 개인정보는 수집·이용 목적이 달성되면 지체 없이 파기합니다. 다만 제보·취재와 관련된 기록은 보도의 정확성 확인을 위하여 1년간 보관할 수 있으며, 관계 법령에 따라 보존이 필요한 경우 해당 기간 동안 보관합니다.</p>',
        '<h3>4. 개인정보의 제3자 제공</h3><p>본지는 원칙적으로 이용자의 개인정보를 제3자에게 제공하지 않습니다. 다만 다음의 경우에는 예외로 합니다.</p><ol><li>취재원이 사전에 동의한 경우(인터뷰 기사 게재 등)</li><li>법령의 규정에 따라 요구가 있는 경우</li><li>수사기관이 법령에 정한 절차에 따라 요청한 경우</li></ol>',
        '<h3>5. 개인정보 처리의 위탁</h3><p>본지는 현재 개인정보 처리 업무를 외부에 위탁하지 않습니다. 위탁이 필요한 경우 사전에 고지하고 동의를 받겠습니다.</p>',
        '<h3>6. 정보주체의 권리</h3><p>이용자는 언제든지 자신의 개인정보에 대한 열람·정정·삭제·처리정지를 요구할 수 있습니다. 요청은 아래 연락처로 접수하며, 본지는 지체 없이 조치합니다.</p>',
        '<h3>7. 개인정보의 파기</h3><p>전자적 파일 형태의 정보는 복구할 수 없는 방법으로 삭제하며, 종이 문서는 분쇄하거나 소각합니다.</p>',
        '<h3>8. 개인정보의 안전성 확보 조치</h3><ul><li>개인정보 취급 인원의 최소화</li><li>정기적인 자체 점검</li><li>접속 권한 관리 및 보관 자료의 안전한 보관</li></ul>',
        '<h3>9. 쿠키의 운영</h3><p>본지는 서비스 이용 편의를 위하여 쿠키를 사용할 수 있습니다. 이용자는 브라우저 설정을 통해 쿠키 저장을 거부할 수 있으며, 이 경우 일부 기능 이용에 제한이 있을 수 있습니다.</p>',
        '<h3>10. 개인정보 보호책임자</h3><p>성명: 길성은 (발행인·편집인)<br>연락처: <a href="mailto:jaginaya1@gmail.com">jaginaya1@gmail.com</a></p>',
        '<h3>11. 고충처리</h3><p>개인정보와 관련한 문의·불만·피해 구제는 위 연락처로 접수할 수 있습니다. 또한 개인정보침해신고센터(privacy.kisa.or.kr, 국번없이 118), 개인정보분쟁조정위원회(www.kopico.go.kr, 1833-6972)에 도움을 요청할 수 있습니다.</p>',
        '<h3>12. 방침의 변경</h3><p>이 방침이 변경되는 경우 본지 웹사이트를 통해 공지합니다.</p>'
      ].join('')
    },

    youth: {
      title: '청소년보호정책',
      body: [
        '<div class="meta-line">시행일: 2026년 12월 11일 · 청소년보호책임자: 길성은</div>',
        '<p>인터넷신문 「더 브릿지」는 청소년이 유해한 정보로부터 안전하게 보호받고, 올바른 매체 이용 습관을 기를 수 있도록 「청소년 보호법」 및 「정보통신망 이용촉진 및 정보보호 등에 관한 법률」에 따라 다음과 같이 청소년보호정책을 수립·시행합니다.</p>',
        '<h3>1. 청소년보호책임자</h3><ul><li><b>성명</b>: 길성은 (발행인·편집인)</li><li><b>직위</b>: 청소년보호책임자</li><li><b>연락처</b>: <a href="mailto:jaginaya1@gmail.com">jaginaya1@gmail.com</a></li></ul><p>청소년보호책임자는 청소년 유해 정보의 차단과 청소년 보호 업무를 총괄합니다.</p>',
        '<h3>2. 청소년 유해정보의 차단 기준</h3><p>본지는 다음 각 호의 정보를 청소년 유해정보로 판단하고 게재를 제한합니다.</p><ol><li>청소년의 성을 대상으로 하는 성적 표현물 및 음란 정보</li><li>폭력·잔혹성을 조장하는 정보</li><li>도박·약물·흡연·음주를 조장하는 정보</li><li>청소년의 신체·정신을 해치는 자해·자살 관련 정보</li><li>청소년을 대상으로 한 유인·착취·성매매 알선 정보</li><li>기타 청소년 보호법령에서 정한 유해 매체물</li></ol>',
        '<h3>3. 기사 및 게시물의 심의</h3><p>본지는 취재·보도 과정에서 청소년에게 유해할 수 있는 내용을 다룰 경우 해당 내용을 최소화하고, 필요한 경우 연령 제한 안내를 표시합니다. 사건·사고 기사에서 청소년이 특정될 수 있는 정보(학교명, 얼굴, 주소 등)는 게재하지 않습니다.</p>',
        '<h3>4. 청소년 유해정보 신고 및 처리</h3><p>청소년에게 유해한 정보를 발견한 경우 아래 연락처로 신고하여 주시기 바랍니다. 신고가 접수되면 본지는 즉시 확인 후 24시간 이내에 삭제·차단 등 필요한 조치를 하고, 처리 결과를 신고자에게 회신합니다.</p><ul><li>본지 신고 접수: <a href="mailto:jaginaya1@gmail.com">jaginaya1@gmail.com</a></li><li>방송통신심의위원회: 1377 (www.kocsc.or.kr)</li><li>경찰청 사이버안전지킴이: 182</li></ul>',
        '<h3>5. 청소년의 권리 보호</h3><p>본지는 청소년이 자신에 관한 기사에 대해 이의를 제기할 수 있도록 절차를 마련하고 있으며, 청소년 또는 그 보호자의 정정·반론 요청이 있는 경우 신속히 검토합니다.</p>',
        '<h3>6. 종사자 교육</h3><p>본지는 취재·편집 종사자를 대상으로 청소년 보호 관련 법령과 유해정보 심의 기준에 대한 교육을 정기적으로 실시합니다.</p>',
        '<h3>7. 정책의 변경</h3><p>이 정책은 관련 법령이나 본지의 운영 방침에 따라 변경될 수 있으며, 변경 시 웹사이트를 통해 공지합니다.</p>'
      ].join('')
    }
  };

  function openLegal(key) {
    var doc = LEGAL[key];
    if (!doc) return;
    var m = $('#legalModal');
    if (!m) return;
    $('.modal-head h2', m).textContent = doc.title;
    $('.modal-body', m).innerHTML = doc.body;
    m.classList.add('open');
    document.body.style.overflow = 'hidden';
    m._key = key;
    try { history.replaceState(null, '', location.pathname + location.search + (key === 'terms' ? '#terms' : key === 'privacy' ? '#privacy' : '#youth')); } catch (e) {}
  }
  function closeLegal() {
    var m = $('#legalModal');
    if (!m) return;
    m.classList.remove('open');
    document.body.style.overflow = '';
    if (/^#(terms|privacy|youth)$/.test(location.hash)) {
      try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
    }
  }

  /* ---------------- chrome (header/footer bindings) ---------------- */
  function paintChrome() {
    var s = C.site;
    $$('[data-bind]').forEach(function (n) {
      var k = n.getAttribute('data-bind');
      var v = s[k];
      if (k === 'regNo') v = '등록번호: ' + s.regNo;
      if (k === 'regDate') v = '등록일: ' + s.regDate;
      if (k === 'phone') v = s.phone || '—';
      if (v != null) n.textContent = v;
    });
    $$('[data-bind-date]').forEach(function (n) { n.textContent = todayKo(); });
    $$('[data-bind-mail]').forEach(function (n) {
      n.textContent = s.email; n.setAttribute('href', 'mailto:' + s.email);
    });
    $$('[data-mail]').forEach(function (n) { n.setAttribute('href', 'mailto:' + s.email); });
  }

  /* ---------------- nav ---------------- */
  function paintNav(activeKey) {
    var host = $('#navList');
    if (!host) return;
    var q = location.search;
    host.innerHTML = C.categories.map(function (c) {
      var href = c.key === 'all' ? 'index.html' : 'index.html?cat=' + c.key;
      var on = c.key === (activeKey || 'all') ? ' on' : '';
      return '<a class="' + on.trim() + '" href="' + href + '">' + c.label + '</a>';
    }).join('');
  }

  /* ---------------- legal modal wiring ---------------- */
  function wireLegal() {
    document.addEventListener('click', function (e) {
      var t = e.target.closest('[data-legal]');
      if (t) { e.preventDefault(); openLegal(t.getAttribute('data-legal')); return; }
      if (e.target.closest('[data-legal-close]') || e.target.classList.contains('modal')) closeLegal();
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeLegal(); });
    var h = location.hash.replace('#', '');
    if (LEGAL[h]) setTimeout(function () { openLegal(h); }, 260);
  }

  /* ---------------- 사이트 표기 자동 반영 (등록번호 등) ---------------- */
  function applyMetaChrome(m) {
    if (!m) return;
    var s = C.site;
    function setText(id, v) { var n = document.getElementById(id); if (n && v) n.textContent = v; }

    if (m.regNo) {
      setText('footRegNo', m.regNo);
      setText('chipReg', m.regNo);
      B_setBadge('등록 완료');
      var reg = document.querySelector('footer .reg-tag');
      if (reg) { reg.textContent = '등록 완료'; reg.style.background = '#EFF3EA'; reg.style.color = '#4E6B4A'; reg.style.borderColor = '#B9C7B4'; }
    }
    if (m.regDate) setText('footRegDate', m.regDate);
    if (m.address) setText('footAddress', m.address);
    if (m.phone) setText('footPhone', m.phone + '  ·  ');
    if (m.email) {
      $$('[data-bind-mail]').forEach(function (n) {
        n.textContent = m.email; n.setAttribute('href', 'mailto:' + m.email);
      });
      $$('[data-mail]').forEach(function (n) { n.setAttribute('href', 'mailto:' + m.email); });
    }
  }
  function B_setBadge(txt) {
    var b = document.getElementById('tbBadge');
    if (b) b.textContent = txt;
  }

  function wireSearch() {
    var t = document.getElementById('searchToggle');
    var bar = document.getElementById('searchBar');
    if (!t || !bar) return;
    t.addEventListener('click', function () {
      bar.classList.toggle('open');
      if (bar.classList.contains('open')) {
        var i = document.getElementById('searchInput');
        if (i) { i.focus(); }
      }
    });
    var c = document.getElementById('searchClose');
    if (c) c.addEventListener('click', function () { bar.classList.remove('open'); });
  }

  document.addEventListener('DOMContentLoaded', function () {
    paintChrome();
    wireLegal();
    wireSearch();
    if (document.querySelector('footer')) {
      api.meta().then(function (m) { applyMetaChrome(m); }).catch(function () {});
    }
  });

  window.Bridge = {
    cfg: C,
    $: $, $$: $$,
    esc: esc,
    fmtDate: fmtDate,
    fmtDateTime: fmtDateTime,
    todayKo: todayKo,
    catLabel: catLabel,
    strip: strip,
    toast: toast,
    api: api,
    renderBody: renderBody,
    thumbHTML: thumbHTML,
    paintNav: paintNav,
    openLegal: openLegal,
    byDateDesc: byDateDesc
  };
})();
