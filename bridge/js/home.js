/* =========================================================
   더 브릿지 — 홈 화면
   ========================================================= */
(function () {
  'use strict';
  var B = window.Bridge, C = B.cfg;
  var $ = B.$, esc = B.esc;

  var params = new URLSearchParams(location.search);
  var state = {
    cat: params.get('cat') || 'all',
    q: (params.get('q') || '').trim()
  };

  B.paintNav(state.cat);

  /* ---------- 검색 ---------- */
  var sf = $('#searchForm');
  if (sf) {
    sf.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = ($('#searchInput').value || '').trim();
      var u = new URLSearchParams();
      if (v) u.set('q', v);
      if (state.cat !== 'all') u.set('cat', state.cat);
      location.search = u.toString();
    });
  }
  if (state.q) { var si = $('#searchInput'); if (si) si.value = state.q; }

  /* ---------- 편집 예시 (창간 준비 화면) ---------- */
  function phMark() { return '<span class="ph-mark">편집 예시</span>'; }

  function sampleFeed() {
    return '' +
    '<section class="sec">' +
      '<div class="sec-head"><h2>톱 헤드라인</h2><span class="en">Top Story</span>' +
        '<span class="more">등록 완료 후 이 자리에 실제 기사가 실립니다</span></div>' +
      '<div class="hero-grid">' +
        '<div class="cell main"><div class="ph">' + phMark() +
          '<div class="ph-img"></div>' +
          '<div class="ph-body">' +
            '<span class="ph-cat">지역 · 사회</span>' +
            '<p class="ph-title">창간과 함께, 이 자리에 지역의 첫 번째 소식이 들어갑니다</p>' +
            '<p class="ph-desc">취재한 기사의 대표 사진과 제목, 리드 문장이 이 위치에 표시됩니다.</p>' +
          '</div>' +
        '</div></div>' +
        '<div class="cell sub"><div class="ph">' + phMark() +
          '<div class="ph-img"></div>' +
          '<div class="ph-body">' +
            '<span class="ph-cat">경제 · 상권</span>' +
            '<p class="ph-title">동네 상권의 오늘을 기록합니다</p>' +
            '<p class="ph-desc">주요 소식 두 번째 기사 자리입니다.</p>' +
          '</div>' +
        '</div></div>' +
      '</div>' +
    '</section>' +

    '<section class="sec">' +
      '<div class="sec-head"><h2>주요 소식</h2><span class="en">Headlines</span>' +
        '<span class="more">4건의 주요 기사 자리</span></div>' +
      '<div class="grid4">' +
        gridPh('문화 · 라이프', '동네의 문화와 일상을 다룹니다') +
        gridPh('피플 · 인터뷰', '만나고 싶은 사람을 만납니다') +
        gridPh('오피니언', '지역의 목소리를 싣습니다') +
        gridPh('지역 · 사회', '현장에서 직접 확인합니다') +
      '</div>' +
    '</section>' +

    '<section class="sec">' +
      '<div class="sec-head"><h2>최신 기사</h2><span class="en">Latest</span>' +
        '<span class="more">발행일 최신순으로 표시됩니다</span></div>' +
      '<div class="list-rule">' +
        listPh('지역 · 사회', '학교 앞 통학로, 아이들의 하굣길은 안전할까', '12. 10') +
        listPh('경제 · 상권', '골목 상권의 겨울, 작은 가게들의 준비', '12. 09') +
        listPh('피플 · 인터뷰', '장인의 손끝에서 시작된 이야기', '12. 08') +
        listPh('오피니언', '동네 언론이 필요한 이유에 대하여', '12. 07') +
      '</div>' +
    '</section>';
  }

  function gridPh(cat, title) {
    return '<div class="ph">' + phMark() +
      '<div class="ph-img"></div>' +
      '<div class="ph-body"><span class="ph-cat">' + cat + '</span>' +
      '<p class="ph-title">' + title + '</p></div></div>';
  }
  function listPh(cat, title, date) {
    return '<div class="li-item">' +
      '<div class="li-text"><span class="li-cat">' + cat + '</span>' +
      '<h3>' + title + '</h3><p>기사가 발행되면 이 자리에 리드 문장이 표시됩니다.</p></div>' +
      '<div class="li-date">' + date + '</div>' +
      '</div>';
  }

  /* ---------- 실제 기사 ---------- */
  function cardHTML(a) {
    return '<a class="card" href="article.html?id=' + encodeURIComponent(a.id) + '">' +
      B.thumbHTML(a, 'c-img') +
      '<div class="c-body">' +
        '<span class="c-cat">' + esc(B.catLabel(a.category)) + '</span>' +
        '<h3>' + esc(a.title) + '</h3>' +
        (a.subtitle || a.body ? '<p>' + esc(B.strip(a.subtitle || a.body, 90)) + '</p>' : '') +
      '</div>' +
    '</a>';
  }

  function featureHTML(a) {
    return '<a class="feature" href="article.html?id=' + encodeURIComponent(a.id) + '">' +
      B.thumbHTML(a, 'f-img') +
      '<div class="f-body">' +
        '<div class="f-cat">' + esc(B.catLabel(a.category)) + '</div>' +
        '<h2>' + esc(a.title) + '</h2>' +
        (a.subtitle || a.body ? '<p class="f-desc">' + esc(B.strip(a.subtitle || a.body, 160)) + '</p>' : '') +
        '<div class="f-meta"><span>' + esc(a.author || '더 브릿지') + '</span><span>' +
          esc(B.fmtDate(a.publishedAt || a.createdAt)) + '</span></div>' +
      '</div>' +
    '</a>';
  }

  function listItemHTML(a) {
    return '<a class="li-item" href="article.html?id=' + encodeURIComponent(a.id) + '">' +
      '<div class="li-text"><span class="li-cat">' + esc(B.catLabel(a.category)) + '</span>' +
      '<h3>' + esc(a.title) + '</h3>' +
      (a.subtitle || a.body ? '<p>' + esc(B.strip(a.subtitle || a.body, 110)) + '</p>' : '') +
      '</div>' +
      (a.image ? '<div class="li-thumb"><img src="' + esc(a.image) + '" alt="" loading="lazy"></div>' : '') +
      '<div class="li-date">' + esc(B.fmtDate(a.publishedAt || a.createdAt)) + '</div>' +
    '</a>';
  }

  function liveFeed(list) {
    if (!list.length) {
      return '<div class="empty-note"><span class="en">NO ARTICLE</span>' +
        '<h2>해당하는 기사가 아직 없습니다</h2>' +
        '<p>다른 카테고리를 선택하시거나 검색어를 바꿔 보세요.</p>' +
        '<p style="margin-top:18px"><a class="btn ghost sm" href="index.html">전체 기사 보기</a></p></div>';
    }
    var head = '', rest = list.slice(), out = '';

    if (!state.q) {
      var f = rest.shift();
      head += '<div style="margin-bottom:44px">' + featureHTML(f) + '</div>';
    }
    if (rest.length) {
      var g = rest.slice(0, 4); rest = rest.slice(4);
      if (g.length) {
        head += '<section class="sec" style="margin-top:0">' +
          '<div class="sec-head"><h2>주요 소식</h2><span class="en">Headlines</span></div>' +
          '<div class="grid4">' + g.map(function (a) { return '<div>' + cardHTML(a) + '</div>'; }).join('') + '</div>' +
          '</section>';
      }
    }
    if (rest.length) {
      out += '<section class="sec">' +
        '<div class="sec-head"><h2>최신 기사</h2><span class="en">Latest</span>' +
        '<span class="more">' + rest.length + '건</span></div>' +
        '<div class="list-rule" style="border-top:0">' + rest.map(listItemHTML).join('') + '</div>' +
        '</section>';
    }
    return head + out;
  }

  /* ---------- render ---------- */
  function hideOpening() {
    var op = $('#opening'); if (op) op.style.display = 'none';
  }

  function setLiveChrome(meta) {
    var badge = $('#tbBadge');
    if (badge) badge.textContent = (meta && meta.regNo) ? '인터넷신문 등록 완료' : '인터넷신문 등록 진행 중';
    var st = document.getElementById('statusBox'); if (st) st.style.display = 'none';
    var rt = $('#ribbonText');
    if (rt) rt.innerHTML = '더 브릿지가 전하는 오늘의 지역 소식입니다. 제보와 문의는 언제든 환영합니다.';
  }

  function render() {
    var feed = $('#feed');

    Promise.all([B.api.meta(), B.api.articles()]).then(function (res) {
      var meta = res[0], all = res[1];
      var open = !!(meta && meta.siteOpen === true);
      var pub = all.filter(function (a) { return a.status === 'published'; }).sort(B.byDateDesc);

      if (!open || !pub.length) {
        if (open && !pub.length) {
          feed.innerHTML = sampleFeed();
          return;
        }
        feed.innerHTML = sampleFeed();
        return;
      }

      setLiveChrome(meta);
      hideOpening();

      var list = pub.filter(function (a) {
        if (state.cat !== 'all' && a.category !== state.cat) return false;
        if (state.q) {
          var hay = (a.title + ' ' + (a.subtitle || '') + ' ' + (a.body || '') + ' ' + (a.author || '')).toLowerCase();
          if (hay.indexOf(state.q.toLowerCase()) < 0) return false;
        }
        return true;
      });

      if (state.q) {
        feed.innerHTML = '<div class="sec-head" style="margin-top:0">' +
          '<h2>‘' + esc(state.q) + '’ 검색 결과 ' + list.length + '건</h2>' +
          '<a class="more" href="index.html">검색 초기화</a></div>' + liveFeed(list);
      } else {
        feed.innerHTML = liveFeed(list);
      }
    }).catch(function (err) {
      // DB 연결이 안 되면 안전하게 '창간 준비' 화면을 보여 줍니다.
      feed.innerHTML = sampleFeed();
      console.warn('[bridge] load failed', err);
    });
  }

  document.addEventListener('DOMContentLoaded', render);
})();
