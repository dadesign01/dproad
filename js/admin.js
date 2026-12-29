/* =========================================================
   DPROAD — admin.js (관리자 페이지)
   #dashboard 대시보드 · #boards 게시판 · #inquiries 문의 · #products 제품 · #notices 공지 · #history 연혁 · #categories 카테고리 문구 · #settings 설정
   ========================================================= */
(function () {
  "use strict";

  var api = DStore.admin;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var view = $("#view");

  /* ---------- 공통 도구 ---------- */
  function el(tag, props, children) {
    var n = document.createElement(tag);
    Object.keys(props || {}).forEach(function (k) {
      var v = props[k];
      if (v === null || v === undefined || v === false) return;
      if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), v);
      else if (k === "value" || k === "checked" || k === "disabled") n[k] = v;
      else n.setAttribute(k, v === true ? "" : v);
    });
    [].concat(children || []).forEach(function (c) { if (c !== null && c !== undefined && c !== false) n.append(c); });
    return n;
  }
  function button(text, onclick, cls) { return el("button", { type: "button", class: "btn " + (cls || ""), onclick: onclick }, text); }
  function field(label, input, hint, wide) { return el("label", { class: "f" + (wide ? " wide" : "") }, [label, hint ? el("small", {}, hint) : null, input]); }
  function pageTop(title, actions) { return el("div", { class: "page-top" }, [el("h1", {}, title), el("div", { class: "page-top__actions" }, actions)]); }
  function show() { view.replaceChildren.apply(view, Array.prototype.slice.call(arguments).filter(Boolean)); window.scrollTo(0, 0); }
  function clone(v) { return JSON.parse(JSON.stringify(v)); }
  function dateTime(iso) { return new Date(iso).toLocaleString("ko-KR", { dateStyle: "medium", timeStyle: "short" }); }

  var toastTimer = null;
  function toast(text) {
    var t = $("#toast");
    t.textContent = text;
    t.classList.add("is-on");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { t.classList.remove("is-on"); }, 3200);
  }
  // 버튼을 잠그고 작업 실행, 실패하면 오류 문구 표시
  function run(btn, errorBox, work) {
    btn.disabled = true;
    if (errorBox) errorBox.textContent = "";
    return Promise.resolve().then(work).catch(function (err) {
      console.error(err);
      if (errorBox) errorBox.textContent = err.message; else toast(err.message);
    }).then(function () { btn.disabled = false; });
  }
  function thumb(image, cls) {
    var box = el("span", { class: cls }, image && image.src ? el("img", { src: image.src, alt: "", class: image.fit === "contain" ? "contain" : null }) : null);
    if (image && image.bg) box.style.background = image.bg;
    return box;
  }
  // 이미지 파일 선택창 → 업로드된 주소 목록
  function pickImages(multiple, done) {
    var input = el("input", { type: "file", accept: "image/png,image/jpeg,image/webp,image/gif", multiple: multiple });
    input.addEventListener("change", function () {
      var files = Array.prototype.slice.call(input.files);
      if (!files.length) return;
      toast("이미지를 올리는 중입니다...");
      files.reduce(function (chain, f) {
        return chain.then(function (list) { return api.uploadImage(f).then(function (src) { return list.concat(src); }); });
      }, Promise.resolve([])).then(function (list) { done(list); toast("이미지를 추가했습니다."); }).catch(function (e) { toast(e.message); });
    });
    input.click();
  }
  // 순서 변경·삭제 버튼 (배열을 직접 바꾸고 다시 그림)
  function tools(list, i, redraw) {
    function move(d) { return function () { list.splice(i + d, 0, list.splice(i, 1)[0]); redraw(); }; }
    return el("div", { class: "item__tools" }, [
      el("button", { type: "button", class: "icon-btn", "aria-label": "위로", disabled: i === 0, onclick: move(-1) }, "↑"),
      el("button", { type: "button", class: "icon-btn", "aria-label": "아래로", disabled: i === list.length - 1, onclick: move(1) }, "↓"),
      el("button", { type: "button", class: "icon-btn", "aria-label": "삭제", onclick: function () { list.splice(i, 1); redraw(); } }, "✕")
    ]);
  }
  function editableList(list, renderItem) {
    var box = el("div", { class: "items" });
    function draw() { box.replaceChildren.apply(box, list.map(function (item, i) { return el("div", { class: "item" }, [].concat(renderItem(item, draw), tools(list, i, draw))); })); }
    draw();
    return { node: box, draw: draw };
  }
  function bind(obj, key, attrs, tag) {
    return el(tag || "input", Object.assign({ value: obj[key] || "", oninput: function (e) { obj[key] = e.target.value; } }, attrs));
  }

  /* ---------- 언어별 입력 (한국어 = 기본값, 일본어·영어 = i18n 에 저장) ---------- */
  var LANGS = { ko: "한국어", ja: "일본어", en: "영어" };
  var LANG_PATH = { ko: "", ja: "/jp", en: "/en" };
  function prepareI18n(row, blank) {
    row.i18n = row.i18n || {};
    ["ja", "en"].forEach(function (l) { row.i18n[l] = Object.assign(clone(blank), row.i18n[l]); });
    return row;
  }
  // 언어 탭: 탭을 누르면 draw(언어) 로 해당 언어의 입력칸을 그림
  function langTabs(draw) {
    var body = el("div");
    var tabs = el("div", { class: "filters lang-tabs", role: "group", "aria-label": "입력할 언어" }, Object.keys(LANGS).map(function (l) {
      return el("button", { type: "button", "data-lang": l, onclick: function () { select(l); } }, LANGS[l]);
    }));
    function select(l) {
      Array.prototype.forEach.call(tabs.children, function (b) { b.setAttribute("aria-pressed", String(b.dataset.lang === l)); });
      body.replaceChildren.apply(body, [].concat(draw(l)).filter(Boolean));
    }
    select("ko");
    return { nodes: [tabs, body], select: select };
  }
  function langHint() { return el("p", { class: "banner" }, "비워둔 항목은 홈페이지에 한국어 내용이 대신 표시됩니다."); }
  function viewLinks(path) {
    return el("span", { class: "inline" }, ["페이지 보기"].concat(Object.keys(LANGS).map(function (l) { return el("a", { class: "btn btn--small", href: LANG_PATH[l] + path, target: "_blank" }, LANGS[l]); })));
  }
  function untranslated(row, key) {
    var none = ["ja", "en"].filter(function (l) { return !(row.i18n && row.i18n[l] && String(row.i18n[l][key] || "").trim()); });
    return none.length ? el("span", { class: "tag" }, none.map(function (l) { return LANGS[l]; }).join("·") + " 미입력") : null;
  }

  /* -------------------------------------------------------
     문의 관리
  ------------------------------------------------------- */
  var STATUS = { "new": "신규", replied: "답변 완료", closed: "종료" };
  function statusTag(q) { return el("span", { class: "tag tag--" + q.status }, STATUS[q.status]); }

  function updateBadge(rows) {
    var n = rows.filter(function (q) { return q.status === "new"; }).length, badge = $("#newCount");
    badge.textContent = n;
    badge.hidden = !n;
  }

  function viewInquiries(id) {
    return api.inquiries().then(function (rows) {
      updateBadge(rows);
      if (id === "new") return DStore.products(null, true).then(inquiryForm);
      if (id) {
        var one = rows.find(function (q) { return q.id === id; });
        if (one) { inquiryDetail(one); return; }
      }
      var filter = "all", list = el("div", { class: "rows" });
      var filters = el("div", { class: "filters" }, [["all", "전체"], ["new", "신규"], ["replied", "답변 완료"], ["closed", "종료"]].map(function (f) {
        return el("button", { type: "button", "data-f": f[0], onclick: function () { filter = f[0]; draw(); } }, f[1] + " " + rows.filter(function (q) { return f[0] === "all" || q.status === f[0]; }).length);
      }));
      function draw() {
        Array.prototype.forEach.call(filters.children, function (b) { b.setAttribute("aria-pressed", String(b.dataset.f === filter)); });
        var items = rows.filter(function (q) { return filter === "all" || q.status === filter; });
        list.replaceChildren.apply(list, items.length ? items.map(function (q) {
          return el("button", { type: "button", class: "row", onclick: function () { location.hash = "inquiries/" + q.id; } }, [
            el("span", { class: "row__text" }, [el("b", {}, q.name + " · " + q.type + (q.product ? " · " + q.product : "")), el("span", {}, q.message)]),
            el("span", { class: "row__side" }, [el("small", {}, dateTime(q.created_at)), q.lang && q.lang !== "ko" ? el("span", { class: "tag" }, LANGS[q.lang]) : null, statusTag(q)])
          ]);
        }) : [el("p", { class: "empty" }, "접수된 문의가 없습니다.")]);
      }
      draw();
      show(pageTop("견적 및 문의", [el("a", { class: "btn btn--main", href: "#inquiries/new" }, "문의 등록")]), filters, list);
    });
  }

  // 전화·방문·메일로 받은 문의 직접 등록
  var INQUIRY_TYPES = ["견적 문의", "전사지", "잉크", "코팅제", "기타"];      // 홈페이지 문의 유형과 동일
  function selectBox(obj, key, options, onchange) {
    var s = el("select", { onchange: function (e) { obj[key] = e.target.value; if (onchange) onchange(); } }, options.map(function (o) { return el("option", { value: o[0] }, o[1]); }));
    s.value = obj[key];
    return s;
  }
  function inquiryForm(products) {
    var q = { type: INQUIRY_TYPES[0], product: "", quantity: "", name: "", phone: "", email: "", message: "", lang: "ko", status: "new" };
    var error = el("p", { class: "error", role: "alert" });
    var submit = el("button", { type: "submit", class: "btn btn--main" }, "등록하기");
    var product = field("희망 제작 제품", bind(q, "product", { maxlength: 200, list: "productNames" }), "목록에서 고르거나 직접 입력");
    var quantity = field("제작수량", bind(q, "quantity", { maxlength: 100, placeholder: "예: 300장" }));
    function sync() { product.hidden = quantity.hidden = q.type !== "견적 문의"; }
    var entries = function (map) { return Object.keys(map).map(function (k) { return [k, map[k]]; }); };
    var type = selectBox(q, "type", INQUIRY_TYPES.map(function (t) { return [t, t]; }), sync);
    sync();
    show(el("form", { novalidate: true, onsubmit: function (e) {
      e.preventDefault();
      run(submit, error, function () {
        var row = {};
        Object.keys(q).forEach(function (k) { row[k] = q[k].trim(); });
        if (row.type !== "견적 문의") { row.product = ""; row.quantity = ""; }
        if (!row.name) throw new Error("성함을 입력해주세요.");
        if (!row.phone && !row.email) throw new Error("연락처나 이메일 중 하나는 입력해주세요.");
        if (row.phone && !/^[0-9+()\-\s.]{7,30}$/.test(row.phone)) throw new Error("연락처를 확인해주세요.");
        if (row.email && !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(row.email)) throw new Error("이메일 주소를 확인해주세요.");
        if (!row.message) throw new Error("문의내용을 입력해주세요.");
        return api.addInquiry(row).then(function (saved) { toast("문의를 등록했습니다."); location.hash = "inquiries/" + saved.id; });
      });
    } }, [
      pageTop("문의 등록", [el("a", { class: "btn", href: "#inquiries" }, "목록")]),
      el("section", { class: "card" }, [
        el("h2", {}, "문의 정보"), el("p", {}, "전화·방문·메일로 받은 문의를 직접 등록합니다. 알림 메일은 발송되지 않습니다."),
        el("div", { class: "grid" }, [
          field("문의 유형", type), field("처리 상태", selectBox(q, "status", entries(STATUS))),
          product, quantity,
          field("성함 / 업체명", bind(q, "name", { maxlength: 50 })),
          field("연락처", bind(q, "phone", { type: "tel", maxlength: 30, placeholder: "010-0000-0000" })),
          field("이메일", bind(q, "email", { type: "email", maxlength: 200 }), "입력하면 이 화면에서 답장할 수 있습니다."),
          field("문의 언어", selectBox(q, "lang", entries(LANGS)), "답장 기본 문구에 사용"),
          field("문의내용", bind(q, "message", { maxlength: 5000, style: "min-height:200px" }, "textarea"), null, true)
        ]),
        el("datalist", { id: "productNames" }, products.map(function (p) { return el("option", { value: p.name }); }))
      ]),
      el("div", { class: "save-bar" }, [submit, error])
    ]));
  }

  function inquiryDetail(q) {
    var info = [["접수일", dateTime(q.created_at)], ["작성 언어", LANGS[q.lang || "ko"]], ["문의 유형", q.type], ["희망 제작 제품", q.product], ["제작수량", q.quantity], ["성함", q.name], ["연락처", q.phone], ["이메일", q.email], ["문의내용", q.message], ["메일 알림", q.notified_at ? dateTime(q.notified_at) + " 발송 완료" : q.mail_error ? "발송 실패: " + q.mail_error : ""]].filter(function (r) { return r[1]; });
    var dl = el("dl", { class: "info" });
    info.forEach(function (r) { dl.append(el("dt", {}, r[0]), el("dd", {}, r[1])); });
    if (q.attachment_path) {
      dl.append(el("dt", {}, "첨부파일"), el("dd", {}, button(q.attachment_name + " 내려받기", function (e) {
        run(e.target, null, function () { return api.attachmentUrl(q).then(function (url) { el("a", { href: url, download: q.attachment_name }).click(); }); });
      }, "btn--small")));
    }

    var status = el("select", { "aria-label": "처리 상태", onchange: function (e) {
      api.setInquiryStatus(q.id, e.target.value).then(function () { toast("상태를 변경했습니다."); return api.inquiries().then(updateBadge); }).catch(function (err) { toast(err.message); });
    } }, Object.keys(STATUS).map(function (k) { return el("option", { value: k }, STATUS[k]); }));
    status.value = q.status;

    // 문의가 작성된 언어로 답장 기본 문구를 채움
    var draft = {
      ko: ["[디피로드] 문의하신 내용에 답변드립니다.", "안녕하세요. " + q.name + "님, 디피로드입니다.\n\n\n\n감사합니다."],
      ja: ["[DPROAD] お問い合わせへのご返信", q.name + " 様\n\nお問い合わせいただきありがとうございます。DPROADです。\n\n\n\nよろしくお願いいたします。"],
      en: ["[DPROAD] Reply to your inquiry", "Dear " + q.name + ",\n\nThank you for contacting DPROAD.\n\n\n\nBest regards,\nDPROAD"]
    }[q.lang || "ko"];
    var subject = el("input", { value: draft[0], maxlength: 200 });
    var body = el("textarea", { maxlength: 10000, value: draft[1] });
    var error = el("p", { class: "error", role: "alert" });
    var form = el("form", { class: "card", hidden: true, onsubmit: function (e) {
      e.preventDefault();
      var btn = $("[type=submit]", form);
      run(btn, error, function () {
        if (!subject.value.trim() || !body.value.trim()) throw new Error("제목과 내용을 입력해주세요.");
        return api.sendReply(q, subject.value.trim(), body.value.trim()).then(function (r) {
          toast(r.warning || (r.preview ? "미리보기: 답장을 기록했습니다. (실제 메일은 보내지 않음)" : q.email + " 으로 답장을 보냈습니다."));
          return viewInquiries(q.id);
        });
      });
    } }, [
      el("h2", {}, "답장 쓰기"), el("p", {}, "받는 사람: " + q.name + " <" + q.email + ">"),
      el("div", { class: "grid" }, [field("제목", subject, null, true), field("내용", body, "문의 원문은 메일 아래에 자동으로 붙습니다.", true)]),
      el("div", { class: "add-row" }, [el("button", { type: "submit", class: "btn btn--main" }, "답장 보내기"), button("취소", function () { form.hidden = true; }), error])
    ]);

    var replies = (q.replies || []).slice().sort(function (a, b) { return a.created_at < b.created_at ? -1 : 1; });
    show(
      pageTop(q.name + "님의 문의", [button("목록", function () { location.hash = "inquiries"; }), q.email ? button("답장", function () { form.hidden = false; form.scrollIntoView({ block: "center" }); body.focus(); }, "btn--main") : null]),
      q.email ? null : el("p", { class: "banner" }, "이메일이 없는 문의라 답장 메일을 보낼 수 없습니다. 전화로 답변한 뒤 처리 상태를 바꿔주세요."),
      q.mail_error ? el("p", { class: "banner" }, "이 문의는 저장됐지만 알림 메일은 발송되지 않았습니다. 아래 메일 알림 항목에서 이유를 확인해주세요.") : null,
      el("section", { class: "card" }, [el("h2", {}, "문의 정보"), dl, el("div", { class: "grid" }, field("처리 상태", status))]),
      replies.length ? el("section", { class: "card" }, [el("h2", {}, "보낸 답장")].concat(replies.map(function (r) {
        return el("div", { class: "reply" }, [el("b", {}, r.subject), el("span", {}, dateTime(r.created_at) + " · " + r.sent_to), el("p", {}, r.body)]);
      }))) : null,
      form,
      el("div", { class: "add-row" }, button("문의 삭제", function (e) {
        if (!window.confirm(q.name + "님의 문의를 삭제할까요? 되돌릴 수 없습니다.")) return;
        run(e.target, null, function () { return api.deleteInquiry(q.id).then(function () { toast("삭제했습니다."); location.hash = "inquiries"; }); });
      }, "btn--danger"))
    );
  }

  /* -------------------------------------------------------
     제품 관리
  ------------------------------------------------------- */
  var productCategory = "";      // 목록에서 마지막으로 고른 카테고리
  function viewProducts(id) {
    return Promise.all([DStore.categories(), DStore.products(null, true), DStore.types()]).then(function (r) {
      var cats = r[0], rows = r[1], types = r[2];
      if (id) {
        var one = rows.find(function (p) { return p.id === id; });
        if (id === "new" || one) { productForm(cats, types, rows, one); return; }
      }
      if (!cats.length) { show(pageTop("제품 관리"), importBox()); return; }
      if (!cats.some(function (c) { return c.key === productCategory; })) productCategory = cats[0].key;
      var filters = el("div", { class: "filters", role: "group", "aria-label": "카테고리" }, cats.map(function (c) {
        return el("button", { type: "button", "aria-pressed": String(c.key === productCategory), onclick: function () { productCategory = c.key; viewProducts(); } },
          c.name + " " + rows.filter(function (p) { return p.category === c.key; }).length);
      }));
      var body = types.filter(function (t) { return t.category === productCategory; }).map(function (t) {
        var items = rows.filter(function (p) { return (p.type || p.id) === t.key; });
        return el("section", { class: "group" }, [
          el("h2", {}, t.name + " (" + items.length + ")"),
          el("div", { class: "rows" }, items.length ? items.map(function (p, i) {
            return el("div", { class: "row" }, [
              thumb(p.images[0], "row__thumb"),
              el("span", { class: "row__text" }, [el("b", {}, p.name), el("span", {}, p.summary || "한 줄 소개 없음")]),
              el("span", { class: "row__side" }, [
                untranslated(p, "name"),
                p.published ? null : el("span", { class: "tag" }, "비공개"),
                el("button", { type: "button", class: "icon-btn", "aria-label": p.name + " 위로", disabled: i === 0, onclick: function () { reorder(items, i, -1); } }, "↑"),
                el("button", { type: "button", class: "icon-btn", "aria-label": p.name + " 아래로", disabled: i === items.length - 1, onclick: function () { reorder(items, i, 1); } }, "↓"),
                el("a", { class: "btn btn--small", href: "#products/" + encodeURIComponent(p.id) }, "수정")
              ])
            ]);
          }) : [el("p", { class: "empty" }, "등록된 제품이 없습니다.")])
        ]);
      });
      show.apply(null, [pageTop("제품 관리", [el("a", { class: "btn btn--main", href: "#products/new" }, "제품 등록")]), filters,
        el("p", { class: "hint" }, "공개한 제품은 홈페이지의 제품 종류별 목록에 이 순서대로 나옵니다.")].concat(body));
    });
  }
  function reorder(items, i, d) {
    items.splice(i + d, 0, items.splice(i, 1)[0]);
    items.reduce(function (chain, p, n) {
      return chain.then(function () { return p.sort === n + 1 ? null : api.saveProduct(Object.assign({}, p, { sort: n + 1 })); });
    }, Promise.resolve()).then(function () { return viewProducts(); }).catch(function (e) { toast(e.message); });
  }

  function productForm(cats, types, rows, current) {
    var p = current ? clone(current) : {
      id: DStore.newId(), category: productCategory || cats[0].key, type: "", name: "", summary: "", description: "", images: [], specs: [], detail_blocks: [],
      guide_title: "이미지 파일 크기 및 제작 유의 사항 안내", guides: clone(window.DPROAD_SEED.guides), sort: 0, published: true,
      i18n: clone(window.DPROAD_SEED.guidesI18n)
    };
    prepareI18n(p, { name: "", summary: "", description: "", specs: [], detail_blocks: [], guide_title: "", guides: [] });

    var images = editableList(p.images, function (im, draw) {
      return [thumb(im, "item__img"), el("div", { class: "item__body" }, el("div", { class: "inline" }, [
        el("label", { class: "check" }, [el("input", { type: "checkbox", checked: im.fit === "contain", onchange: function (e) { im.fit = e.target.checked ? "contain" : "cover"; if (e.target.checked && !im.bg) im.bg = "#f8f6d3"; draw(); } }), "배경 없는 제품 사진 (여백 두고 배치)"]),
        im.fit === "contain" ? el("label", { class: "check" }, [el("input", { type: "color", value: im.bg || "#f8f6d3", onchange: function (e) { im.bg = e.target.value; draw(); } }), "배경색"]) : null
      ]))];
    });
    var type = el("select", { onchange: function (e) { p.type = e.target.value; } });
    function drawTypes() {
      var list = types.filter(function (t) { return t.category === p.category; });
      if (!list.some(function (t) { return t.key === p.type; })) p.type = list.length ? list[0].key : "";
      type.replaceChildren.apply(type, list.map(function (t) { return el("option", { value: t.key }, t.name); }));
      type.value = p.type;
    }
    drawTypes();
    var category = el("select", { onchange: function (e) { p.category = e.target.value; drawTypes(); } }, cats.map(function (c) { return el("option", { value: c.key }, c.name); }));
    category.value = p.category;
    var error = el("p", { class: "error", role: "alert" });
    var submit = el("button", { type: "submit", class: "btn btn--main" }, current ? "수정 내용 저장" : "등록하기");

    // 언어별 입력칸 (t = 한국어는 p 자신, 일본어·영어는 p.i18n[언어])
    function drawContent(lang) {
      var ko = lang === "ko", t = ko ? p : p.i18n[lang];
      var specs = editableList(t.specs, function (s) {
        return el("div", { class: "item__body item__spec" }, [bind(s, "label", { placeholder: "항목 (예: 원단)", "aria-label": "항목" }), bind(s, "value", { placeholder: "내용", "aria-label": "내용" })]);
      });
      var blocks = editableList(t.detail_blocks, function (b, draw) {
        return b.type === "image"
          ? [thumb(b, "item__img"), el("div", { class: "item__body" }, el("div", { class: "inline" }, ["상세 이미지", button("이미지 바꾸기", function () { pickImages(false, function (l) { b.src = l[0]; draw(); }); }, "btn--small")]))]
          : el("div", { class: "item__body" }, bind(b, "text", { placeholder: "이미지 사이에 보일 문구", "aria-label": "상세 문구" }, "textarea"));
      });
      var guides = editableList(t.guides, function (g) {
        return el("div", { class: "item__body" }, [
          bind(g, "title", { placeholder: "소제목", "aria-label": "소제목" }),
          el("textarea", { value: g.items.join("\n"), placeholder: "한 줄에 한 항목씩 입력", "aria-label": "안내 항목", oninput: function (e) { g.items = e.target.value.split("\n").map(function (t) { return t.trim(); }).filter(Boolean); } })
        ]);
      });
      // 번역 탭: 한국어 목록을 그대로 가져와 글자만 바꿀 수 있게 함
      function copyButton(key, list) {
        return ko ? null : button("한국어 내용 가져오기", function () {
          if (t[key].length && !window.confirm("지금 입력된 내용을 한국어 내용으로 바꿀까요?")) return;
          t[key].splice.apply(t[key], [0, t[key].length].concat(clone(p[key])));
          list.draw();
        });
      }
      return [
        ko ? null : langHint(),
        el("section", { class: "card" }, [
          el("h2", {}, ko ? "기본 정보" : "기본 정보 (" + LANGS[lang] + ")"),
          el("div", { class: "grid" }, [
            ko ? field("제품 카테고리", category) : null,
            ko ? field("제품 종류", type) : null,
            field("제품명", bind(t, "name", { maxlength: 100, placeholder: ko ? "예: 쿨링 타올" : p.name })),
            field("한 줄 소개", bind(t, "summary", { maxlength: 200, placeholder: ko ? "예: 쿨링 폴리 원단 · 디지털 승화 전사 · 주문 제작 상품" : p.summary }), "제품명 아래 회색 글씨", true),
            field("제품 설명", bind(t, "description", { style: "min-height:220px" }, "textarea"), "상세페이지 도입부 문구. **이렇게** 감싸면 굵게 표시됩니다.", true),
            ko ? el("label", { class: "check" }, [el("input", { type: "checkbox", checked: p.published, onchange: function (e) { p.published = e.target.checked; } }), "홈페이지에 공개"]) : null
          ])
        ]),
        ko ? el("section", { class: "card" }, [el("h2", {}, "대표 이미지"), el("p", {}, "모든 언어에 같은 이미지가 사용됩니다. 첫 번째 이미지가 목록 썸네일이 되고, 2장 이상이면 자동으로 슬라이드됩니다. 정사각형(1000px 이상) 권장. 비워두면 '이미지 영역'으로 표시됩니다."), images.node,
          el("div", { class: "add-row" }, button("+ 이미지 추가", function () { pickImages(true, function (l) { l.forEach(function (src) { p.images.push({ src: src, fit: "cover", bg: "" }); }); images.draw(); }); }))]) : null,
        el("section", { class: "card" }, [el("h2", {}, "제품 규격"), el("p", {}, ko ? "대표 이미지 오른쪽 표에 나옵니다. 비워두면 표가 숨겨집니다." : "대표 이미지 오른쪽 표에 나옵니다."), specs.node,
          el("div", { class: "add-row" }, [button("+ 항목 추가", function () { t.specs.push({ label: "", value: "" }); specs.draw(); }), copyButton("specs", specs)])]),
        el("section", { class: "card" }, [el("h2", {}, "상세 내용"), el("p", {}, "등록한 순서대로 상세페이지 본문에 표시됩니다. 이미지는 가로 960px 이상 권장."), blocks.node,
          el("div", { class: "add-row" }, [
            button("+ 이미지", function () { pickImages(true, function (l) { l.forEach(function (src) { t.detail_blocks.push({ type: "image", src: src }); }); blocks.draw(); }); }),
            button("+ 문구", function () { t.detail_blocks.push({ type: "text", text: "" }); blocks.draw(); }),
            copyButton("detail_blocks", blocks)
          ])]),
        el("section", { class: "card" }, [el("h2", {}, "유의 사항 안내"), el("div", { class: "grid" }, field("영역 제목", bind(t, "guide_title", {}), null, true)), guides.node,
          el("div", { class: "add-row" }, [button("+ 안내 추가", function () { t.guides.push({ title: "", items: [] }); guides.draw(); }), copyButton("guides", guides)])])
      ];
    }
    var tabs = langTabs(drawContent);

    show(el("form", { onsubmit: function (e) {
      e.preventDefault();
      run(submit, error, function () {
        p.name = p.name.trim();
        if (!p.name) tabs.select("ko");
        if (!p.name) throw new Error("한국어 제품명을 입력해주세요.");
        [p, p.i18n.ja, p.i18n.en].forEach(function (t) {
          t.specs = t.specs.filter(function (s) { return (s.label || "").trim() || (s.value || "").trim(); });
          t.detail_blocks = t.detail_blocks.filter(function (b) { return b.type === "image" ? b.src : (b.text || "").trim(); });
          t.guides = t.guides.filter(function (g) { return (g.title || "").trim() || g.items.length; });
        });
        if (!current || current.type !== p.type) {
          p.sort = 1 + Math.max.apply(null, [0].concat(rows.filter(function (x) { return x.type === p.type; }).map(function (x) { return x.sort; })));
        }
        return api.saveProduct(p).then(function () { toast(current ? "수정했습니다." : "제품을 등록했습니다."); productCategory = p.category; location.hash = "products"; });
      });
    } }, [
      pageTop(current ? "제품 수정" : "제품 등록", [current && current.published ? viewLinks("/product?id=" + encodeURIComponent(p.id)) : null, el("a", { class: "btn", href: "#products" }, "목록")]),
      tabs.nodes[0], tabs.nodes[1],
      el("div", { class: "save-bar" }, [submit, current ? button("제품 삭제", function (e) {
        if (!window.confirm("'" + current.name + "' 제품을 삭제할까요? 되돌릴 수 없습니다.")) return;
        run(e.target, error, function () { return api.deleteProduct(p.id).then(function () { toast("삭제했습니다."); location.hash = "products"; }); });
      }, "btn--danger") : null, error])
    ]));
  }

  /* -------------------------------------------------------
     공지 관리
  ------------------------------------------------------- */
  function viewNotices(id) {
    return DStore.notices(null, true).then(function (rows) {
      if (id) {
        var one = rows.find(function (n) { return n.id === id; });
        if (id === "new" || one) { noticeForm(one); return; }
      }
      show(pageTop("공지사항", [el("a", { class: "btn btn--main", href: "#notices/new" }, "공지 등록")]),
        el("div", { class: "rows" }, rows.length ? rows.map(function (n) {
          return el("a", { class: "row", style: "text-decoration:none", href: "#notices/" + encodeURIComponent(n.id) }, [
            el("span", { class: "row__text" }, [el("b", {}, n.title), el("span", {}, n.body.replace(/\*\*/g, ""))]),
            el("span", { class: "row__side" }, [untranslated(n, "title"), n.published ? null : el("span", { class: "tag" }, "비공개"), el("small", {}, n.posted_on || "날짜 없음")])
          ]);
        }) : [el("p", { class: "empty" }, "등록된 공지가 없습니다.")]));
    });
  }
  function noticeForm(current) {
    var now = new Date();
    var today = new Date(now - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    var n = current ? clone(current) : { id: DStore.newId(), label: "공지", title: "", body: "", posted_on: today, sort: 0, published: true };
    prepareI18n(n, { label: "", title: "", body: "" });
    if (!current) { n.i18n.ja.label = "お知らせ"; n.i18n.en.label = "Notice"; }
    var error = el("p", { class: "error", role: "alert" });
    var submit = el("button", { type: "submit", class: "btn btn--main" }, current ? "수정 내용 저장" : "등록하기");
    var tabs = langTabs(function (lang) {
      var ko = lang === "ko", t = ko ? n : n.i18n[lang];
      return [ko ? null : langHint(), el("section", { class: "card" }, el("div", { class: "grid" }, [
        field("제목", bind(t, "title", { maxlength: 200, placeholder: ko ? "" : n.title }), null, true),
        field("분류", bind(t, "label", { maxlength: 20 }), "제목 위 파란 글씨"),
        ko ? field("게시일", bind(n, "posted_on", { type: "date" })) : null,
        field("내용", bind(t, "body", { style: "min-height:360px" }, "textarea"), "줄바꿈이 그대로 보입니다. **이렇게** 감싸면 굵게 표시됩니다.", true),
        ko ? el("label", { class: "check" }, [el("input", { type: "checkbox", checked: n.published, onchange: function (e) { n.published = e.target.checked; } }), "홈페이지에 공개"]) : null
      ]))];
    });
    show(el("form", { onsubmit: function (e) {
      e.preventDefault();
      run(submit, error, function () {
        if (!n.title.trim() || !n.body.trim()) { tabs.select("ko"); throw new Error("한국어 제목과 내용을 입력해주세요."); }
        n.posted_on = n.posted_on || null;
        return api.saveNotice(n).then(function () { toast(current ? "수정했습니다." : "공지를 등록했습니다."); location.hash = "notices"; });
      });
    } }, [
      pageTop(current ? "공지 수정" : "공지 등록", [current && current.published ? viewLinks("/notice-view?id=" + encodeURIComponent(n.id)) : null, el("a", { class: "btn", href: "#notices" }, "목록")]),
      tabs.nodes[0], tabs.nodes[1],
      el("div", { class: "save-bar" }, [submit, current ? button("공지 삭제", function (e) {
        if (!window.confirm("'" + current.title + "' 공지를 삭제할까요? 되돌릴 수 없습니다.")) return;
        run(e.target, error, function () { return api.deleteNotice(n.id).then(function () { toast("삭제했습니다."); location.hash = "notices"; }); });
      }, "btn--danger") : null, error])
    ]));
  }

  /* -------------------------------------------------------
     연혁 관리 (기업 소개 페이지의 BRAND HISTORY)
     연도 하나에 여러 내용. 최근 연도부터 자동 정렬
  ------------------------------------------------------- */
  function viewHistory(id) {
    return DStore.history(true).then(function (rows) {
      if (id) {
        var one = rows.find(function (h) { return h.id === id; });
        if (id === "new" || one) { historyForm(rows, one); return; }
      }
      show(pageTop("연혁 관리", [viewLinks("/about"), el("a", { class: "btn btn--main", href: "#history/new" }, "연혁 등록")]),
        rows.length ? el("div", { class: "rows" }, rows.map(function (h) {
          var missing = ["ja", "en"].filter(function (l) { return !(h.i18n && h.i18n[l] && (h.i18n[l].items || []).length); });
          return el("a", { class: "row", style: "text-decoration:none", href: "#history/" + encodeURIComponent(h.id) }, [
            el("b", { class: "row__year" }, String(h.year)),
            el("span", { class: "row__text" }, h.items.map(function (t) { return el("span", {}, t); })),
            el("span", { class: "row__side" }, [
              missing.length ? el("span", { class: "tag" }, missing.map(function (l) { return LANGS[l]; }).join("·") + " 미입력") : null,
              h.published ? null : el("span", { class: "tag" }, "비공개")
            ])
          ]);
        })) : DStore.mode === "supabase" ? importBox(["history"]) : el("div", { class: "rows" }, el("p", { class: "empty" }, "등록된 연혁이 없습니다.")));
    });
  }
  function historyForm(rows, current) {
    var h = current ? clone(current) : { id: DStore.newId(), year: "", items: [], published: true };
    prepareI18n(h, { items: [] });
    var error = el("p", { class: "error", role: "alert" });
    var submit = el("button", { type: "submit", class: "btn btn--main" }, current ? "수정 내용 저장" : "등록하기");
    // 화면에서는 { text } 로 편집하고 저장할 때 글자만 남김
    var edit = { ko: h.items, ja: h.i18n.ja.items, en: h.i18n.en.items };
    Object.keys(edit).forEach(function (l) { edit[l] = edit[l].map(function (t) { return { text: t }; }); });
    if (!edit.ko.length) edit.ko.push({ text: "" });
    var tabs = langTabs(function (lang) {
      var ko = lang === "ko", list = edit[lang];
      var items = editableList(list, function (item, draw) {
        var n = list.indexOf(item);
        return el("div", { class: "item__body" }, bind(item, "text", { maxlength: 200, "aria-label": "연혁 내용 " + (n + 1), placeholder: ko ? "예: 벤처기업 인증" : (edit.ko[n] || {}).text || "" }));
      });
      function add() { list.push({ text: "" }); items.draw(); items.node.lastElementChild.querySelector("input").focus(); }
      return [
        ko ? null : langHint(),
        ko ? el("section", { class: "card" }, el("div", { class: "grid" }, [
          field("연도", bind(h, "year", { inputmode: "numeric", maxlength: 4, placeholder: "예: 2026" })),
          el("label", { class: "check" }, [el("input", { type: "checkbox", checked: h.published, onchange: function (e) { h.published = e.target.checked; } }), "홈페이지에 공개"])
        ])) : null,
        el("section", { class: "card" }, [
          el("h2", {}, ko ? "연혁 내용" : "연혁 내용 (" + LANGS[lang] + ")"), el("p", {}, "한 칸에 한 줄씩 입력합니다. 위에서부터 순서대로 표시됩니다."), items.node,
          el("div", { class: "add-row" }, button("+ 내용 추가", add))
        ])
      ];
    });
    show(el("form", { onsubmit: function (e) {
      e.preventDefault();
      run(submit, error, function () {
        var texts = function (l) { return edit[l].map(function (i) { return i.text.trim(); }).filter(Boolean); };
        var year = Number(String(h.year).trim()), items = texts("ko");
        if (!/^(19|20)\d\d$/.test(String(year))) { tabs.select("ko"); throw new Error("연도를 네 자리 숫자로 입력해주세요."); }
        if (rows.some(function (r) { return r.year === year && r.id !== h.id; })) { tabs.select("ko"); throw new Error(year + "년 연혁이 이미 있습니다. 목록에서 " + year + "년을 눌러 내용을 추가해주세요."); }
        if (!items.length) { tabs.select("ko"); throw new Error("한국어 연혁 내용을 한 줄 이상 입력해주세요."); }
        var row = Object.assign({}, h, { year: year, items: items, i18n: { ja: { items: texts("ja") }, en: { items: texts("en") } } });
        return api.saveHistory(row).then(function () { toast(current ? "수정했습니다." : "연혁을 등록했습니다."); location.hash = "history"; });
      });
    } }, [
      pageTop(current ? "연혁 수정" : "연혁 등록", [el("a", { class: "btn", href: "#history" }, "목록")]),
      tabs.nodes[0], tabs.nodes[1],
      el("div", { class: "save-bar" }, [submit, current ? button("연혁 삭제", function (e) {
        if (!window.confirm(current.year + "년 연혁을 삭제할까요? 되돌릴 수 없습니다.")) return;
        run(e.target, error, function () { return api.deleteHistory(h.id).then(function () { toast("삭제했습니다."); location.hash = "history"; }); });
      }, "btn--danger") : null, error])
    ]));
  }

  /* -------------------------------------------------------
     카테고리 문구 (제품 목록·상세 상단의 제목과 소개 문구)
  ------------------------------------------------------- */
  function viewCategories() {
    return DStore.categories().then(function (cats) {
      if (!cats.length) { show(pageTop("카테고리 문구"), importBox()); return; }
      show.apply(null, [pageTop("카테고리 문구")].concat(cats.map(function (c) {
        c = prepareI18n(clone(c), { name: "", intro: "" });
        var error = el("p", { class: "error", role: "alert" });
        var save = button("저장", function () {
          run(save, error, function () {
            if (!c.name.trim()) throw new Error("한국어 카테고리명을 입력해주세요.");
            return api.saveCategory(c).then(function () { toast(c.name + " 문구를 저장했습니다."); });
          });
        }, "btn--main");
        return el("section", { class: "card" }, [el("div", { class: "grid grid--3" }, Object.keys(LANGS).map(function (l) {
          var t = l === "ko" ? c : c.i18n[l];
          return el("div", {}, [field("카테고리명", bind(t, "name", { maxlength: 30 }), LANGS[l]), field("소개 문구", bind(t, "intro", { style: "min-height:120px" }, "textarea"), LANGS[l])]);
        })), el("div", { class: "add-row" }, [save, error])]);
      })));
    });
  }

  function importBox(names) {
    var error = el("p", { class: "error", role: "alert" });
    var b = button("초기 데이터 등록", function () { run(b, error, function () { return api.importSeed(names).then(function () { toast("초기 데이터를 등록했습니다."); return route(); }); }); }, "btn--main");
    return el("section", { class: "card" }, [el("h2", {}, "아직 데이터가 없습니다"), el("p", {}, names ? "시안에 있던 연혁을 한 번에 등록합니다. 등록 후 자유롭게 수정할 수 있습니다." : "시안에 있던 카테고리·제품·공지·연혁을 한 번에 등록합니다. 등록 후 자유롭게 수정할 수 있습니다."), el("div", { class: "add-row" }, [b, error])]);
  }

  /* -------------------------------------------------------
     대시보드
  ------------------------------------------------------- */
  function viewDashboard() {
    return Promise.all([api.inquiries(), DStore.products(null, true), DStore.notices(null, true), DStore.boards(true), DStore.categories()]).then(function (r) {
      var inquiries = r[0], notices = r[2];
      updateBadge(inquiries);
      if (!r[4].length) { show(pageTop("대시보드"), importBox()); return; }      // DB 연결 직후
      function tile(label, count, hash) { return el("a", { class: "tile", href: hash }, [el("span", {}, label), el("b", {}, String(count))]); }
      function recent(title, hash, rows) {
        return el("section", { class: "group" }, [
          el("div", { class: "group__top" }, [el("h2", {}, title), el("a", { class: "btn btn--small", href: hash }, "전체 보기")]),
          el("div", { class: "rows" }, rows.length ? rows : [el("p", { class: "empty" }, "등록된 내용이 없습니다.")])
        ]);
      }
      show(pageTop("대시보드", [el("a", { class: "btn", href: "/", target: "_blank" }, "홈페이지 보기"), el("a", { class: "btn btn--main", href: "#products/new" }, "제품 등록")]),
        el("div", { class: "tiles" }, [
          tile("신규 문의", inquiries.filter(function (q) { return q.status === "new"; }).length, "#inquiries"),
          tile("등록 제품", r[1].length, "#products"), tile("공지사항", notices.length, "#notices"), tile("게시판", r[3].length + BASIC_BOARDS.length, "#boards")
        ]),
        el("div", { class: "columns" }, [
          recent("최근 문의", "#inquiries", inquiries.slice(0, 5).map(function (q) {
            return el("a", { class: "row", href: "#inquiries/" + q.id }, [el("span", { class: "row__text" }, [el("b", {}, q.name), el("span", {}, q.message)]), el("span", { class: "row__side" }, statusTag(q))]);
          })),
          recent("최근 공지", "#notices", notices.slice(0, 5).map(function (n) {
            return el("a", { class: "row", href: "#notices/" + encodeURIComponent(n.id) }, [el("span", { class: "row__text" }, [el("b", {}, n.title), el("span", {}, n.posted_on || "날짜 없음")])]);
          }))
        ]));
    });
  }

  /* -------------------------------------------------------
     게시판 관리 (게시판 추가·설정 + 게시글)
     #boards 목록 · #boards/new 추가 · #boards/아이디 글 목록 · #boards/아이디/setting 설정 · #boards/아이디/write 글쓰기 · #boards/아이디/글아이디 수정
  ------------------------------------------------------- */
  var BOARD_TYPES = [["list", "목록형"], ["gallery", "갤러리형 (이미지)"]];
  var BASIC_BOARDS = [["공지사항", "홈페이지 공지사항 페이지", "#notices"], ["견적 및 문의", "홈페이지에서 접수된 문의", "#inquiries"]];
  function checkbox(obj, key, text) { return el("label", { class: "check" }, [el("input", { type: "checkbox", checked: obj[key], onchange: function (e) { obj[key] = e.target.checked; } }), text]); }

  function viewBoards(id, sub) {
    return Promise.all([DStore.boards(true), DStore.posts(null, true)]).then(function (r) {
      var boards = r[0], posts = r[1];
      if (id === "new") { boardForm(boards); return; }
      var board = boards.find(function (b) { return b.id === id; });
      if (board) {
        if (sub === "setting") { boardForm(boards, board); return; }
        var mine = posts.filter(function (p) { return p.board === id; });
        var post = mine.find(function (p) { return p.id === sub; });
        if (sub === "write" || post) postForm(board, post); else postList(board, mine);
        return;
      }
      function row(name, text, side) { return el("div", { class: "row" }, [el("span", { class: "row__text" }, [el("b", {}, name), el("span", {}, text)]), el("span", { class: "row__side" }, side)]); }
      show(pageTop("게시판 관리", [el("a", { class: "btn btn--main", href: "#boards/new" }, "게시판 추가")]),
        el("div", { class: "rows" }, BASIC_BOARDS.map(function (b) {
          return row(b[0], b[1], [el("span", { class: "tag" }, "기본 게시판"), el("a", { class: "btn btn--small", href: b[2], "aria-label": b[0] + " 글 관리" }, "글 관리")]);
        }).concat(boards.map(function (b) {
          var type = BOARD_TYPES.find(function (t) { return t[0] === b.type; }) || BOARD_TYPES[0];
          return row(b.name, type[1] + " · 게시글 " + posts.filter(function (p) { return p.board === b.id; }).length + "개", [
            untranslated(b, "name"),
            b.published ? null : el("span", { class: "tag" }, "비공개"),
            el("a", { class: "btn btn--small", href: "#boards/" + b.id, "aria-label": b.name + " 글 관리" }, "글 관리"),
            el("a", { class: "btn btn--small", href: "#boards/" + b.id + "/setting", "aria-label": b.name + " 설정" }, "설정")
          ]);
        }))),
        el("p", { class: "hint", style: "margin-top:12px" }, "추가한 게시판을 공개하면 홈페이지의 커뮤니티 메뉴에 자동으로 나옵니다."));
    });
  }

  function boardForm(boards, current) {
    var b = current ? clone(current) : { id: "", name: "", type: "list", published: true, sort: 1 + Math.max.apply(null, [0].concat(boards.map(function (x) { return x.sort || 0; }))) };
    prepareI18n(b, { name: "" });
    var error = el("p", { class: "error", role: "alert" });
    var submit = el("button", { type: "submit", class: "btn btn--main" }, current ? "설정 저장" : "게시판 추가");
    show(el("form", { novalidate: true, onsubmit: function (e) {
      e.preventDefault();
      run(submit, error, function () {
        b.name = b.name.trim();
        if (!b.name) throw new Error("게시판 이름을 입력해주세요.");
        if (!current) {
          b.id = b.id.trim();
          if (!/^[a-z][a-z0-9_]{1,19}$/.test(b.id) || b.id === "new") throw new Error("게시판 아이디는 영문 소문자로 시작하는 2~20자로 입력해주세요. (숫자, _ 사용 가능)");
          if (boards.some(function (x) { return x.id === b.id; })) throw new Error("이미 사용 중인 게시판 아이디입니다.");
        }
        return api.saveBoard(b).then(function () { toast(current ? "설정을 저장했습니다." : "게시판을 추가했습니다."); location.hash = "boards"; });
      });
    } }, [
      pageTop(current ? current.name + " 설정" : "게시판 추가", [current && current.published ? viewLinks("/notice?board=" + b.id) : null, el("a", { class: "btn", href: "#boards" }, "목록")]),
      el("section", { class: "card" }, [el("h2", {}, "게시판 이름"), el("p", {}, "일본어·영어를 비워두면 한국어 이름이 표시됩니다."), el("div", { class: "grid grid--3" }, Object.keys(LANGS).map(function (l) {
        return field(LANGS[l], bind(l === "ko" ? b : b.i18n[l], "name", { maxlength: 30, placeholder: l === "ko" ? "예: 뉴스" : "" }));
      }))]),
      el("section", { class: "card" }, [el("h2", {}, "설정"), el("div", { class: "grid" }, [
        field("게시판 아이디", bind(b, "id", { maxlength: 20, placeholder: "예: news", disabled: !!current }), current ? "변경할 수 없습니다." : "주소에 사용 · 영문 소문자, 숫자, _"),
        field("게시판 형태", selectBox(b, "type", BOARD_TYPES)),
        checkbox(b, "published", "홈페이지에 공개")
      ])]),
      el("div", { class: "save-bar" }, [submit, current ? button("게시판 삭제", function (e) {
        if (!window.confirm("'" + current.name + "' 게시판과 게시글을 모두 삭제할까요? 되돌릴 수 없습니다.")) return;
        run(e.target, error, function () { return api.deleteBoard(b.id).then(function () { toast("삭제했습니다."); location.hash = "boards"; }); });
      }, "btn--danger") : null, error])
    ]));
  }

  function postList(board, posts) {
    var list = el("div", { class: "rows" });
    var search = el("input", { type: "search", placeholder: "제목·내용 검색", "aria-label": "게시글 검색", oninput: draw });
    function draw() {
      var word = search.value.trim().toLowerCase();
      var items = posts.filter(function (p) { return (p.title + " " + p.body).toLowerCase().indexOf(word) > -1; });
      list.replaceChildren.apply(list, items.length ? items.map(function (p) {
        return el("a", { class: "row", href: "#boards/" + board.id + "/" + p.id }, [
          board.type === "gallery" ? thumb(p.images[0], "row__thumb") : null,
          el("span", { class: "row__text" }, [el("b", {}, p.title), el("span", {}, dateTime(p.created_at))]),
          el("span", { class: "row__side" }, [untranslated(p, "title"), p.pinned ? el("span", { class: "tag tag--replied" }, "상단 고정") : null, p.published ? null : el("span", { class: "tag" }, "비공개")])
        ]);
      }) : [el("p", { class: "empty" }, word ? "검색 결과가 없습니다." : "등록된 게시글이 없습니다.")]);
    }
    draw();
    show(pageTop(board.name, [el("a", { class: "btn", href: "#boards" }, "게시판 목록"), el("a", { class: "btn", href: "#boards/" + board.id + "/setting" }, "설정"), el("a", { class: "btn btn--main", href: "#boards/" + board.id + "/write" }, "글쓰기")]),
      el("div", { class: "search" }, search), list);
  }

  function postForm(board, current) {
    var p = current ? clone(current) : { id: DStore.newId(), board: board.id, title: "", body: "", images: [], pinned: false, published: true, created_at: new Date().toISOString() };
    prepareI18n(p, { title: "", body: "" });
    var back = "boards/" + board.id;
    var error = el("p", { class: "error", role: "alert" });
    var submit = el("button", { type: "submit", class: "btn btn--main" }, current ? "수정 내용 저장" : "등록하기");
    var images = editableList(p.images, function (im) { return [thumb(im, "item__img"), el("div", { class: "item__body" })]; });
    var tabs = langTabs(function (lang) {
      var ko = lang === "ko", t = ko ? p : p.i18n[lang];
      return [ko ? null : langHint(), el("section", { class: "card" }, [el("div", { class: "grid" }, [
        field("제목", bind(t, "title", { maxlength: 200, placeholder: ko ? "" : p.title }), null, true),
        field("내용", bind(t, "body", { style: "min-height:320px" }, "textarea"), "줄바꿈이 그대로 보입니다. **이렇게** 감싸면 굵게 표시됩니다.", true)
      ]), ko ? el("div", { class: "checks" }, [checkbox(p, "pinned", "목록 맨 위에 고정"), checkbox(p, "published", "홈페이지에 공개")]) : null])];
    });
    show(el("form", { onsubmit: function (e) {
      e.preventDefault();
      run(submit, error, function () {
        if (!p.title.trim() || !p.body.trim()) { tabs.select("ko"); throw new Error("한국어 제목과 내용을 입력해주세요."); }
        return api.savePost(p).then(function () { toast(current ? "수정했습니다." : "게시글을 등록했습니다."); location.hash = back; });
      });
    } }, [
      pageTop(board.name + (current ? " 글 수정" : " 글쓰기"), [current && current.published && board.published ? viewLinks("/notice-view?board=" + board.id + "&id=" + encodeURIComponent(p.id)) : null, el("a", { class: "btn", href: "#" + back }, "목록")]),
      tabs.nodes[0], tabs.nodes[1],
      el("section", { class: "card" }, [el("h2", {}, "이미지"), el("p", {}, "본문 아래에 순서대로 표시됩니다. 갤러리형 게시판은 첫 번째 이미지가 썸네일이 됩니다."), images.node,
        el("div", { class: "add-row" }, button("+ 이미지 추가", function () { pickImages(true, function (l) { l.forEach(function (src) { p.images.push({ src: src, fit: "cover", bg: "" }); }); images.draw(); }); }))]),
      el("div", { class: "save-bar" }, [submit, current ? button("게시글 삭제", function (e) {
        if (!window.confirm("'" + current.title + "' 글을 삭제할까요? 되돌릴 수 없습니다.")) return;
        run(e.target, error, function () { return api.deletePost(p.id).then(function () { toast("삭제했습니다."); location.hash = back; }); });
      }, "btn--danger") : null, error])
    ]));
  }

  /* -------------------------------------------------------
     설정 (문의 알림 메일)
  ------------------------------------------------------- */
  function viewSettings() {
    return api.setting("inquiry_email").then(function (value) {
      var data = { email: value };
      var error = el("p", { class: "error", role: "alert" });
      var submit = el("button", { type: "submit", class: "btn btn--main" }, "저장");
      function save() {
        var list = data.email.split(/[,;\s]+/).filter(Boolean);
        var bad = list.find(function (m) { return !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(m); });
        if (bad) throw new Error("이메일 주소를 확인해주세요: " + bad);
        return api.saveSetting("inquiry_email", list.join(", ")).then(function () { return list; });
      }
      show(pageTop("설정"), el("form", { class: "card", novalidate: true, onsubmit: function (e) {
        e.preventDefault();
        run(submit, error, function () { return Promise.resolve(save()).then(function (list) { toast(list.length ? "저장했습니다." : "저장했습니다. 받는 이메일이 없어 알림 메일은 발송되지 않습니다."); }); });
      } }, [
        el("h2", {}, "문의 알림 메일"), el("p", {}, "홈페이지에 문의가 접수되면 아래 주소로 문의 내용과 첨부파일을 보냅니다."),
        el("div", { class: "grid" }, field("받는 이메일", bind(data, "email", { maxlength: 500, placeholder: "예: dproad@dproad.com", inputmode: "email" }), "여러 명이면 쉼표(,)로 구분", true)),
        el("div", { class: "add-row" }, [submit, button("저장하고 테스트 메일 보내기", function (e) {
          run(e.target, error, function () {
            return Promise.resolve(save()).then(function (list) {
              if (!list.length) throw new Error("받는 이메일을 입력해주세요.");
              toast("테스트 메일을 보내는 중입니다...");
              return api.testMail().then(function () { toast(list.join(", ") + " 으로 테스트 메일을 보냈습니다."); });
            });
          });
        }), error])
      ]));
    });
  }

  /* -------------------------------------------------------
     화면 전환 · 로그인
  ------------------------------------------------------- */
  var views = { dashboard: viewDashboard, boards: viewBoards, inquiries: viewInquiries, products: viewProducts, notices: viewNotices, history: viewHistory, categories: viewCategories, settings: viewSettings };
  function route() {
    var parts = location.hash.slice(1).split("/");
    var name = views[parts[0]] ? parts[0] : "dashboard";
    document.querySelectorAll(".side__nav a").forEach(function (a) {
      if (a.getAttribute("href") === "#" + name) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    return views[name](parts[1] ? decodeURIComponent(parts[1]) : "", parts[2] ? decodeURIComponent(parts[2]) : "").catch(function (err) {
      console.error(err);
      if (err.status === 401 || err.message === "로그인이 필요합니다.") { start(); return; }
      show(el("p", { class: "banner" }, "불러오지 못했습니다: " + err.message));
    });
  }

  // localhost 미리보기: DB 연결 전에는 버튼으로 들어감 (탭을 닫으면 해제)
  var DEMO_KEY = "dproad-admin-demo";
  var demo = DStore.mode === "local";
  function demoOpen(value) {
    try { if (value === undefined) return sessionStorage.getItem(DEMO_KEY) === "1"; if (value) sessionStorage.setItem(DEMO_KEY, "1"); else sessionStorage.removeItem(DEMO_KEY); } catch (e) { /* 저장 불가 환경 */ }
    return !!value;
  }

  function start(entered) {
    api.session().catch(function () { return null; }).then(function (s) {
      if (demo && entered !== true && !demoOpen()) s = null;
      $("#login").hidden = !!s;
      $("#app").hidden = !s;
      if (!s) return;
      $("#who").textContent = demo ? "화면 미리보기" : (s.email || "").split("@")[0];
      if (DStore.mode === "local") {
        $("#logout").textContent = "미리보기 나가기";
        $("#banner").hidden = false;
        $("#banner").textContent = "화면 미리보기입니다. 입력한 내용은 이 컴퓨터의 현재 브라우저에만 저장되고, 메일은 발송되지 않습니다.";
      }
      return Promise.all([route(), api.inquiries().then(updateBadge)]);
    });
  }

  $("#loginForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var f = e.target;
    run($("[type=submit]", f), $(".error", f), function () {
      return api.login(f.elements.userid.value.trim(), f.elements.password.value).then(function () { f.reset(); start(); });
    });
  });
  if (demo) {
    $("#demoBox").hidden = false;
    $("#demoEnter").addEventListener("click", function () { demoOpen(true); start(true); });
  }
  $("#logout").addEventListener("click", function () { demoOpen(false); api.logout().then(start); });
  window.addEventListener("hashchange", function () { if (!$("#app").hidden) route(); });
  start();
})();
