/* =========================================================
   DPROAD — sub.js (서브페이지 화면 구성·인터랙션)
   <body data-page="..."> 값에 따라 필요한 부분만 실행합니다.
   데이터는 모두 store.js(window.DStore)를 통해 가져옵니다.
   ========================================================= */
(function () {
  "use strict";

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var T = window.DPROAD_I18N.text, LANG = window.DPROAD_I18N.lang;      // 언어별 문안 (i18n.js)
  var params = new URLSearchParams(location.search);
  var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- 공통 도구 ---------- */
  // 태그 생성: el("a", { class: "x", href: "/" }, ["텍스트", 노드])
  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { if (attrs[k] !== null && attrs[k] !== undefined && attrs[k] !== false) node.setAttribute(k, attrs[k]); });
    [].concat(children || []).forEach(function (c) { if (c !== null && c !== undefined) node.append(c); });
    return node;
  }
  // **굵게** 만 지원하는 안전한 본문 출력 (HTML 태그는 글자로 표시)
  function richText(node, text) {
    String(text || "").split(/\*\*(.+?)\*\*/g).forEach(function (part, i) {
      if (part) node.append(i % 2 ? el("strong", {}, part) : part);
    });
    return node;
  }
  function safeSrc(src) { src = src || ""; if (/^\/?assets\//.test(src)) return (window.DPROAD_FILE_ROOT || "/") + src.replace(/^\//, ""); return /^(https?:\/\/|\/|data:image\/)/i.test(src) ? src : ""; }
  function safeColor(c) { return /^#[0-9a-f]{3,8}$/i.test(c || "") ? c : ""; }

  // 제품 이미지: cover(꽉 채움) / contain(배경색 위에 제품만) / 등록 전이면 "이미지 영역" 표시
  function imageNode(image, alt, lazy) {
    if (!image || !image.src) return el("span", { class: "no-image" }, T.noImage);
    return el("img", { src: safeSrc(image && image.src), alt: alt || "", class: image && image.fit === "contain" ? "img-contain" : "img-cover", loading: lazy ? "lazy" : null });
  }
  function imageStyle(image) { var bg = safeColor(image && image.bg); return bg ? "--thumb-bg:" + bg : null; }

  function showState(box, message, link) {
    box.replaceChildren(el("div", { class: "state-message", role: "status" }, [el("p", {}, message), link ? el("a", { class: "btn-outline", href: link.href }, link.text) : null]));
  }
  function loadError(box) { return function (err) { console.error(err); showState(box, T.loadError); refreshAos(); }; }
  function refreshAos() { if (window.DPROAD_refreshAos) window.DPROAD_refreshAos(); }
  function formatDate(iso, short) { return iso ? iso.slice(short ? 2 : 0, 10).replace(/-/g, ".") : ""; }

  // 화면에 들어올 때 한 번 실행
  function onView(node, callback, ratio) {
    if (!node) return;
    if (!("IntersectionObserver" in window)) { callback(); return; }
    var io = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) { io.disconnect(); callback(); }
    }, { rootMargin: "0px 0px -" + Math.round((ratio || 0.2) * 100) + "% 0px" });
    io.observe(node);
  }
  // 절반 이상 보일 때 한 번 실행 (화면보다 긴 요소는 화면의 절반을 채웠을 때)
  function onHalfView(node, callback) {
    if (!("IntersectionObserver" in window)) { callback(); return; }
    var io = new IntersectionObserver(function (entries) {
      var e = entries[0], view = e.rootBounds ? e.rootBounds.height : window.innerHeight;
      if (e.intersectionRatio >= 0.5 || e.intersectionRect.height >= view * 0.5) { io.disconnect(); callback(); }
    }, { threshold: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.8, 1] });
    io.observe(node);
  }
  // 화면에 보이는 동안에만 반복 실행
  function loopInView(node, step, delay) {
    var timer = null, visible = false;
    function run() { window.clearTimeout(timer); if (visible && !document.hidden) timer = window.setTimeout(function () { step(); run(); }, delay()); }
    new IntersectionObserver(function (e) { visible = e[0].isIntersecting; run(); }).observe(node);
    document.addEventListener("visibilitychange", run);
    return run;
  }

  /* -------------------------------------------------------
     GNB: 카테고리 이름과 그 아래 제품 종류를 등록된 데이터로 갱신
     (실패하면 layout.js 의 기본 메뉴 유지)
  ------------------------------------------------------- */
  function productUrl(p) { return T.base + "/product?id=" + encodeURIComponent(p.id); }

  function typeUrl(t) { return T.base + "/products?type=" + encodeURIComponent(t.key); }
  function typeOf(p) { return p.type || p.id; }

  function syncGnb() {
    Promise.all([DStore.categories(), DStore.types()]).then(function (r) {
      if (!r[0].length) return;
      $$("[data-gnb-category]").forEach(function (item) {
        var key = item.dataset.gnbCategory;
        var category = r[0].find(function (c) { return c.key === key; });
        if (!category) return;
        var rows = r[1].filter(function (t) { return t.category === key; });
        $(".gnb__link", item).textContent = category.name;
        $(".gnb__sub", item).hidden = !rows.length;
        $(".gnb__sub-list", item).replaceChildren.apply($(".gnb__sub-list", item), rows.map(function (t) {
          return el("li", {}, el("a", { class: "gnb__sub-link", href: typeUrl(t) }, el("span", {}, t.name)));
        }));
      });
      window.DPROAD_alignSubMenus();
    }).catch(function (err) { console.error(err); });
  }

  // 관리자가 추가한 게시판을 커뮤니티 메뉴의 공지사항 아래에 붙임
  function syncBoards() {
    DStore.boards().then(function (boards) {
      if (!boards.length) return;
      $$(".gnb__sub-link").forEach(function (link) {
        if (link.getAttribute("href") !== T.base + "/notice") return;
        Element.prototype.append.apply(link.closest("ul"), boards.map(function (b) {
          return el("li", {}, el("a", { class: "gnb__sub-link", href: boardUrl(b.id) }, el("span", {}, b.name)));
        }));
      });
      window.DPROAD_alignSubMenus();
    }).catch(function (err) { console.error(err); });
  }
  function boardUrl(id) { return T.base + "/notice?board=" + encodeURIComponent(id); }

  /* -------------------------------------------------------
     제품 목록 (썸네일을 누르면 다음 단계로 이동)
     /products                   전체 제품 — 카테고리별 대제목 아래에 제품 종류를 나열
     /products?category=towel    해당 카테고리의 제품 종류
     /products?type=sports-towel 해당 종류의 제품 → 누르면 상세페이지
  ------------------------------------------------------- */
  // cards: [{ name, href, image }]
  function thumbGrid(cards) {
    return el("ul", { class: "lineup-grid" }, cards.map(function (c) {
      return el("li", { "data-aos": "fade-up" }, el("a", { class: "lineup-card", href: c.href }, [
        el("span", { class: "lineup-card__thumb", style: imageStyle(c.image) }, imageNode(c.image, "", true)),
        el("span", { class: "lineup-card__name" }, c.name)
      ]));
    }));
  }

  function pageProducts() {
    var box = $("[data-product-list]");
    var typeKey = params.get("type"), key = params.get("category");
    Promise.all([DStore.categories(), DStore.types(), DStore.products()]).then(function (r) {
      var categories = r[0], types = r[1], products = r[2];
      function productsOf(t) { return products.filter(function (p) { return typeOf(p) === t.key; }); }
      function typeGrid(category) {
        return thumbGrid(types.filter(function (t) { return t.category === category.key; }).map(function (t) {
          var first = productsOf(t)[0];      // 종류의 대표 이미지 = 첫 번째 제품
          return { name: t.name, href: typeUrl(t), image: first && first.images[0] };
        }));
      }
      function byKey(rows, k) { return rows.find(function (row) { return row.key === k; }); }

      var type = typeKey ? byKey(types, typeKey) : null;
      var category = type ? byKey(categories, type.category) : key ? byKey(categories, key) : { name: T.all, intro: T.allIntro };
      if ((typeKey && !type) || !category) { showState(box, T.noCategory, { href: T.base + "/products", text: T.all }); return; }
      $("[data-category-name]").textContent = (type || category).name;
      $("[data-category-intro]").textContent = category.intro;
      document.title = (type || category).name + " | " + T.lineup + " | DPROAD";

      if (type) {
        var rows = productsOf(type);
        if (!rows.length) { showState(box, T.noProducts); return; }
        box.replaceChildren(thumbGrid(rows.map(function (p) { return { name: p.name, href: productUrl(p), image: p.images[0] }; })));
      } else if (key) box.replaceChildren(typeGrid(category));
      else box.replaceChildren.apply(box, categories.map(function (c) {
        return el("section", { class: "lineup-group", id: c.key }, [el("h2", { class: "lineup-group__title" }, c.name), typeGrid(c)]);
      }));
      refreshAos();
    }).catch(loadError(box));
  }

  /* -------------------------------------------------------
     제품 상세보기 (/product?id=cooling-towel)
  ------------------------------------------------------- */
  function pageProduct() {
    var root = $("[data-product]");
    DStore.product(params.get("id") || "").then(function (p) {
      if (!p) { showState(root, T.noProduct, { href: T.base + "/products", text: T.all }); return; }
      return DStore.categories().then(function (cats) {
        var category = cats.find(function (c) { return c.key === p.category; }) || { name: "", intro: "" };
        var inquiryUrl = T.base + "/inquiry?type=" + encodeURIComponent("견적 문의") + "&product=" + encodeURIComponent(p.name);
        document.title = p.name + " | " + category.name + " | DPROAD";
        $("[data-category-name]").textContent = category.name;
        $("[data-category-intro]").textContent = category.intro;

        var parts = [
          el("div", { class: "product-top" }, [
            buildGallery(p),
            el("div", { class: "product-info" }, [
              el("p", { class: "product-info__category" }, category.name),
              el("h2", { class: "product-info__name" }, p.name),
              p.summary ? el("p", { class: "product-info__summary" }, p.summary) : null,
              p.specs.length ? el("dl", { class: "product-specs" }, p.specs.map(function (s) { return el("div", {}, [el("dt", {}, s.label), el("dd", {}, s.value)]); })) : null,
              el("a", { class: "btn-fill product-info__cta", href: inquiryUrl }, [T.inquire, el("span", { "aria-hidden": "true" }, "→")])
            ])
          ])
        ];
        if (p.description) {
          parts.push(el("section", { class: "product-desc", "data-aos": "fade-up" }, [
            el("h2", { class: "product-desc__label" }, p.name), richText(el("div", { class: "product-desc__text rich-text" }), p.description)
          ]));
        }
        if (p.detail_blocks.length) {
          parts.push(el("div", { class: "product-blocks" }, p.detail_blocks.map(function (b, i) {
            if (b.type === "image" && !b.src) return el("div", { class: "product-blocks__empty" });   // 이미지 등록 전 빈 자리
            return b.type === "image"
              ? el("img", { src: safeSrc(b.src), alt: p.name + " " + T.detailImage + " " + (i + 1), loading: "lazy" })
              : richText(el("p", { class: "product-blocks__text rich-text" }), b.text);
          })));
        }
        if (p.guides.length) {
          parts.push(el("section", { class: "product-guide" }, [el("h2", { class: "product-guide__title" }, p.guide_title || T.info)].concat(p.guides.map(function (g) {
            return el("div", { class: "product-guide__group" }, [el("h3", {}, g.title), el("ul", {}, g.items.map(function (t) { return el("li", {}, t); }))]);
          }))));
        }
        parts.push(el("div", { class: "product-cta btn-center" }, el("a", { class: "btn-fill", href: inquiryUrl }, T.inquire)));
        root.replaceChildren.apply(root, parts);
        refreshAos();
      });
    }).catch(loadError(root));
  }

  // 대표 이미지 슬라이더: 2초 정지 + 0.6초 이동 (Figma), 2장 이상일 때만 동작
  function buildGallery(p) {
    var images = p.images.length ? p.images : [{}], count = images.length;
    var track = el("div", { class: "gallery__track" }, images.map(function (im, i) {
      return el("div", { class: "gallery__slide", style: imageStyle(im) }, imageNode(im, p.name + (count > 1 ? " " + (i + 1) : "")));
    }));
    var stage = el("div", { class: "gallery__stage thumb" }, track);
    var box = el("div", { class: "gallery" }, stage);
    if (count < 2) return box;

    var firstClone = track.children[0].cloneNode(true);
    firstClone.setAttribute("aria-hidden", "true");
    track.append(firstClone);
    var bars = images.map(function () { return el("span"); });
    var thumbs = images.map(function (im, i) {
      var b = el("button", { class: "gallery__thumb", type: "button", "aria-label": T.showImage.replace("{n}", i + 1) }, el("span", { class: "thumb", style: imageStyle(im) }, imageNode(im, "")));
      b.addEventListener("click", function () { go(i); });
      return b;
    });
    var prev = el("button", { class: "gallery__arrow gallery__arrow--prev", type: "button", "aria-label": T.prevImage });
    var next = el("button", { class: "gallery__arrow gallery__arrow--next", type: "button", "aria-label": T.nextImage });
    stage.append(prev, next, el("div", { class: "gallery__pages", "aria-hidden": "true" }, bars));
    box.append(el("div", { class: "gallery__thumbs" }, thumbs));

    var at = 0, paused = false;
    function place(animate) {
      track.style.transition = animate && !reducedMotion ? "transform 0.6s ease-in-out" : "none";
      track.style.transform = "translateX(" + -at * 100 + "%)";
      bars.concat(thumbs).forEach(function (n, i) { n.classList.toggle("is-active", i % count === at % count); });
    }
    function settle() { if (at === count) { at = 0; place(false); void track.offsetWidth; } }
    function go(i) {
      settle();
      if (i < 0) { at = count; place(false); void track.offsetWidth; i = count - 1; }
      at = i;
      place(true);
      restart();
    }
    prev.addEventListener("click", function () { go((at % count) - 1); });
    next.addEventListener("click", function () { go((at % count) + 1); });
    // 모바일 좌우 밀기
    var startX = null;
    stage.addEventListener("touchstart", function (e) { startX = e.touches[0].clientX; }, { passive: true });
    stage.addEventListener("touchend", function (e) {
      var dx = startX === null ? 0 : e.changedTouches[0].clientX - startX;
      startX = null;
      if (Math.abs(dx) > 40) go((at % count) + (dx < 0 ? 1 : -1));
    }, { passive: true });
    ["mouseenter", "focusin"].forEach(function (n) { box.addEventListener(n, function () { paused = true; }); });
    ["mouseleave", "focusout"].forEach(function (n) { box.addEventListener(n, function () { paused = false; }); });
    place(false);
    var restart = reducedMotion ? function () {} : loopInView(stage, function () { if (!paused) { settle(); at += 1; place(true); } }, function () { return 2600; });
    return box;
  }

  /* -------------------------------------------------------
     견적 및 문의 (/inquiry?type=견적 문의&product=쿨링 타올)
  ------------------------------------------------------- */
  function pageInquiry() {
    var form = $("[data-inquiry-form]");
    var select = $("[data-select]", form);
    var button = $(".select__button", select), list = $(".select__list", select), typeInput = $("[name=type]", form);
    var options = $$("li", list);
    var focusAt = -1;

    function setType(value) {
      typeInput.value = value;
      var chosen = options.find(function (o) { return o.dataset.value === value; });   // 접수 값은 한국어, 화면은 각 언어
      button.firstElementChild.textContent = chosen ? chosen.textContent : T.selectType;
      button.classList.toggle("is-empty", !value);
      options.forEach(function (o) { o.setAttribute("aria-selected", String(o.dataset.value === value)); });
      // 견적 문의일 때만 희망 제작 제품·제작수량 표시 (스토리보드 18p)
      $$("[data-quote-only]", form).forEach(function (f) { f.hidden = value !== "견적 문의"; });
      clearError(select.closest(".field"));
    }
    function openList(open) {
      list.hidden = !open;
      button.setAttribute("aria-expanded", String(open));
      if (open) moveFocus(Math.max(0, options.findIndex(function (o) { return o.dataset.value === typeInput.value; })));
      else button.removeAttribute("aria-activedescendant");
    }
    function moveFocus(i) {
      focusAt = (i + options.length) % options.length;
      options.forEach(function (o, n) { o.classList.toggle("is-focus", n === focusAt); });
      button.setAttribute("aria-activedescendant", options[focusAt].id);
    }
    button.addEventListener("click", function () { openList(list.hidden); });
    button.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        if (list.hidden) openList(true); else moveFocus(focusAt + (e.key === "ArrowDown" ? 1 : -1));
      } else if (!list.hidden && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault(); setType(options[focusAt].dataset.value); openList(false);
      } else if (e.key === "Escape" || e.key === "Tab") openList(false);
    });
    options.forEach(function (o) { o.addEventListener("click", function () { setType(o.dataset.value); openList(false); button.focus(); }); });
    document.addEventListener("click", function (e) { if (!select.contains(e.target)) openList(false); });

    var wanted = params.get("type");
    setType(options.some(function (o) { return o.dataset.value === wanted; }) ? wanted : "");
    if (params.get("product")) form.elements.product.value = params.get("product").slice(0, 200);

    // 첨부파일
    var file = form.elements.file, fileName = $(".file__name", form), fileClear = $(".file__clear", form);
    function showFile() {
      var f = file.files[0];
      fileName.textContent = f ? f.name : T.noFile;
      fileName.classList.toggle("is-set", !!f);
      fileClear.hidden = !f;
      clearError(file.closest(".field"));
      var wrong = !f ? "" : f.size > 50 * 1024 * 1024 ? T.fileSize : !/\.(ai|psd|pdf|png|jpe?g|webp|eps|tiff?|zip)$/i.test(f.name) ? T.fileType : "";
      if (wrong) { file.value = ""; showFile(); showError(file.closest(".field"), wrong); }
    }
    file.addEventListener("change", showFile);
    fileClear.addEventListener("click", function () { file.value = ""; showFile(); });

    // 개인정보 전문보기
    var modal = $("[data-privacy]");
    $("[data-privacy-open]").addEventListener("click", function () { modal.showModal(); });
    $("[data-privacy-close]").addEventListener("click", function () { modal.close(); });
    modal.addEventListener("click", function (e) { if (e.target === modal) modal.close(); });

    // 입력 확인
    function showError(field, message) {
      clearError(field);
      field.classList.add("has-error");
      $(".field__control", field).append(el("p", { class: "field__error", role: "alert" }, message));
    }
    function clearError(field) {
      field.classList.remove("has-error");
      var old = $(".field__error", field);
      if (old) old.remove();
    }
    form.addEventListener("input", function (e) { var f = e.target.closest(".field"); if (f) clearError(f); });

    function validate() {
      $$(".has-error", form).forEach(clearError);
      var v = function (n) { return form.elements[n].value.trim(); };
      var quote = v("type") === "견적 문의";
      var rules = [
        ["type", !v("type"), T.errType],
        ["product", quote && !v("product"), T.errProduct],
        ["name", !v("name"), T.errName],
        ["phone", !/^[0-9+()\-\s.]{7,30}$/.test(v("phone")), T.errPhone],
        ["email", !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v("email")), T.errEmail],
        ["quantity", quote && !v("quantity"), T.errQuantity],
        ["message", !v("message"), T.errMessage],
        ["agree", !form.elements.agree.checked, T.errAgree]
      ].filter(function (r) { return r[1]; });
      rules.forEach(function (r) { showError(form.elements[r[0]].closest(".field"), r[2]); });
      if (rules.length) (rules[0][0] === "type" ? button : form.elements[rules[0][0]]).focus();
      return !rules.length;
    }

    var submit = $("[type=submit]", form), message = $(".form-message", form);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      message.textContent = "";
      if (!validate()) return;
      var data = { agree: true, lang: LANG };
      ["type", "product", "name", "phone", "email", "quantity", "message", "website"].forEach(function (n) { data[n] = form.elements[n].value.trim(); });
      if (data.type !== "견적 문의") { data.product = ""; data.quantity = ""; }
      submit.disabled = true;
      var label = submit.textContent;
      submit.textContent = T.sending;
      DStore.submitInquiry(data, file.files[0]).then(function () {
        var done = $("[data-inquiry-done]");
        form.hidden = true;
        done.hidden = false;
        done.focus();
      }).catch(function (err) {
        // 서버 안내문은 한국어이므로 다른 언어에서는 준비된 문안으로 표시
        message.textContent = LANG === "ko" ? err.message : DStore.mode === "readonly" ? T.notReady : err.status === 429 ? T.tooMany : T.sendError;
      }).then(function () {
        submit.disabled = false;
        submit.textContent = label;
      });
    });
  }

  /* -------------------------------------------------------
     공지사항 목록 / 상세보기 / 메인페이지 최근 공지
  ------------------------------------------------------- */
  function noticeUrl(n) { return T.base + "/notice-view?id=" + encodeURIComponent(n.id); }

  // 공지사항 페이지를 추가 게시판에도 함께 사용: /notice?board=아이디 · /notice-view?board=아이디&id=글
  function findBoard(id) {
    $(".page-head__title").textContent = "\u00a0";                      // 게시판 이름을 불러오는 동안 "공지사항"이 보이지 않게
    var intro = $(".notice-board .head-title");
    if (intro) intro.hidden = true;
    return DStore.boards().then(function (boards) {
      var board = boards.find(function (b) { return b.id === id; });
      $(".page-head__title").textContent = board ? board.name : T.notice;
      if (board) document.title = board.name + " | DPROAD";
      return board;
    });
  }
  function pageBoard(id) {
    var grid = $("[data-notice-grid]");
    findBoard(id).then(function (board) {
      if (!board) { showState(grid, T.noNotice, { href: T.base + "/notice", text: T.notice }); return; }
      return DStore.posts(id).then(function (rows) {
        function url(p) { return T.base + "/notice-view?board=" + encodeURIComponent(id) + "&id=" + encodeURIComponent(p.id); }
        if (!rows.length) showState(grid, T.noNotices);
        else if (board.type === "gallery") grid.replaceWith(thumbGrid(rows.map(function (p) { return { name: p.title, href: url(p), image: p.images[0] }; })));
        else drawTiles(grid, rows, url);
        refreshAos();
      });
    }).catch(loadError(grid));
  }
  function pageBoardView(id) {
    var root = $("[data-notice]"), list = { href: boardUrl(id), text: T.list };
    Promise.all([findBoard(id), DStore.post(id, params.get("id") || "")]).then(function (r) {
      var p = r[1];
      if (!r[0] || !p) { showState(root, T.noNotice, r[0] ? list : { href: T.base + "/notice", text: T.list }); return; }
      document.title = p.title + " | " + r[0].name + " | DPROAD";
      drawView(root, { label: r[0].name, title: p.title, date: p.created_at, body: p.body, images: p.images }, list.href);
    }).catch(loadError(root));
  }
  function drawTiles(grid, rows, url) {
    grid.replaceChildren.apply(grid, rows.map(function (n) {
      return el("li", { "data-aos": "fade-up" }, el("a", { class: "notice-tile", href: url(n) }, [
        el("span", { class: "notice-tile__title" }, n.title),
        el("span", { class: "notice-tile__squares", "aria-hidden": "true" }, [0, 1, 2].map(function (i) { return el("i", { style: "--i:" + i }); }))
      ]));
    }));
  }
  function drawView(root, n, listUrl) {
    root.replaceChildren(
      el("p", { class: "notice-view__label" }, n.label),
      el("h2", { class: "notice-view__title" }, n.title),
      n.date ? el("time", { class: "notice-view__date", datetime: n.date }, formatDate(n.date)) : "",
      richText(el("div", { class: "notice-view__body rich-text" }), n.body),
      n.images && n.images.length ? el("div", { class: "notice-view__images" }, n.images.map(function (im) { return el("img", { src: safeSrc(im.src), alt: "", loading: "lazy" }); })) : "",
      el("div", { class: "notice-view__foot" }, el("a", { class: "btn-outline", href: listUrl }, T.list))
    );
  }

  function pageNotice() {
    if (params.get("board")) { pageBoard(params.get("board")); return; }
    var grid = $("[data-notice-grid]");
    DStore.notices().then(function (rows) {
      if (!rows.length) { showState(grid, T.noNotices); return; }
      drawTiles(grid, rows, noticeUrl);
      refreshAos();
    }).catch(loadError(grid));
  }

  function pageNoticeView() {
    if (params.get("board")) { pageBoardView(params.get("board")); return; }
    var root = $("[data-notice]");
    DStore.notice(params.get("id") || "").then(function (n) {
      if (!n) { showState(root, T.noNotice, { href: T.base + "/notice", text: T.list }); return; }
      document.title = n.title + " | " + T.notice + " | DPROAD";
      drawView(root, { label: n.label, title: n.title, date: n.posted_on, body: n.body }, T.base + "/notice");
    }).catch(loadError(root));
  }

  function homeNotices(list) {
    DStore.notices(3).then(function (rows) {
      if (!rows.length) return;
      list.replaceChildren.apply(list, rows.map(function (n) {
        return el("li", { class: "notice-card" }, el("a", { class: "notice-card__link", href: noticeUrl(n) }, [
          el("h3", { class: "notice-card__title" }, n.title),
          el("p", { class: "notice-card__excerpt" }, n.body.replace(/\*\*/g, "").replace(/\s+/g, " ").slice(0, 160)),
          n.posted_on ? el("time", { class: "notice-card__date", datetime: n.posted_on }, formatDate(n.posted_on, true)) : null
        ]));
      }));
      refreshAos();
    }).catch(function (err) { console.error(err); });     // 실패 시 HTML에 있는 기본 공지를 그대로 표시
  }

  /* -------------------------------------------------------
     전사지 소개 (/transfer-paper) — 특장점 아이콘
     아이콘을 이루는 사각형들이 가로 한 줄 → 제자리로 이동
  ------------------------------------------------------- */
  function pageTransferPaper() {
    $$(".feature-grid li").forEach(function (li) {
      var svg = $("svg", li), path = $("path", svg), cells = [], SIZE = 20, GAP = 6;
      path.getAttribute("d").replace(/M(\d+) (\d+)/g, function (_, x, y) { cells.push({ x: Number(x), y: Number(y) }); });
      // 칸이 좁은 모바일에서는 줄이 칸을 넘지 않도록 사각형을 작게 시작
      var unit = 100 / svg.getBoundingClientRect().width;
      var scale = Math.min(1, li.getBoundingClientRect().width * 0.88 * unit / (cells.length * (SIZE + GAP)));
      var step = (SIZE + GAP) * scale, left = 50 - (step * cells.length - GAP * scale) / 2;
      cells.forEach(function (c, i) {
        var rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
        rect.setAttribute("x", c.x); rect.setAttribute("y", c.y);
        rect.setAttribute("width", SIZE); rect.setAttribute("height", SIZE);
        rect.style.setProperty("--i", i);
        rect.style.setProperty("--from", "translate(" + (left + step * i - c.x * scale) + "px, " + (50 - SIZE * scale / 2 - c.y * scale) + "px) scale(" + scale + ")");
        svg.append(rect);
      });
      path.remove();
      onHalfView(li, function () { li.classList.add("is-play"); });
    });
  }

  /* -------------------------------------------------------
     기업 경쟁력 (/competitiveness#production | #goods | #business)
  ------------------------------------------------------- */
  function pageCompetitiveness() {
    // 01·02·03 모두 이미지가 화면에 충분히 들어왔을 때 같은 방식으로 펼쳐짐
    $$(".reveal").forEach(function (n) { onHalfView(n.parentElement, function () { n.classList.add("is-in"); }); });

    var tabs = $$(".tabs__button");
    function select(id, focus) {
      if (!tabs.some(function (t) { return t.dataset.tab === id; })) id = tabs[0].dataset.tab;
      tabs.forEach(function (t) {
        var on = t.dataset.tab === id;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
        $("#panel-" + t.dataset.tab).hidden = !on;
        if (on && focus) t.focus();
      });
      refreshAos();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { select(t.dataset.tab); history.replaceState(null, "", "#" + t.dataset.tab); });
      t.addEventListener("keydown", function (e) {
        var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (d) { e.preventDefault(); select(tabs[(i + d + tabs.length) % tabs.length].dataset.tab, true); }
      });
    });
    var fromHash = location.hash.slice(1);
    select(fromHash);
    if (tabs.some(function (t) { return t.dataset.tab === fromHash; })) $(".tabs").scrollIntoView();

    [".materials", ".goods-intro", ".certs", ".world-map"].forEach(function (s) { onView($(s), function () { $(s).classList.add("is-play"); }, 0.3); });
    initReel($(".reel"));
    initCarousel($(".goods-carousel"));
    initSteps($(".steps"));
  }

  // STEP 01 → 02 → 03 → 04 순서대로 활성, 04 에서 잠시 머문 뒤 반복
  function initSteps(list) {
    var steps = $$(".step", list), at = 0;
    if (reducedMotion) return;                 // HTML 기본 상태(04 활성) 유지
    function show() { steps.forEach(function (s, i) { s.classList.toggle("step--now", i === at); }); }
    show();
    loopInView(list, function () { at = (at + 1) % steps.length; show(); }, function () { return at === steps.length - 1 ? 2600 : 1100; });
  }

  // 제작 품목 롤링: 0.6초 정지 + 0.4초 회전 (Figma)
  function initReel(reel) {
    var items = $$("span", reel), at = 0;
    if (reducedMotion) return;
    var wrap = el("div");
    wrap.append.apply(wrap, items);
    wrap.append(items[0].cloneNode(true));
    reel.append(wrap);
    loopInView(reel, function () {
      if (at === items.length) { at = 0; wrap.style.transition = "none"; wrap.style.transform = "none"; void wrap.offsetWidth; }
      at += 1;
      wrap.style.transition = "transform 0.4s cubic-bezier(0.45, 1.45, 0.8, 1)";
      wrap.style.transform = "translateY(" + -at * 43 + "px)";
    }, function () { return 1000; });
  }

  // 제품 캐러셀: 1.5초 정지 + 1초 이동 (Figma "시안 B")
  function initCarousel(box) {
    var track = $(".goods-carousel__track", box);
    var base = $$("li", track), count = base.length, at = count;
    for (var c = 0; c < 2; c++) base.forEach(function (li) { var n = li.cloneNode(true); n.setAttribute("aria-hidden", "true"); track.append(n); });
    var all = $$("li", track);
    function place() {
      track.style.setProperty("--at", at);
      all.forEach(function (li, i) { li.classList.toggle("is-active", i === at); });
    }
    place();
    if (reducedMotion) return;
    loopInView(box, function () {
      if (at === count * 2) { box.classList.remove("is-ready"); at = count; place(); void box.offsetWidth; }
      box.classList.add("is-ready");
      at += 1;
      place();
    }, function () { return 2500; });
  }

  /* -------------------------------------------------------
     기업 소개 (/about)
  ------------------------------------------------------- */
  function pageAbout() {
    var history = $(".history__list");
    var timeline = initHistory($(".history"));
    // 연혁: 관리자 페이지에 등록된 내용으로 표시 (불러오지 못하면 HTML에 있는 기본 연혁 유지)
    DStore.history().then(function (rows) {
      if (!rows.length) return;
      history.replaceChildren.apply(history, rows.map(function (h, i) {
        return el("li", { style: "--i:" + i }, [
          el("h3", { class: "history__year" }, String(h.year)), el("i", { class: "tl-dot" }), el("i", { class: "tl-line" }),
          el("ul", { class: "history__items" }, h.items.map(function (text, j) { return el("li", { style: "--j:" + j }, text); }))
        ]);
      }));
      timeline.refresh();
    }).catch(function (err) { console.error(err); });
    var closing = $(".closing");
    onView(closing, function () { closing.classList.add("is-play"); }, 0.4);
    var we = $(".we-are");
    if (!reducedMotion) {
      var shuffle = makeShuffle(we);
      onView(we, shuffle, 0.3);
      we.addEventListener("mouseenter", shuffle);
    }
  }

  /* 연혁: 영역 상단이 화면 상단에 닿으면 고정 → 스크롤(휠·스와이프·방향키) 한 번에 한 연도씩 이동
     - 현재 연도는 항상 스크롤 위치로 결정 → 스크롤바를 끌어도 어긋나지 않음
     - 모션 감소 설정이거나 화면이 낮아 한 연도가 다 안 들어가면 고정하지 않고 기존처럼 순차 활성 */
  function initHistory(section) {
    var pin = $(".history__pin", section), frame = $(".history__window", section), list = $(".history__list", section);
    var LOCK = 750;                              // 한 단계 이동 후 다음 입력을 받기까지(ms)
    var items = [], at = -1, stepPx = 0, pinned = false, size = "";
    var lockedUntil = 0, lastWheel = 0, lastDelta = 0, lastInput = 0, lastY = window.pageYOffset;
    var hold = null, idle = null;                // 관성으로 들어오는 동안 머무를 연도

    // 들어온 스크롤의 관성이 남아 있어도 첫(마지막) 연도를 유지하고, 멈추면 그 위치에 맞춤
    function enter(index) { lock(); hold = index; jump(start() + stepPx * index); waitIdle(); }
    function waitIdle() {
      window.clearTimeout(idle);
      idle = window.setTimeout(settle, 140);
    }
    function settle() {
      window.clearTimeout(idle);
      if (hold === null) return;
      var index = hold;
      hold = null;
      if (engaged()) jump(start() + stepPx * index);
    }

    function start() { return Math.round(section.getBoundingClientRect().top + window.pageYOffset); }
    function end() { return start() + stepPx * (items.length - 1); }
    function engaged() { var y = window.pageYOffset, s = start(); return pinned && y >= s - 1 && y <= s + stepPx * (items.length - 1) + 1; }
    function busy() { return document.body.classList.contains("is-menu-open"); }
    function jump(y) { window.scrollTo({ top: y, behavior: "instant" }); lastY = y; sync(); }
    function lock() { lockedUntil = Date.now() + LOCK; }

    function show(next) {
      at = next;
      items.forEach(function (li, i) {
        li.classList.toggle("is-on", i <= at);
        li.classList.toggle("is-passed", i < at);
      });
      // 활성 연도가 창의 30% 높이에 오도록 목록을 올림 (처음과 끝에서는 멈춤)
      var li = items[at], room = frame.clientHeight, max = Math.max(0, list.offsetHeight - room);
      var anchor = Math.max(0, Math.min(room * 0.3, room - contentHeight(li) - 80));      // 80: 아래쪽 흐림 처리 높이
      var shift = Math.min(max, Math.max(0, li.offsetTop - anchor));
      list.style.setProperty("--shift", Math.round(shift));
      frame.classList.toggle("is-moved", shift > 0);
      frame.classList.toggle("is-end", shift > 0 && shift >= max);
    }
    function contentHeight(li) { return li.offsetHeight - parseFloat(getComputedStyle(li).paddingBottom); }

    function sync() {
      if (!pinned) return;
      var y = window.pageYOffset - start();
      if (y >= -1) list.classList.add("is-play");      // 영역 상단이 화면 상단에 닿은 순간부터 재생
      var next = Math.max(0, Math.min(items.length - 1, Math.round(y / stepPx)));
      if (hold !== null) next = hold;
      if (next !== at) show(next);
    }

    function refresh() {
      var keep = engaged() ? at : -1;
      items = $$(".history__list > li", section);
      at = -1;
      section.classList.add("is-pinned");
      var tallest = Math.max.apply(null, items.map(contentHeight));
      pinned = !reducedMotion && tallest <= frame.clientHeight;
      section.classList.toggle("is-pinned", pinned);
      size = window.innerWidth + "x" + pin.offsetHeight;
      if (pinned) {
        stepPx = Math.round(pin.offsetHeight * 0.5);
        section.style.setProperty("--history-height", pin.offsetHeight + stepPx * (items.length - 1) + "px");
        if (keep >= 0) jump(start() + stepPx * Math.min(keep, items.length - 1));
        sync();
      } else {
        items.forEach(function (li) { li.classList.add("is-on", "is-passed"); });
      }
      refreshAos();
    }

    // 한 단계 이동. 더 갈 단계가 없으면 false → 브라우저 기본 스크롤로 영역을 빠져나감
    function move(dir) {
      var next = at + dir;
      if (next < 0 || next >= items.length) return false;
      lock();
      jump(start() + stepPx * next);
      return true;
    }

    window.addEventListener("wheel", function (e) {
      if (!pinned || e.ctrlKey || busy() || !e.deltaY) return;
      var now = Date.now(), gap = now - lastWheel, dir = e.deltaY > 0 ? 1 : -1;
      var delta = Math.abs(e.deltaY) * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? window.innerHeight : 1);
      var isTail = gap < 120 && delta < Math.max(4, lastDelta);      // 트랙패드 관성(점점 작아지는 값)은 새 스크롤로 치지 않음
      lastWheel = lastInput = now;
      lastDelta = delta;
      var y = window.pageYOffset, s = start(), f = end();
      if (engaged()) {
        if (now < lockedUntil || isTail) { e.preventDefault(); return; }
        if (move(dir)) e.preventDefault();
        return;
      }
      // 이번 스크롤로 영역에 닿으면 정확히 상단(아래에서 올라올 땐 마지막 연도)에 맞춰 고정
      if (dir > 0 && y < s && y + delta >= s) { e.preventDefault(); lock(); jump(s); }
      else if (dir < 0 && y > f && y - delta <= f) { e.preventDefault(); lock(); jump(f); }
    }, { passive: false });

    window.addEventListener("scroll", function () {
      if (!pinned) return;
      var y = window.pageYOffset, s = start(), f = end(), prev = lastY;
      lastY = y;
      // 빠르게 스크롤해 지나친 경우에도 첫(마지막) 연도에서 멈춤
      if (Date.now() - lastInput < 1200) {
        if (prev < s - 1 && y > s + 1) { enter(0); return; }
        if (prev > f + 1 && y < f - 1) { enter(items.length - 1); return; }
      }
      if (hold !== null) waitIdle();
      sync();
    }, { passive: true });

    // 터치: 스와이프 한 번에 한 단계
    var touchY = null, handled = false;
    window.addEventListener("touchstart", function (e) {
      settle();
      touchY = e.touches.length === 1 ? e.touches[0].clientY : null;
      handled = false;
    }, { passive: true });
    window.addEventListener("touchmove", function (e) {
      if (!pinned || touchY === null) return;
      lastInput = Date.now();
      if (busy() || !engaged() || !e.cancelable) return;
      var moved = touchY - e.touches[0].clientY, dir = moved > 0 ? 1 : -1;
      if (!handled && (at + dir < 0 || at + dir >= items.length) && Date.now() >= lockedUntil) return;
      e.preventDefault();
      if (!handled && Math.abs(moved) > 30 && Date.now() >= lockedUntil) { handled = true; move(dir); }
    }, { passive: false });

    // 버튼·링크 클릭(TOP 등)으로 이동할 때는 연혁에서 멈추지 않음
    window.addEventListener("pointerdown", function () { lastInput = 0; }, { passive: true });

    window.addEventListener("keydown", function (e) {
      if (!engaged() || busy() || e.ctrlKey || e.metaKey || e.altKey || /^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) && e.key === " ") return;
      var dir = e.key === "ArrowDown" || e.key === "PageDown" || e.key === " " && !e.shiftKey ? 1 : e.key === "ArrowUp" || e.key === "PageUp" || e.key === " " ? -1 : 0;
      if (!dir) return;
      if (Date.now() < lockedUntil || move(dir)) e.preventDefault();
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth + "x" + pin.offsetHeight !== size || !pinned) refresh();
    });

    refresh();
    window.addEventListener("load", refresh);
    // 고정하지 않는 환경: 화면에 들어오면 위에서부터 순차 활성
    onView(list, function () { if (!pinned) list.classList.add("is-play"); }, 0.4);
    return { refresh: refresh };
  }

  // WE ARE DPROAD: 0.07초마다 글자가 바뀌며 앞에서부터 하나씩 확정 (Figma S1~S13)
  function makeShuffle(node) {
    var letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ", chars = [], timer = null;
    node.setAttribute("aria-label", node.textContent.trim());
    (function split(parent) {
      Array.prototype.slice.call(parent.childNodes).forEach(function (n) {
        if (n.nodeType === 1) { split(n); return; }
        var frag = document.createDocumentFragment();
        n.nodeValue.replace(/\s+/g, " ").split("").forEach(function (ch) {
          if (ch === " ") { frag.append(" "); return; }
          var s = el("span", { class: "slot-char", "aria-hidden": "true" }, ch);
          chars.push({ el: s, final: ch });
          frag.append(s);
        });
        parent.replaceChild(frag, n);
      });
    })(node);
    return function () {
      if (timer) return;
      var tick = 0;
      chars.forEach(function (c) { c.el.style.width = c.el.getBoundingClientRect().width + "px"; });
      timer = window.setInterval(function () {
        tick += 1;
        chars.forEach(function (c, i) { c.el.textContent = tick > 3 + i ? c.final : letters.charAt(Math.floor(Math.random() * 26)); });
        if (tick > 3 + chars.length) {
          window.clearInterval(timer);
          timer = null;
          chars.forEach(function (c) { c.el.style.width = ""; });
        }
      }, 70);
    };
  }

  var pages = {
    products: pageProducts, product: pageProduct, inquiry: pageInquiry, notice: pageNotice,
    "notice-view": pageNoticeView, competitiveness: pageCompetitiveness, transfer: pageTransferPaper, about: pageAbout
  };
  syncGnb(); syncBoards();
  var page = pages[document.body.dataset.page];
  if (page) page();
  var home = $("[data-home-notices]");
  if (home) homeNotices(home);
})();
