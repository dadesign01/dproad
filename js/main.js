/* =========================================================
   DPROAD — main.js (기본 인터랙션)
   ========================================================= */
(function () {
  "use strict";

  var MOBILE_BREAKPOINT = 768;

  /* -------------------------------------------------------
     HTML 파일을 더블클릭해 직접 열었을 때(file://)도 메뉴가 이동되도록 처리
     - 실제 홈페이지 주소(/products, /en/about)를 파일 위치(products.html, en/about.html)로 바꿈
     - 서버(localhost, 실서버)에서는 동작하지 않음
  ------------------------------------------------------- */
  if (location.protocol === "file:") {
    var fileRoot = document.currentScript.src.replace(/js\/main\.js.*$/, "");
    window.DPROAD_FILE_ROOT = fileRoot;
    ["click", "auxclick"].forEach(function (name) {
      document.addEventListener(name, function (event) {
        var link = event.target.closest && event.target.closest("a[href^='/']");
        if (!link) return;
        var m = link.getAttribute("href").match(/^\/([^?#]*)(.*)$/);
        link.href = fileRoot + (m[1] === "" ? "index" : m[1] === "jp.php" ? "jp" : m[1]) + ".html" + m[2];
      }, true);
    });
  }

  /* -------------------------------------------------------
     모바일 메뉴 열기 / 닫기
     (Figma에 모바일 시안·메뉴 인터랙션이 없어 반응형 대응용으로 구현)
  ------------------------------------------------------- */
  var toggle = document.querySelector(".menu-toggle");
  var nav = document.getElementById("globalNav");

  if (toggle && nav) {
    var setMenu = function (open) {
      toggle.setAttribute("aria-expanded", String(open));
      // 언어별 문구는 버튼의 data-label-open / data-label-close 에서 읽음 (없으면 한국어)
      toggle.setAttribute("aria-label", open
        ? (toggle.getAttribute("data-label-close") || "메뉴 닫기")
        : (toggle.getAttribute("data-label-open") || "메뉴 열기"));
      document.body.classList.toggle("is-menu-open", open);
    };

    toggle.addEventListener("click", function () {
      setMenu(toggle.getAttribute("aria-expanded") !== "true");
    });

    nav.addEventListener("click", function (event) {
      if (event.target.closest("a")) setMenu(false);
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && document.body.classList.contains("is-menu-open")) {
        setMenu(false);
        toggle.focus();
      }
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > MOBILE_BREAKPOINT) setMenu(false);
    });
  }

  /* -------------------------------------------------------
     서브메뉴 바의 첫 항목을 메뉴 글자의 왼쪽에 맞춤 (CSS --sub-x)
     메뉴 내용이 바뀌면 sub.js 에서 다시 호출
  ------------------------------------------------------- */
  function alignSubMenus() {
    document.querySelectorAll(".gnb__item").forEach(function (item) {
      var link = item.querySelector(".gnb__link");
      item.style.setProperty("--sub-x", Math.round(link.getBoundingClientRect().left + parseFloat(getComputedStyle(link).paddingLeft)) + "px");
    });
  }
  window.DPROAD_alignSubMenus = alignSubMenus;
  alignSubMenus();
  window.addEventListener("resize", alignSubMenus);
  if (document.fonts) document.fonts.ready.then(alignSubMenus);

  /* -------------------------------------------------------
     언어 선택 드롭다운 (KR / JP / EN)
     - PC: 마우스를 올리면 열림 / 벗어나면 닫힘
     - 모바일·키보드: 버튼 클릭으로 열고 닫음, 바깥 클릭·Esc 로 닫힘
  ------------------------------------------------------- */
  document.querySelectorAll("[data-lang-switch]").forEach(function (box) {
    var button = box.querySelector(".lang-switch__current");
    if (!button) return;
    var canHover = window.matchMedia("(hover: hover)").matches;

    var setOpen = function (open) {
      box.classList.toggle("is-open", open);
      button.setAttribute("aria-expanded", String(open));
    };

    // 언어를 바꿔도 보고 있던 제품·공지·탭이 그대로 열리도록 주소 뒷부분을 이어 붙임
    var links = Array.prototype.slice.call(box.querySelectorAll(".lang-switch__link"));
    links.forEach(function (link) { link.dataset.path = link.getAttribute("href"); });
    var syncLinks = function () {
      links.forEach(function (link) { link.setAttribute("href", link.dataset.path + location.search + location.hash); });
    };
    syncLinks();
    ["pointerover", "pointerdown", "focusin"].forEach(function (name) { box.addEventListener(name, syncLinks); });

    button.addEventListener("click", function (event) {
      // PC 마우스 클릭은 이미 Hover 로 열려 있으므로 무시 (키보드 Enter/Space 는 detail = 0)
      if (canHover && event.detail > 0) return;
      setOpen(!box.classList.contains("is-open"));
    });

    if (canHover) {
      box.addEventListener("mouseenter", function () { setOpen(true); });
      box.addEventListener("mouseleave", function () { setOpen(false); });
    }

    document.addEventListener("click", function (event) {
      if (!box.contains(event.target)) setOpen(false);
    });

    box.addEventListener("focusout", function (event) {
      if (!box.contains(event.relatedTarget)) setOpen(false);
    });

    box.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && box.classList.contains("is-open")) {
        setOpen(false);
        button.focus();
      }
    });
  });

  /* -------------------------------------------------------
     헤더 숨김 / 나타남
     - 아래로 스크롤: 위로 사라짐
     - 위로 스크롤 / 마우스가 헤더 영역(화면 상단)에 오면: 위에서 나타남
  ------------------------------------------------------- */
  var header = document.getElementById("siteHeader");

  if (header) {
    var SCROLL_THRESHOLD = 4;      // 미세한 스크롤 떨림 무시(px)
    var fullscreen = document.querySelector("[data-fullscreen]");
    var lastY = window.pageYOffset;
    var direction = "up";
    var isPointerInHeader = false;
    var ticking = false;

    var headerHeight = function () { return header.offsetHeight; };

    var showHeader = function () { header.classList.remove("is-hidden"); };

    var hideHeader = function () {
      // 메뉴가 열려 있거나, 마우스·키보드 포커스가 헤더에 있으면 숨기지 않음
      if (document.body.classList.contains("is-menu-open")) return;
      if (isPointerInHeader || header.contains(document.activeElement)) return;
      header.classList.add("is-hidden");
    };

    var updateOnScroll = function () {
      ticking = false;
      var y = Math.max(0, window.pageYOffset);

      // 전체 화면 고정 영역(연혁)이 떠 있는 동안에는 헤더를 숨겨 둠
      if (fullscreen) {
        var box = fullscreen.getBoundingClientRect();
        if (box.top <= 1 && box.bottom >= window.innerHeight - 1) {
          direction = "down";
          hideHeader();
          lastY = y;
          return;
        }
      }

      if (y <= headerHeight()) {
        direction = "up";
        showHeader();
        lastY = y;
        return;
      }
      if (Math.abs(y - lastY) < SCROLL_THRESHOLD) return;

      direction = y > lastY ? "down" : "up";
      if (direction === "down") hideHeader();
      else showHeader();
      lastY = y;
    };

    window.addEventListener("scroll", function () {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateOnScroll);
      }
    }, { passive: true });

    // 마우스가 헤더 영역(상단 헤더 높이 이내 또는 열린 서브메뉴 위)에 들어오면 표시
    document.addEventListener("mousemove", function (event) {
      var inZone = event.clientY <= headerHeight() || header.matches(":hover");
      if (inZone && !isPointerInHeader) {
        isPointerInHeader = true;
        showHeader();
      } else if (!inZone && isPointerInHeader) {
        isPointerInHeader = false;
        // 아래로 스크롤해서 숨겨졌던 상태였다면 마우스가 벗어날 때 다시 숨김
        if (direction === "down" && window.pageYOffset > headerHeight()) hideHeader();
      }
    }, { passive: true });

    // 키보드 Tab 으로 헤더에 들어오면 표시
    header.addEventListener("focusin", showHeader);

    updateOnScroll();
  }

  /* -------------------------------------------------------
     우측 하단 TOP 버튼
  ------------------------------------------------------- */
  document.querySelectorAll("[data-scroll-top]").forEach(function (button) {
    button.addEventListener("click", function () {
      var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
    });
  });
})();
