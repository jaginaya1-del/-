/* =========================================================
   더 브릿지 — 기사 지면
   ========================================================= */
(function () {
  'use strict';
  var B = window.Bridge, C = B.cfg;
  var $ = B.$, esc = B.esc;

  var params = new URLSearchParams(location.search);
  var id = params.get('id') || '';
  var preview = params.get('preview') === '1' && localStorage.getItem('bridge.admin') === '1';

  B.paintNav(params.get('cat') || 'all');

  var sf = $('#searchForm');
  if (sf) sf.addEventListener('submit', function (e) {
    e.preventDefault();
    var v = ($('#searchInput').value || '').trim();
    location.href = 'index.html' + (v ? '?q=' + encodeURIComponent(v) : '');
  });

  var CAT_EN = { local:'Local', economy:'Business', culture:'Lifestyle', people:'People', opinion:'Opinion' };

  function setMeta(name, val, prop) {
    var m = document.querySelector('meta[' + (prop ? 'property' : 'name') + '="' + name + '"]');
    if (!m) {
      m = document.createElement('meta');
      m.setAttribute(prop ? 'property' : 'name', name);
      document.head.appendChild(m);
    }
    m.setAttribute('content', val);
  }

  function pageNo(n) { return 'Page ' + (n < 10 ? '0' + n : n); }

  function notFound(msg) {
    $('#artMain').innerHTML =
      '<div class="empty-note"><span class="en">Not Found</span>' +
      '<h2>' + esc(msg || '기사를 찾을 수 없습니다') + '</h2>' +
      '<p>주소가 바뀌었거나 아직 발행되지 않은 기사일 수 있습니다.</p>' +
      '<p style="margin-top:22px"><a class="btn ghost sm" href="index.html">지면으로 돌아가기</a></p></div>';
  }

  function render(a, siblings) {
    document.title = a.title + ' — 더 브릿지 THE BRIDGE';
    setMeta('description', B.strip(a.subtitle || a.body || a.title, 140));
    setMeta('og:title', a.title, true);
    setMeta('og:description', B.strip(a.subtitle || a.body || a.title, 140), true);
    if (a.image) setMeta('og:image', a.image, true);

    var idx = -1;
    for (var i = 0; i < siblings.length; i++) if (siblings[i].id === a.id) idx = i;
    var prev = idx > 0 ? siblings[idx - 1] : null;
    var next = idx >= 0 && idx < siblings.length - 1 ? siblings[idx + 1] : null;

    var h = '<article>' +
      '<header class="article-head">' +
        '<div class="a-cat">' + esc(CAT_EN[a.category] || 'The Bridge') + ' · ' + esc(B.catLabel(a.category)) + '</div>' +
        '<h1>' + esc(a.title) + '</h1>' +
        (a.subtitle ? '<p class="a-sub">' + esc(a.subtitle) + '</p>' : '') +
        '<div class="article-meta">' +
          '<span class="by">' + esc(a.author || '더 브릿지') + '</span>' +
          '<span class="sep"></span>' +
          '<span class="num">' + esc(B.fmtDateTime(a.createdAt)) + '</span>' +
          (a.status !== 'published' ? '<span class="sep"></span><span class="badge now">임시저장</span>' : '') +
        '</div>' +
      '</header>';

    if (a.image) {
      h += '<figure class="article-hero"><img src="' + esc(a.image) + '" alt="' + esc(a.title) + '">' +
        '<figcaption>' + (a.imageCaption ? esc(a.imageCaption) : 'ⓒ 더 브릿지') + '</figcaption></figure>';
    }

    h += '<div class="article-body">' + B.renderBody(a.body) + '</div>' +
      '<div class="article-foot"><span>THE BRIDGE · 사람과 지역, 세상을 잇는 미디어</span><span>무단 전재 및 재배포 금지</span></div>' +
      '<div style="display:flex;gap:8px;margin-top:24px;flex-wrap:wrap">' +
        '<button class="icon-btn" id="copyLink">기사 링크 복사</button>' +
        '<a class="btn ghost sm" href="index.html">지면으로</a>' +
        '<a class="btn ghost sm" href="index.html?cat=' + encodeURIComponent(a.category || 'all') + '">' +
          esc(B.catLabel(a.category)) + ' 기사 더 보기</a>' +
      '</div>';

    if (prev || next) {
      h += '<nav class="article-nav">' +
        (prev ? '<a href="article.html?id=' + encodeURIComponent(prev.id) + '"><span class="dir">최신 기사</span>' + esc(prev.title) + '</a>' : '<a></a>') +
        (next ? '<a href="article.html?id=' + encodeURIComponent(next.id) + '"><span class="dir">이전 기사</span>' + esc(next.title) + '</a>' : '<a></a>') +
        '</nav>';
    }

    h += '</article>';

    $('#artMain').innerHTML = h;

    var cl = $('#copyLink');
    if (cl) cl.addEventListener('click', function () {
      var url = location.origin + location.pathname + '?id=' + encodeURIComponent(a.id);
      if (navigator.share) { navigator.share({ title: a.title, url: url }).catch(function () {}); return; }
      navigator.clipboard.writeText(url).then(function () { B.toast('기사 주소를 복사했습니다'); },
        function () { B.toast('복사가 안 되면 주소창의 주소를 복사해 주세요'); });
    });

    window.scrollTo(0, 0);
  }

  function load() {
    if (!id) { notFound('기사 주소가 올바르지 않습니다'); return; }
    Promise.all([B.api.article(id), B.api.published()]).then(function (res) {
      var a = res[0], pub = res[1];
      if (!a) { notFound(); return; }
      if (a.status !== 'published' && !preview) { notFound('아직 발행되지 않은 기사입니다'); return; }
      render(a, pub);
    }).catch(function (err) {
      console.warn(err);
      notFound('기사를 불러오지 못했습니다');
    });
  }

  document.addEventListener('DOMContentLoaded', load);
})();
