/* =========================================================
   더 브릿지 — 홈 지면 (종이신문 레이아웃)
   ========================================================= */
(function () {
  'use strict';
  var B = window.Bridge, C = B.cfg;
  var $ = B.$, esc = B.esc;

  var params = new URLSearchParams(location.search);
  var state = { cat: params.get('cat') || 'all', q: (params.get('q') || '').trim() };

  B.paintNav(state.cat);

  var sf = $('#searchForm');
  if (sf) sf.addEventListener('submit', function (e) {
    e.preventDefault();
    var v = ($('#searchInput').value || '').trim();
    var u = new URLSearchParams();
    if (v) u.set('q', v);
    if (state.cat !== 'all') u.set('cat', state.cat);
    location.search = u.toString();
  });

  var si = $('#searchInput');
  if (si && state.q) si.value = state.q;

  /* ---------- helpers ---------- */
  var CAT_EN = { local:'Local', economy:'Business', culture:'Lifestyle', people:'People', opinion:'Opinion' };
  function catEn(k) { return CAT_EN[k] || 'The Bridge'; }

  function firstParas(text, n) {
    var parts = String(text || '').split(/\n\s*\n/).filter(function (x) {
      var t = x.trim();
      return t && !/^[#>-]/.test(t);          // 소제목·인용·목록은 빼고 문단만
    });
    return parts.slice(0, n || 2).map(function (p) {
      return '<p>' + esc(p.replace(/\n/g, ' ')) + '</p>';
    }).join('');
  }

  function photoFrame(a, cls, ratio) {
    if (a.image) {
      return '<figure class="' + cls + '"><div class="ph-frame"><img src="' + esc(a.image) + '" alt="' + esc(a.title) + '">' +
        '</div>' + (a.imageCaption ? '<figcaption><b>Photo</b>' + esc(a.imageCaption) + '</figcaption>' : '') + '</figure>';
    }
    return '<figure class="' + cls + '"><div class="ph-frame">' +
      '<div style="aspect-ratio:' + ratio + ';display:flex;align-items:center;justify-content:center;background:var(--paper-deep)">' +
      '<span style="font-family:var(--display);font-size:10px;letter-spacing:.4em;color:var(--faint)">THE BRIDGE</span></div></div></figure>';
  }

  function pageNo(n) { return 'Page ' + (n < 10 ? '0' + n : n); }

  /* ---------- live 렌더 ---------- */
  function liveMarkup(meta, list) {
    if (!list.length) {
      return '<div class="empty-note"><span class="en">No Article</span>' +
        '<h2>해당하는 기사가 아직 없습니다</h2><p>다른 카테고리를 선택하시거나 검색어를 바꿔 보세요.</p>' +
        '<p style="margin-top:20px"><a class="btn ghost sm" href="index.html">전체 기사 보기</a></p></div>';
    }

    var feature = list[0];
    var tops = list.slice(1, 4);
    var used = 4;

    // 아래 3단: 지역·경제 / 문화·사람 순으로 고르기
    function pick(keys) {
      for (var i = used; i < list.length; i++) {
        if (keys.indexOf(list[i].category) >= 0) { used = i + 1; return list[i]; }
      }
      return null;
    }
    var b1 = pick(['local', 'economy']) || list[4] || null;
    var b2 = pick(['culture', 'people', 'opinion']) || null;
    var rest = list.filter(function (a) {
      return a.id !== feature.id &&
        (!b1 || a.id !== b1.id) && (!b2 || a.id !== b2.id) &&
        tops.every(function (t) { return t.id !== a.id; });
    });

    var h = '<section class="lead-grid">';

    /* 좌: 리드 */
    h += '<article class="lead">' +
      '<div class="lead-kicker"><i></i>' + esc(B.catLabel(feature.category)) + ' · ' +
        esc(catEn(feature.category)) + '</div>' +
      '<h1><a href="article.html?id=' + encodeURIComponent(feature.id) + '">' + esc(feature.title) + '</a></h1>' +
      (feature.subtitle ? '<p class="lead-sub">' + esc(feature.subtitle) + '</p>' : '') +
      '<div class="lead-body">' + firstParas(feature.body, 3) + '</div>' +
      '<div class="lead-sign"><span>' + esc(feature.author || '더 브릿지') + '</span><span class="num">' +
        esc(B.fmtDate(feature.publishedAt || feature.createdAt)) + '</span></div>' +
      '<div style="margin-top:20px"><a class="btn ghost sm" href="article.html?id=' + encodeURIComponent(feature.id) + '">기사 읽기</a></div>' +
      '<div class="page-no" style="margin-top:24px">Page 01</div>' +
      '</article>';

    /* 중앙: 사진 */
    h += photoFrame(feature, 'lead-photo', '3/4');

    /* 우: 주요 소식 */
    h += '<aside class="top-stories"><div class="sec-label">Top Stories <span class="sl-k">주요 소식</span></div>';
    if (tops.length) {
      tops.forEach(function (a, i) {
        h += '<a class="ts-item" href="article.html?id=' + encodeURIComponent(a.id) + '">' +
          '<div class="ts-num">0' + (i + 1) + '</div>' +
          '<p class="ts-title">' + esc(a.title) + '</p>' +
          (a.subtitle ? '<p class="ts-desc">' + esc(B.strip(a.subtitle, 70)) + '</p>' : '') +
          '<div class="ts-page">' + esc(B.catLabel(a.category)) + ' · ' + esc(B.fmtDate(a.publishedAt || a.createdAt)) + '</div>' +
          '</a>';
      });
    } else {
      h += '<p class="ts-note">아직 주요 소식이 없습니다.</p>';
    }
    h += '</aside>';

    h += '</section>';

    /* 아래 3단 */
    var bandCount = (b1 ? 1 : 0) + (b2 ? 1 : 0) + 1;
    var bandCls = 'band-grid' + (bandCount === 1 ? ' solo' : bandCount === 2 ? ' duo' : '');
    h += '<section class="' + bandCls + '">';
    if (b1) {
      h += '<article class="band"><div class="sec-label">Community <span class="sl-k">' + esc(B.catLabel(b1.category)) + '</span></div>' +
        '<h3><a href="article.html?id=' + encodeURIComponent(b1.id) + '">' + esc(b1.title) + '</a></h3>' +
        (b1.image ? '<div class="band-thumb"><img src="' + esc(b1.image) + '" alt=""></div>' : '') +
        '<p>' + esc(B.strip(b1.subtitle || b1.body, 90)) + '</p>' +
        '<div class="band-foot"><span class="page-no">' + pageNo(2) + '</span>' +
        '<a href="article.html?id=' + encodeURIComponent(b1.id) + '" style="font-size:12px;border-bottom:1px solid var(--line)">이어 읽기</a></div></article>';
    }
    if (b2) {
      h += '<article class="band"><div class="sec-label">Lifestyle <span class="sl-k">' + esc(B.catLabel(b2.category)) + '</span></div>' +
        '<h3><a href="article.html?id=' + encodeURIComponent(b2.id) + '">' + esc(b2.title) + '</a></h3>' +
        (b2.image ? '<div class="band-thumb"><img src="' + esc(b2.image) + '" alt=""></div>' : '') +
        '<p>' + esc(B.strip(b2.subtitle || b2.body, 90)) + '</p>' +
        '<div class="band-foot"><span class="page-no">' + pageNo(3) + '</span>' +
        '<a href="article.html?id=' + encodeURIComponent(b2.id) + '" style="font-size:12px;border-bottom:1px solid var(--line)">이어 읽기</a></div></article>';
    }
    h += '<div class="band quote-block"><div class="sec-label">Quote of the Day <span class="sl-k">오늘의 말</span></div>' +
      '<span class="q-mark">“</span>' +
      '<blockquote>' + esc(B.cfg.site.name) + '가 전하는 오늘의 한 줄.<br>작은 기록이 오래 남습니다.</blockquote>' +
      '<span class="q-by">— The Bridge</span></div>';
    h += '</section>';

    /* 최신 */
    if (rest.length) {
      h += '<section class="latest"><div class="latest-head"><h2>Latest from The Bridge</h2>' +
        '<span class="lh-sub">' + rest.length + ' articles</span></div><ul class="news-list">';
      rest.forEach(function (a) {
        h += '<li><a class="news-row" href="article.html?id=' + encodeURIComponent(a.id) + '">' +
          '<span class="nr-cat">' + esc(catEn(a.category)) + '</span>' +
          '<span class="nr-title">' + esc(a.title) +
          (a.subtitle ? '<span class="nr-sub">' + esc(B.strip(a.subtitle, 80)) + '</span>' : '') + '</span>' +
          '<span class="nr-date num">' + esc(B.fmtDate(a.publishedAt || a.createdAt)) + '</span></a></li>';
      });
      h += '</ul></section>';
    }

    return h;
  }

  function setLiveChrome(meta, count) {
    var rt = $('#ribbonText');
    if (rt) rt.innerHTML = '<b>' + C.site.name + '</b>가 전하는 오늘의 지역 소식입니다. 제보와 문의는 언제든 환영합니다.';
    var k = document.querySelector('.notice-strip .ns-k');
    if (k) k.textContent = (meta && meta.regNo) ? 'No. ' + esc(meta.regNo) : 'Now Open';
  }

  /* ---------- render ---------- */
  function render() {
    var area = $('#mainArea');
    if (!area) return;

    Promise.all([B.api.meta(), B.api.articles()]).then(function (res) {
      var meta = res[0], all = res[1];
      var open = !!(meta && meta.siteOpen === true);
      var pub = all.filter(function (a) { return a.status === 'published'; }).sort(B.byDateDesc);
      if (!open || !pub.length) {
        // 창간 준비 지면(index.html) 그대로 두되, 검색어가 있으면 안내
        if (state.q) {
          var rt = $('#ribbonText');
          if (rt) rt.innerHTML = '‘<b>' + esc(state.q) + '</b>’ 검색은 창간 준비 중에는 이용하실 수 없습니다. 등록 완료 후 다시 시도해 주세요.';
        }
        return;
      }

      var list = pub.filter(function (a) {
        if (state.cat !== 'all' && a.category !== state.cat) return false;
        if (state.q) {
          var hay = (a.title + ' ' + (a.subtitle || '') + ' ' + (a.body || '') + ' ' + (a.author || '')).toLowerCase();
          if (hay.indexOf(state.q.toLowerCase()) < 0) return false;
        }
        return true;
      });

      if (state.q) {
        area.innerHTML = '<div class="latest" style="margin-top:0;border-top:0;padding-top:0">' +
          '<div class="latest-head"><h2>Search</h2><span class="lh-sub">' + esc(state.q) + ' · ' + list.length + ' results</span></div></div>' +
          liveMarkup(meta, list) +
          '<p style="margin-top:26px"><a class="btn ghost sm" href="index.html">검색 초기화</a></p>';
      } else {
        area.innerHTML = liveMarkup(meta, list);
      }
      setLiveChrome(meta, list.length);
      window.scrollTo(0, 0);
    }).catch(function (err) {
      console.warn('[bridge] load failed', err);
    });
  }

  document.addEventListener('DOMContentLoaded', render);
})();
