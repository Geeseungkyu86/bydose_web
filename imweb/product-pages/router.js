/* ============================================================
   바이도즈 상품 상세 라우터 (2026-11-05 다시 씀)

   loader.html(아임웹 공용 상품 상세 페이지의 코드 위젯)이 이 파일을 받아 실행한다.
   주소의 상품 번호(shop_view?idx=63)를 보고, PAGES 목록에 있으면 pages/<파일>.html을 받아
   로더 자리에 넣고 그 안의 스크립트를 실행한다. 상세정보 본문으로 옮기는 일은 각 페이지 파일이 한다
   (크림 페이지는 원래 위젯과 같은 코드라 동작도 같다).

   하지 않는 것 (2026-11-05 사고 뒤 정한 원칙):
   - 아임웹 요소를 숨기거나 접지 않는다. (구매평·상세 설명은 아임웹이 그리는 그대로)
   - 목록에 없는 상품에서는 아무것도 하지 않는다.

   상품 추가: PAGES에 '상품번호': 'pages/파일이름.html' 한 줄 → main 병합 → 1분 안에 반영.
   되돌리기: 그 줄을 지우고 main 병합 → 1분 안에 그 상품은 원래 아임웹 화면.
   미리보기: 상품 주소 끝에 &bd_page=파일이름 (목록과 상관없이 그 파일을 넣어 본다).
             미리보기 주소(&bd_page=, &bd_buy=1)는 GitHub raw에서 먼저 받아 병합 후 5분 안에 보인다.
   점검: 로더 자리(#bydose-pages)의 data-bd-page / data-bd-ready / data-bd-error 속성.
   ============================================================ */
(function () {
  var PAGES = {
    '63': 'pages/nightnight-cream.html'   /* 나잇나잇 크림 */
  };

  var root = document.getElementById('bydose-pages');
  if (!root || root.getAttribute('data-bd-init')) return;
  root.setAttribute('data-bd-init', '1');

  var cfg = window.BYDOSE_PAGES || {};
  var sources = cfg.sources || ['https://cdn.jsdelivr.net/gh/geeseungkyu86/bydose_web@main/imweb/product-pages/'];
  var v = cfg.v || Math.floor(Date.now() / 60000);
  var params = new URLSearchParams(location.search);
  var idx = params.get('idx') || '';
  var preview = (params.get('bd_page') || '').replace(/[^a-z0-9-]/gi, '');
  /* 미리보기 주소(&bd_page= 또는 &bd_buy=1)는 GitHub에서 먼저 받는다. jsDelivr는 캐시 비우기가 자주 막혀서(하루 몇 번 이상 → 수십 분)
     방금 병합한 내용이 미리보기에 늦게 뜬다. GitHub raw는 5분 안에 새 내용. 일반 손님은 그대로 jsDelivr 먼저. */
  /* 로컬 확인(_mock_shop_view, 상대 경로 sources)에서는 GitHub로 돌리지 않는다 */
  if ((preview || params.get('bd_buy') === '1' || params.get('bd_story') === '1') && /^https?:/.test(sources[0])) {
    var raw = 'https://raw.githubusercontent.com/geeseungkyu86/bydose_web/main/imweb/product-pages/';
    sources = [raw].concat(sources.filter(function (u) { return u.indexOf('raw.githubusercontent.com') < 0; }));
  }
  var file = preview ? 'pages/' + preview + '.html' : PAGES[idx];
  if (!file) return;

  /* 구매 모듈이 켜진 상품은 아임웹 원래 구매 영역이 잠깐 보였다가 바뀌는 깜빡임이 생긴다(2026-12-08).
     페이지 파일을 받는 동안 구매 영역만 투명하게 가려 두고, 구매 모듈이 카드를 넣으면 보인다.
     안전장치: 4초 안에 구매 모듈이 준비를 못 하거나 페이지를 못 받으면 원래 아임웹 화면을 그대로 보인다.
     BUY_IDX는 페이지 파일의 BUY_ON과 같이 켠다. 미리보기(&bd_buy=1, &bd_story=1)는 늘 가린다. */
  var BUY_IDX = { '63': 1 };   /* 크림 구매 모듈 켬 (2026-12-08). 끌 때 {} */
  if (BUY_IDX[idx] || (idx === '63' && (params.get('bd_buy') === '1' || params.get('bd_story') === '1'))) {
    var de = document.documentElement, st = document.createElement('style');
    st.textContent = 'html.bd-buy-wait #prod_goods_form{opacity:0!important}' +
      '#prod_goods_form{transition:opacity .25s ease}';
    document.head.appendChild(st);
    if (!document.querySelector('#prod_goods_form.bd-buy-on')) de.classList.add('bd-buy-wait');
    setTimeout(function () { de.classList.remove('bd-buy-wait'); }, 4000);
  }
  root.setAttribute('data-bd-page', file);

  (function get(i) {
    if (i >= sources.length) {
      root.setAttribute('data-bd-error', 'page');
      document.documentElement.classList.remove('bd-buy-wait');
      if (window.console) console.warn('[bydose-pages] 상세를 받지 못함', file);
      return;
    }
    fetch(sources[i] + file + '?v=' + v, { credentials: 'omit' })
      .then(function (res) { if (!res.ok) throw new Error(res.status); return res.text(); })
      .then(function (html) { cfg.base = sources[i]; window.BYDOSE_PAGES = cfg; mount(html); })   /* 실제로 받은 경로 — 위젯이 이미지 주소에 쓴다 */
      .catch(function () { get(i + 1); });
  })(0);

  /* innerHTML로 넣은 <script>는 실행되지 않아서, 순서대로 새로 만들어 붙인다. */
  function mount(html) {
    var tpl = document.createElement('template');
    tpl.innerHTML = html;
    var scripts = Array.prototype.slice.call(tpl.content.querySelectorAll('script'));
    scripts.forEach(function (s) { s.parentNode.removeChild(s); });
    root.appendChild(tpl.content);
    runNext(scripts, 0);
  }

  function runNext(list, i) {
    if (i >= list.length) {
      root.setAttribute('data-bd-ready', '1');
      document.dispatchEvent(new CustomEvent('bydose:page-ready', { detail: { idx: idx, file: file } }));
      return;
    }
    var old = list[i], s = document.createElement('script');
    for (var a = 0; a < old.attributes.length; a++) s.setAttribute(old.attributes[a].name, old.attributes[a].value);
    if (old.src) {
      s.onload = s.onerror = function () { runNext(list, i + 1); };
      root.appendChild(s);
    } else {
      s.textContent = old.textContent;
      root.appendChild(s);
      runNext(list, i + 1);
    }
  }
})();
