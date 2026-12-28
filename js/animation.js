/* =========================================================
   DPROAD — animation.js (애니메이션 제어)
   ========================================================= */
(function () {
  "use strict";

  /* -------------------------------------------------------
     CORE 자동 전환 슬라이더
     Figma Group 45 프로토타입 (After delay 1ms, Smart animate, Ease out)
       기본      → 베리언트2 : 3s   진행 바 0 → 1칸 (TECHNOLOGY)
       베리언트2 → 베리언트3 : 0.5s SOLUTIONS 콘텐츠로 전환
       베리언트3 → 베리언트4 : 3s   진행 바 1 → 2칸
       베리언트4 → 베리언트5 : 0.5s OEM 콘텐츠로 전환
       베리언트5 → 베리언트6 : 3s   진행 바 2 → 3칸
       베리언트6 → 기본      : 0.5s 진행 바 초기화 + TECHNOLOGY 복귀
  ------------------------------------------------------- */
  var CORE_STEPS = [
    { progress: 1, slide: 0, duration: 3000 },
    { progress: 1, slide: 1, duration: 500 },
    { progress: 2, slide: 1, duration: 3000 },
    { progress: 2, slide: 2, duration: 500 },
    { progress: 3, slide: 2, duration: 3000 },
    { progress: 0, slide: 0, duration: 500 }
  ];

  function initCoreSlider(root) {
    var progressBar = root.querySelector(".core-tabs__progress");
    var texts = root.querySelectorAll(".core-text");
    var slides = root.querySelectorAll(".core-slide");
    if (!progressBar || !texts.length || !slides.length) return;

    var CYCLE = CORE_STEPS.reduce(function (sum, s) { return sum + s.duration; }, 0); // 10.5s
    var stepIndex = -1;
    var rafId = null;
    var startTime = 0;      // 현재 사이클 기준 시각
    var pausedElapsed = 0;  // 일시정지 시점까지 경과 시간
    var isInView = false;
    var isPageVisible = !document.hidden;
    var isRunning = false;

    function render(step) {
      // 지속시간을 먼저 반영(스타일 강제 계산)한 뒤 상태를 바꿔야 해당 단계의 duration으로 전환됨
      root.style.setProperty("--core-duration", step.duration + "ms");
      void root.offsetWidth;
      progressBar.style.setProperty("--progress", step.progress);

      texts.forEach(function (el) {
        var active = Number(el.getAttribute("data-core-index")) === step.slide;
        el.classList.toggle("is-active", active);
        el.setAttribute("aria-hidden", active ? "false" : "true");
      });

      // Figma 레이어 구조: OEM(하단) < SOLUTIONS < TECHNOLOGY(상단)
      // 현재 슬라이드보다 위에 있는 레이어만 투명 처리
      slides.forEach(function (el) {
        var index = Number(el.getAttribute("data-core-slide"));
        el.classList.toggle("is-hidden", index < step.slide);
      });
    }

    // 경과 시간 → 현재 단계 인덱스
    function getStepIndex(elapsed) {
      var t = Math.max(0, elapsed) % CYCLE;
      for (var i = 0; i < CORE_STEPS.length; i++) {
        if (t < CORE_STEPS[i].duration) return i;
        t -= CORE_STEPS[i].duration;
      }
      return 0;
    }

    // requestAnimationFrame 기반 타임라인 (타이머 지연·누적 오차 없음)
    function tick(now) {
      var index = getStepIndex(now - startTime);
      if (index !== stepIndex) {
        stepIndex = index;
        render(CORE_STEPS[index]);
      }
      rafId = window.requestAnimationFrame(tick);
    }

    function start() {
      if (isRunning) return;
      isRunning = true;
      // After delay 1ms 이후 첫 단계 시작 — 다음 프레임에서 시작해 트랜지션 적용 보장
      rafId = window.requestAnimationFrame(function (now) {
        startTime = now - pausedElapsed;
        tick(now);
      });
    }

    function stop() {
      if (!isRunning) return;
      isRunning = false;
      window.cancelAnimationFrame(rafId);
      pausedElapsed = (performance.now() - startTime) % CYCLE;
    }

    function update() {
      if (isInView && isPageVisible) start();
      else stop();
    }

    // 탭 클릭: 해당 배너로 0.5초 전환한 뒤, 그 배너부터 진행 바가 이어서 채워짐
    function goTo(slide) {
      var target = CORE_STEPS.findIndex(function (s) { return s.slide === slide && s.duration === 500; });
      pausedElapsed = CORE_STEPS.slice(0, target).reduce(function (sum, s) { return sum + s.duration; }, 0);
      stepIndex = -1;
      startTime = performance.now() - pausedElapsed;
    }
    root.querySelectorAll("[data-core-go]").forEach(function (button) {
      button.addEventListener("click", function () { goTo(Number(button.getAttribute("data-core-go"))); });
    });

    // 초기 상태(기본 베리언트) 렌더 — 트랜지션 없이
    root.style.setProperty("--core-duration", "0ms");
    progressBar.style.setProperty("--progress", 0);

    // 화면에 보일 때만 재생 (보이지 않을 땐 일시정지)
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        isInView = entries[0].isIntersecting;
        update();
      }, { threshold: 0.2 }).observe(root);
    } else {
      isInView = true;
      update();
    }

    document.addEventListener("visibilitychange", function () {
      isPageVisible = !document.hidden;
      update();
    });
  }

  document.querySelectorAll("[data-core-slider]").forEach(initCoreSlider);

  var prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* -------------------------------------------------------
     Hero 슬라이드 배너 (오른쪽 → 왼쪽, 무한 반복)
     마지막 다음에 1번 배너 복제본을 붙여 같은 방향으로 자연스럽게 순환
  ------------------------------------------------------- */
  var HERO_INTERVAL = 3000;   // 배너 노출 시간 (Figma "롤링 3s")
  var HERO_DURATION = 800;    // 슬라이드 이동 시간
  var HERO_EASE = "ease-in-out";

  function initHeroSlider(root) {
    var track = root.querySelector(".hero__track");
    if (!track) return;
    // 배너 어디를 눌러도 버튼과 같은 페이지로 이동
    track.addEventListener("click", function (event) {
      if (event.target.closest("a")) return;
      var slide = event.target.closest(".hero__slide");
      if (slide) slide.querySelector(".hero__btn").click();
    });

    var slides = Array.prototype.slice.call(track.children);
    if (slides.length < 2) return;      // 배너가 1장이면 움직이지 않음 (2장 이상 넣으면 자동으로 슬라이드)

    // 무한 루프용 복제 슬라이드 (보조기기·키보드에서는 제외)
    var clone = slides[0].cloneNode(true);
    clone.setAttribute("aria-hidden", "true");
    clone.removeAttribute("aria-label");
    clone.querySelectorAll("a").forEach(function (a) { a.setAttribute("tabindex", "-1"); });
    track.appendChild(clone);

    var duration = prefersReducedMotion ? 0 : HERO_DURATION;
    var index = 0;
    var timer = null;
    var isHovered = false;

    function setActive() {
      slides.forEach(function (slide, i) {
        var active = i === index % slides.length;
        slide.setAttribute("aria-hidden", active ? "false" : "true");
        slide.classList.toggle("is-active", active);     // 글자 등장 효과 (animation.css 6번)
        slide.querySelectorAll("a").forEach(function (a) {
          if (active) a.removeAttribute("tabindex");
          else a.setAttribute("tabindex", "-1");
        });
      });
      clone.classList.toggle("is-active", index % slides.length === 0);
    }

    function moveTo(i, animate) {
      track.style.transition = animate && duration ? "transform " + duration + "ms " + HERO_EASE : "none";
      track.style.transform = "translateX(" + (-i * 100) + "%)";
    }

    function next() {
      index += 1;
      moveTo(index, true);
      setActive();
      // 복제 슬라이드에 도착하면 이동 완료 후 1번 위치로 순간 복귀
      if (index === slides.length) {
        window.setTimeout(function () {
          index = 0;
          moveTo(0, false);
          void track.offsetWidth;
        }, duration + 20);
      }
      schedule();
    }

    function schedule() {
      window.clearTimeout(timer);
      if (isHovered || document.hidden) return;
      timer = window.setTimeout(next, HERO_INTERVAL + duration);
    }

    // 마우스를 올리거나 키보드 포커스가 있으면 일시정지
    root.addEventListener("mouseenter", function () { isHovered = true; window.clearTimeout(timer); });
    root.addEventListener("mouseleave", function () { isHovered = false; schedule(); });
    root.addEventListener("focusin", function () { isHovered = true; window.clearTimeout(timer); });
    root.addEventListener("focusout", function () { isHovered = false; schedule(); });
    document.addEventListener("visibilitychange", schedule);

    moveTo(0, false);
    setActive();
    if (!prefersReducedMotion) root.classList.add("is-ready");
    timer = window.setTimeout(next, HERO_INTERVAL);
  }

  document.querySelectorAll("[data-hero-slider]").forEach(initHeroSlider);

  /* -------------------------------------------------------
     Footer 슬로건 — 알파벳 슬롯 애니메이션 + 형광펜
     - 글자마다 랜덤 알파벳이 도는 횟수가 달라 끝나는 시점이 제각각
     - "You."의 Y가 가장 마지막에 멈춤
     - 하이라이트는 CSS(animation.css 7번)로 왼쪽 → 오른쪽 채움
  ------------------------------------------------------- */
  var SLOT_TICK = 110;         // 글자 교체 간격(ms) — 클수록 한 글자씩 천천히 바뀜
  var SLOT_MIN_TICKS = 4;      // 최소 회전 횟수
  var SLOT_MAX_TICKS = 10;     // 최대 회전 횟수 (Y 제외)
  var SLOT_LAST_EXTRA = 3;     // Y는 최대값보다 더 돌고 멈춤 (Y 종료 ≈ 110ms × 13 ≈ 1.4s)
  var UPPER = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  var LOWER = "abcdefghijklmnopqrstuvwxyz";

  function randomLetter(finalChar) {
    var set = finalChar === finalChar.toUpperCase() ? UPPER : LOWER;
    return set.charAt(Math.floor(Math.random() * set.length));
  }

  function splitToChars(line) {
    var chars = [];
    var walker = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);

    nodes.forEach(function (node) {
      var text = node.nodeValue.replace(/\s+/g, " ").trim();
      var frag = document.createDocumentFragment();
      text.split("").forEach(function (ch) {
        if (!/[A-Za-z]/.test(ch)) {
          frag.appendChild(document.createTextNode(ch));   // 공백·마침표는 그대로
          return;
        }
        var span = document.createElement("span");
        span.className = "slot-char";
        span.textContent = ch;
        frag.appendChild(span);
        chars.push({ el: span, final: ch });
      });
      node.parentNode.replaceChild(frag, node);
    });
    return chars;
  }

  function initSloganSlot(root) {
    if (prefersReducedMotion) return;   // 모션 감소: 최종 텍스트·하이라이트 그대로 표시

    var chars = [];
    root.querySelectorAll(".footer-slogan__line").forEach(function (line) {
      chars = chars.concat(splitToChars(line));
    });
    if (!chars.length) return;

    // 글자별 회전 횟수 (Y = "You"의 Y가 가장 늦게 끝남)
    var lastIndex = -1;
    chars.forEach(function (c, i) {
      c.ticks = SLOT_MIN_TICKS + Math.floor(Math.random() * (SLOT_MAX_TICKS - SLOT_MIN_TICKS + 1));
      if (c.final === "Y") lastIndex = i;
    });
    if (lastIndex > -1) chars[lastIndex].ticks = SLOT_MAX_TICKS + SLOT_LAST_EXTRA;

    root.classList.add("is-slot-ready");
    var played = false;

    function play() {
      if (played) return;
      played = true;

      // 글자 폭을 최종 글자 기준으로 고정 → 회전 중 줄 길이가 흔들리지 않음
      chars.forEach(function (c) { c.el.style.width = c.el.getBoundingClientRect().width + "px"; });
      root.classList.add("is-slot-played");

      var start = performance.now();
      function frame(now) {
        var step = Math.floor((now - start) / SLOT_TICK);
        var running = 0;
        chars.forEach(function (c) {
          if (step < c.ticks) {
            running += 1;
            if (c.lastStep !== step) {
              c.lastStep = step;
              c.el.textContent = randomLetter(c.final);
            }
          } else if (!c.done) {
            c.done = true;
            c.el.textContent = c.final;
            c.el.style.width = "";   // 반응형 폰트 크기 변화에 대응하도록 고정 폭 해제
          }
        });
        if (running) window.requestAnimationFrame(frame);
      }
      window.requestAnimationFrame(frame);
    }

    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) {
          io.disconnect();
          // 웹폰트 로드 후 폭 측정
          (document.fonts ? document.fonts.ready : Promise.resolve()).then(play);
        }
      }, { threshold: 0.4 });
      io.observe(root);
    } else {
      play();
    }
  }

  document.querySelectorAll("[data-slogan-slot]").forEach(initSloganSlot);

  /* -------------------------------------------------------
     AOS — 섹션별 스크롤 등장 (data-aos="fade-up",
     data-aos-anchor-placement="top-bottom" 은 index.html 에 지정)
  ------------------------------------------------------- */
  /* -------------------------------------------------------
     제품 카드 순차 Hover 미리보기
     .products 섹션 AOS 등장이 끝나면 1번 → 9번 카드에
     Hover 상태를 차례로 한 번씩 보여줌
  ------------------------------------------------------- */
  var PREVIEW_START_DELAY = 800;  // AOS 등장(duration 800ms) 완료 후 시작
  var PREVIEW_STAGGER = 130;      // 카드 간 딜레이
  var PREVIEW_HOLD = 650;         // 카드별 Hover 상태 유지 시간

  function initProductPreview() {
    var section = document.querySelector(".products");
    if (!section || prefersReducedMotion) return;
    var links = section.querySelectorAll(".product-card__link");
    var played = false;

    function play() {
      if (played) return;
      played = true;
      links.forEach(function (link, i) {
        var start = PREVIEW_START_DELAY + i * PREVIEW_STAGGER;
        window.setTimeout(function () { link.classList.add("is-preview"); }, start);
        window.setTimeout(function () { link.classList.remove("is-preview"); }, start + PREVIEW_HOLD);
      });
    }

    // AOS가 섹션에 aos-animate 클래스를 붙이는 순간 실행
    // (AOS 2.3.4 는 등장 이벤트를 제공하지 않아 클래스 변화를 감시)
    if (section.classList.contains("aos-animate")) { play(); return; }
    var observer = new MutationObserver(function () {
      if (section.classList.contains("aos-animate")) {
        observer.disconnect();
        play();
      }
    });
    observer.observe(section, { attributes: true, attributeFilter: ["class"] });
  }

  var AOS_VISIBLE_RATIO = 0.35;   // 요소가 화면에 35% 정도 노출됐을 때 등장

  // top-bottom 기준: offset(px) = 요소 높이 × 35%
  // (요소가 화면보다 클 때도 등장하도록 화면 높이의 80%를 넘지 않게 제한)
  function setAosOffsets() {
    var maxOffset = window.innerHeight * 0.8;
    document.querySelectorAll("[data-aos]").forEach(function (el) {
      var offset = Math.min(el.offsetHeight * AOS_VISIBLE_RATIO, maxOffset);
      el.setAttribute("data-aos-offset", Math.round(offset));
    });
  }

  if (window.AOS) {
    initProductPreview();   // aos:in 이벤트를 받기 위해 AOS.init 전에 등록
    setAosOffsets();
    window.AOS.init({
      duration: 800,                      // 등장 속도 (AOS 기본 400ms의 2배)
      once: true,                         // 한 번 등장한 뒤에는 다시 숨기지 않음
      disable: prefersReducedMotion       // 모션 감소 설정 시 비활성화
    });

    // 웹폰트·이미지 로드 및 화면 크기 변경 후 offset·위치 재계산
    var refreshAos = function () {
      // 모션 감소 설정: 나중에 추가된 요소도 숨김 상태로 남지 않도록 속성 제거
      if (prefersReducedMotion) {
        document.querySelectorAll("[data-aos]").forEach(function (el) { el.removeAttribute("data-aos"); });
        return;
      }
      setAosOffsets();
      window.AOS.refreshHard();   // 나중에 추가된 요소(제품·공지 목록)까지 다시 탐색
    };
    window.DPROAD_refreshAos = refreshAos;   // sub.js 에서 목록을 그린 뒤 호출
    var resizeTimer = null;
    window.addEventListener("load", refreshAos);
    window.addEventListener("resize", function () {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(refreshAos, 200);
    });
  }
})();
