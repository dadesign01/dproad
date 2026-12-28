/* =========================================================
   DPROAD — layout.js (공용 헤더 · 푸터 · 우측 하단 버튼)
   이 파일만 고치면 KR / JP / EN 전체 페이지에 한 번에 반영됩니다.

   1. 문구·메뉴·회사 정보 → 아래 "수정하는 곳"
   2. HTML 구조          → 그 아래 "HTML 틀"
   3. 디자인             → css/style.css (Header / Footer / 우측 하단 고정 버튼)

   각 페이지에는 아래 두 줄만 들어 있습니다. (jp, en 폴더는 ../js/layout.js)
     <script src="js/layout.js"></script>          ← 헤더 자리
     <script>DPROAD_LAYOUT.footer();</script>      ← 푸터 자리
   ※ 화면이 깜빡이지 않도록 이 파일에는 defer / async 를 붙이지 않습니다.
   ========================================================= */
(function () {
  "use strict";

  /* =======================================================
     수정하는 곳 — 문구는 [한국어, 일본어, 영어] 순서
     (주소는 한국어 기준으로 한 번만 적으면 /jp, /en 은 자동으로 붙음)
  ======================================================= */

  /* 상단 메뉴
     - divided: true  → 메뉴 앞에 세로 구분선
     - category 가 있는 제품 메뉴는 이름과 하위 메뉴가 js/seed.js(번역: seed-i18n.js)의 제품 데이터로 다시 채워짐
       → 제품 분류를 바꿀 때는 seed.js 를 고치고, 여기도 같게 맞춤 (첫 화면에 먼저 보이는 값) */
  var MENU = [
    { name: ["전체 제품", "全製品", "All Products"], url: "/products" },
    { name: ["타올", "タオル", "Towels"], url: "/products?category=towel", category: "towel", sub: [
      { name: ["쿨링 타올", "クーリングタオル", "Cooling Towel"], url: "/products?type=cooling-towel" },
      { name: ["스포츠 타올", "スポーツタオル", "Sports Towel"], url: "/products?type=sports-towel" },
      { name: ["양면 슬로건", "両面スローガン", "Double-Sided Slogan Towel"], url: "/products?type=slogan-towel" }
    ] },
    { name: ["패션", "ファッション", "Fashion"], url: "/products?category=fashion", category: "fashion", sub: [
      { name: ["유니폼", "ユニフォーム", "Uniform"], url: "/products?type=uniform" },
      { name: ["스포츠 용품", "スポーツ用品", "Sports Goods"], url: "/products?type=sports-goods" }
    ] },
    { name: ["라이프스타일", "ライフスタイル", "Lifestyle"], url: "/products?category=lifestyle", category: "lifestyle", sub: [
      { name: ["마우스패드", "マウスパッド", "Mouse Pad"], url: "/products?type=mouse-pad" },
      { name: ["코스터", "コースター", "Coaster"], url: "/products?type=coaster" },
      { name: ["발매트", "バスマット", "Bath Mat"], url: "/products?type=bath-mat" }
    ] },
    { name: ["여가/트래블", "レジャー/トラベル", "Leisure/Travel"], url: "/products?category=leisure", category: "leisure", sub: [
      { name: ["담요", "ブランケット", "Blanket"], url: "/products?type=blanket" },
      { name: ["피크닉매트", "ピクニックマット", "Picnic Mat"], url: "/products?type=picnic-mat" }
    ] },
    { name: ["전사지", "転写紙", "Transfer Paper"], url: "/transfer-paper", divided: true, sub: [
      { name: ["전사지 소개", "転写紙のご紹介", "About Transfer Paper"], url: "/transfer-paper" }
    ] },
    { name: ["커뮤니티", "コミュニティ", "Community"], url: "/inquiry", sub: [
      { name: ["문의 및 견적", "お問い合わせ・お見積り", "Inquiry & Quote"], url: "/inquiry" },
      { name: ["공지사항", "お知らせ", "Notice"], url: "/notice" }
    ] },
    { name: ["DPROAD", "DPROAD", "DPROAD"], url: "/about", sub: [
      { name: ["기업 경쟁력", "企業の強み", "Our Strengths"], url: "/competitiveness" },
      { name: ["기업 소개", "企業紹介", "About Us"], url: "/about" }
    ] }
  ];

  /* 푸터 회사 정보 */
  var COMPANY = {
    brand: "DPROAD",
    ceo: ["정현숙 HYUN SUK JUNG", "HYUN SUK JUNG", "HYUN SUK JUNG"],
    address: [
      "대구광역시 북구 3공단로 173. 2층 디피로드",
      "大韓民国 大邱広域市 北区 3工団路 173 2階 DPROAD",
      "2F, 173 3gongdan-ro, Buk-gu, Daegu, Republic of Korea"
    ],
    tel: ["053-294-2775", "+82-53-294-2775", "+82-53-294-2775"],
    fax: ["053-294-2776", "+82-53-294-2776", "+82-53-294-2776"],
    email: "dproad@dproad.com",
    copyright: "© 2026DPROAD. All Rights Reserved."
  };

  /* 푸터 슬로건 (세 번째 줄에 형광펜 효과) */
  var SLOGAN = ["Making", "Every Print", "Better for You."];

  /* 화면에 보이지 않는 안내 문구 (스크린리더·버튼 설명) */
  var TEXT = {
    skip: ["본문 바로가기", "本文へスキップ", "Skip to content"],
    home: ["DPROAD 홈", "DPROAD ホーム", "DPROAD Home"],
    menuOpen: ["메뉴 열기", "メニューを開く", "Open menu"],
    menuClose: ["메뉴 닫기", "メニューを閉じる", "Close menu"],
    nav: ["주 메뉴", "メインメニュー", "Main menu"],
    lang: ["언어 선택 (현재: 한국어)", "言語選択（現在：日本語）", "Select language (current: English)"],
    quick: ["빠른 메뉴", "クイックメニュー", "Quick menu"],
    inquiry: ["문의하기", "お問い合わせ", "Contact us"],
    top: ["맨 위로 이동", "ページの先頭へ", "Back to top"]
  };

  /* 언어: 버튼 글자 / HTML lang / 메인 주소 / 서브페이지 주소 앞부분 */
  var LANGS = [
    { label: "KR", code: "ko", home: "/", base: "" },
    { label: "JP", code: "ja", home: "/jp.php", base: "/jp" },
    { label: "EN", code: "en", home: "/en", base: "/en" }
  ];

  /* =======================================================
     HTML 틀
  ======================================================= */
  function esc(text) {
    return String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  // at: 언어 순번(0 한국어, 1 일본어, 2 영어) / page: 현재 페이지 주소 이름(메인은 "") / root: 사이트 최상위 경로
  function headerHtml(at, page) {
    var lang = LANGS[at];
    function t(list) { return esc(list[at]); }
    function url(path) { return esc(lang.base + path); }

    var menu = MENU.map(function (m) {
      var sub = (m.sub || []).map(function (s) {
        return '<li><a class="gnb__sub-link" href="' + url(s.url) + '"><span>' + t(s.name) + "</span></a></li>";
      }).join("");
      return '<li class="gnb__item' + (m.divided ? " gnb__item--divided" : "") + '"' + (m.category ? ' data-gnb-category="' + m.category + '"' : "") + ">" +
        '<a class="gnb__link" href="' + url(m.url) + '">' + t(m.name) + "</a>" +
        (sub ? '<div class="gnb__sub"><ul class="gnb__sub-list">' + sub + "</ul></div>" : "") +
      "</li>";
    }).join("");

    // 언어 버튼은 지금 보고 있는 페이지의 다른 언어판으로 연결
    var langs = LANGS.map(function (l, i) {
      var now = i === at;
      return '<li><a class="lang-switch__link' + (now ? " is-current" : "") + '" href="' + (page ? l.base + "/" + esc(page) : l.home) + '" lang="' + l.code + '" hreflang="' + l.code + '"' + (now ? ' aria-current="page"' : "") + ">" + l.label + "</a></li>";
    }).join("");

    return `
  <a class="skip-link" href="#main">${t(TEXT.skip)}</a>
  <header class="site-header" id="siteHeader">
    <div class="site-header__inner">
      <a class="site-header__logo" href="${lang.home}" aria-label="${t(TEXT.home)}">DPROAD</a>

      <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="globalNav" aria-label="${t(TEXT.menuOpen)}" data-label-open="${t(TEXT.menuOpen)}" data-label-close="${t(TEXT.menuClose)}">
        <span class="menu-toggle__bar"></span>
        <span class="menu-toggle__bar"></span>
        <span class="menu-toggle__bar"></span>
      </button>

      <nav class="gnb" id="globalNav" aria-label="${t(TEXT.nav)}">
        <ul class="gnb__list">${menu}</ul>
      </nav>

      <div class="lang-switch" data-lang-switch>
        <button class="lang-switch__current" type="button" aria-expanded="false" aria-controls="langMenu" aria-label="${t(TEXT.lang)}">${lang.label}</button>
        <div class="lang-switch__panel" id="langMenu">
          <ul class="lang-switch__list">${langs}</ul>
        </div>
      </div>
    </div>
  </header>`;
  }

  function footerHtml(at, page, root) {
    var lang = LANGS[at];
    function t(list) { return esc(list[at]); }

    return `
  <footer class="site-footer">
    <div class="site-footer__inner">
      <!-- 알파벳 슬롯 + 형광펜 애니메이션 (animation.js · initSloganSlot) -->
      <p class="footer-slogan" data-slogan-slot>
        <span class="sr-only">${esc(SLOGAN.join(" "))}</span>
        <span class="footer-slogan__line footer-slogan__line--muted" aria-hidden="true">${esc(SLOGAN[0])}</span>
        <span class="footer-slogan__line footer-slogan__line--point" aria-hidden="true">${esc(SLOGAN[1])}</span>
        <span class="footer-slogan__line" aria-hidden="true">
          <span class="footer-slogan__highlight">
            ${esc(SLOGAN[2])}
            <img class="footer-slogan__dot footer-slogan__dot--start" src="${root}assets/icons/highlight-dot-start.svg" width="10" height="10" alt="">
            <img class="footer-slogan__dot footer-slogan__dot--end" src="${root}assets/icons/highlight-dot-end.svg" width="10" height="10" alt="">
          </span>
        </span>
      </p>

      <div class="footer-info">
        <address class="footer-info__address">
          <strong class="footer-info__brand">${esc(COMPANY.brand)}</strong>
          CEO : ${t(COMPANY.ceo)}<br>
          ADDRESS : ${t(COMPANY.address)}<br>
          TEL : <a href="tel:${t(COMPANY.tel)}">${t(COMPANY.tel)}</a><br>
          FAX : ${t(COMPANY.fax)}<br>
          E-MAIL : <a href="mailto:${esc(COMPANY.email)}">${esc(COMPANY.email)}</a>
        </address>
        <p class="footer-info__copyright">${esc(COMPANY.copyright)}</p>
      </div>
    </div>
  </footer>

  <!-- 우측 하단 고정 버튼: 문의하기 / TOP (main.js) -->
  <aside class="quick" aria-label="${t(TEXT.quick)}">
    <a class="quick__button quick__button--inquiry" href="${lang.base}/inquiry" aria-label="${t(TEXT.inquiry)}" title="${t(TEXT.inquiry)}">
      <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path d="M12 3C6.8 3 2.6 6.5 2.6 10.9c0 2.5 1.4 4.7 3.5 6.1L5.4 21l4.3-2.5c.7.1 1.5.2 2.3.2 5.2 0 9.4-3.5 9.4-7.8S17.2 3 12 3z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="8" cy="10.9" r="1.2"/><circle cx="12" cy="10.9" r="1.2"/><circle cx="16" cy="10.9" r="1.2"/></svg>
    </a>
    <button class="quick__button quick__button--top" type="button" aria-label="${t(TEXT.top)}" data-scroll-top><span aria-hidden="true">↑<br>TOP</span></button>
  </aside>`;
  }

  /* =======================================================
     현재 페이지에 넣기 — 언어는 <html lang>, 페이지 이름은 주소에서 자동으로 판단
  ======================================================= */
  var script = document.currentScript;
  var root = script.getAttribute("src").replace(/js\/layout\.js.*$/, "");
  var current = Math.max(0, LANGS.findIndex(function (l) { return l.code === document.documentElement.lang; }));
  var page = document.body.classList.contains("is-home") ? "" : location.pathname.replace(/\/+$/, "").split("/").pop().replace(/\.html$/, "");

  window.DPROAD_LAYOUT = {
    headerHtml: headerHtml,
    footerHtml: footerHtml,
    footer: function () { document.currentScript.insertAdjacentHTML("beforebegin", footerHtml(current, page, root)); }
  };
  script.insertAdjacentHTML("beforebegin", headerHtml(current, page));
})();
