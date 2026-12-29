/* =========================================================
   DPROAD — store.js (데이터 연결)
   화면(sub.js, admin.js)은 항상 window.DStore 만 사용합니다.
   - supabase : config.js 가 채워져 있을 때 (실서버)
   - local    : 비어 있고 localhost 일 때 (이 브라우저의 IndexedDB 에만 저장)
   - readonly : 비어 있고 실제 도메인일 때 (초기 데이터만 보여주고 저장·접수는 막음)
   ========================================================= */
(function () {
  "use strict";

  var cfg = window.DPROAD_CONFIG || {};
  var seed = window.DPROAD_SEED;
  var isLocalhost = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  var mode = cfg.supabaseUrl && cfg.supabaseAnonKey ? "supabase" : (isLocalhost ? "local" : "readonly");
  var BASE = (cfg.supabaseUrl || "").replace(/\/+$/, "");

  function clone(v) { return JSON.parse(JSON.stringify(v)); }
  function newId() {
    return window.crypto && crypto.randomUUID ? crypto.randomUUID() : "id-" + Date.now() + "-" + Math.random().toString(16).slice(2);
  }
  function fail(message) { return Promise.reject(new Error(message)); }
  // 일본어·영어 페이지: 해당 언어로 입력된 항목만 바꿔 끼움 (비어 있으면 한국어 표시)
  var lang = document.documentElement.lang;
  function localize(row) {
    var t = row && row.i18n && row.i18n[lang];
    if (!t) return row;
    var out = Object.assign({}, row);
    Object.keys(t).forEach(function (k) { if (Array.isArray(t[k]) ? t[k].length : String(t[k] || "").trim()) out[k] = t[k]; });
    return out;
  }
  function localizeAll(rows) { return rows.map(localize); }
  function bySort(a, b) { return (a.sort || 0) - (b.sort || 0); }
  // 최신 날짜순, 날짜 없는 글은 뒤로
  function byDate(a, b) {
    if ((a.posted_on || "") !== (b.posted_on || "")) return (a.posted_on || "") < (b.posted_on || "") ? 1 : -1;
    return bySort(a, b);
  }

  /* -------------------------------------------------------
     로컬 저장소 (IndexedDB key-value)
  ------------------------------------------------------- */
  var dbPromise = null;
  function openDb() {
    if (!dbPromise) {
      dbPromise = new Promise(function (resolve, reject) {
        var req = indexedDB.open("dproad-preview", 1);
        req.onupgradeneeded = function () { req.result.createObjectStore("kv"); };
        req.onsuccess = function () { resolve(req.result); };
        req.onerror = function () { reject(req.error); };
      });
    }
    return dbPromise;
  }
  function kv(action, key, value) {
    return openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var store = db.transaction("kv", action === "get" ? "readonly" : "readwrite").objectStore("kv");
        var req = action === "get" ? store.get(key) : store.put(value, key);
        req.onsuccess = function () { resolve(req.result); };
        req.onerror = function () { reject(req.error); };
      });
    });
  }
  function localList(name) {
    if (mode === "readonly") return Promise.resolve(clone(seed[name] || []));
    return migrated.then(function () { return kv("get", name); }).then(function (rows) {
      if (!rows) return clone(seed[name] || []);
      // 다국어 기능 이전에 저장된 초기 데이터에는 번역을 채워 넣음
      return rows.map(function (r) {
        if (r.i18n || !seed[name]) return r;
        var s = seed[name].find(function (x) { return r.key ? x.key === r.key : x.id === r.id; });
        return Object.assign({ i18n: s && s.i18n ? clone(s.i18n) : {} }, r);
      });
    });
  }
  // 3차 시안에서 바뀐 초기 제품을, 이전에 이 브라우저에 저장된 목록에도 한 번 반영
  // (직접 수정하거나 새로 등록한 제품은 그대로 둠)
  var OLD_SEED = ["photo-towel", "slogan-towel", "towel", "uniform", "blanket", "bath-mat-rug", "tea-coaster", "folding-mat", "beach-towel"];
  var migrated = mode === "local" ? kv("get", "products-v3").then(function (done) {
    if (done) return;
    return kv("get", "products").then(function (rows) {
      if (rows) {
        rows = rows.filter(function (p) {
          return OLD_SEED.indexOf(p.id) < 0 || p.description || p.summary || p.specs.length || p.detail_blocks.length ||
            p.images.some(function (im) { return im.src.indexOf("/assets/") !== 0; });
        });
        clone(seed.products).forEach(function (s) { if (!rows.some(function (p) { return p.id === s.id; })) rows.push(s); });
        return kv("put", "products", rows);
      }
    }).then(function () { return kv("put", "products-v3", true); });
  }).catch(function (err) { console.error(err); }) : Promise.resolve();

  function localSave(name, row, key) {
    key = key || "id";
    return localList(name).then(function (rows) {
      var i = rows.findIndex(function (r) { return r[key] === row[key]; });
      if (i > -1) rows[i] = Object.assign({}, rows[i], row); else rows.push(row);
      return kv("put", name, rows).then(function () { return row; });
    });
  }
  function localRemove(name, id) {
    return localList(name).then(function (rows) {
      return kv("put", name, rows.filter(function (r) { return r.id !== id; }));
    });
  }
  function readAsDataUrl(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () { resolve(reader.result); };
      reader.onerror = function () { reject(new Error("파일을 읽지 못했습니다.")); };
      reader.readAsDataURL(file);
    });
  }

  /* -------------------------------------------------------
     Supabase (REST 직접 호출 — 별도 라이브러리 없음)
  ------------------------------------------------------- */
  var SESSION_KEY = "dproad-admin-session";
  function getSession() { try { return JSON.parse(localStorage.getItem(SESSION_KEY)); } catch (e) { return null; } }
  function setSession(s) {
    try { if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s)); else localStorage.removeItem(SESSION_KEY); } catch (e) { /* 저장 불가 환경 */ }
  }
  function toSession(d) {
    return { access_token: d.access_token, refresh_token: d.refresh_token, expires_at: Date.now() + (d.expires_in - 60) * 1000, email: d.user && d.user.email };
  }
  function parse(res) {
    return res.text().then(function (text) {
      var body = null;
      try { body = text ? JSON.parse(text) : null; } catch (e) { body = null; }
      if (!res.ok) {
        var err = new Error((body && (body.error_description || body.message || body.msg || body.error)) || "요청에 실패했습니다. (" + res.status + ")");
        err.status = res.status;
        throw err;
      }
      return body;
    });
  }
  function authCall(grant, payload) {
    return fetch(BASE + "/auth/v1/token?grant_type=" + grant, {
      method: "POST", headers: { apikey: cfg.supabaseAnonKey, "Content-Type": "application/json" }, body: JSON.stringify(payload)
    }).then(parse).then(function (d) { var s = toSession(d); setSession(s); return s; });
  }
  var refreshing = null;
  function token() {
    var s = getSession();
    if (!s) return fail("로그인이 필요합니다.");
    if (Date.now() < s.expires_at) return Promise.resolve(s.access_token);
    if (!refreshing) {
      refreshing = authCall("refresh_token", { refresh_token: s.refresh_token }).then(
        function (n) { refreshing = null; return n; },
        function (e) { refreshing = null; setSession(null); throw e; }
      );
    }
    return refreshing.then(function (n) { return n.access_token; });
  }
  function rest(path, options, asAdmin) {
    options = options || {};
    return (asAdmin ? token() : Promise.resolve(cfg.supabaseAnonKey)).then(function (t) {
      var headers = Object.assign({ apikey: cfg.supabaseAnonKey, "Content-Type": "application/json" }, options.headers);
      if (asAdmin) headers.Authorization = "Bearer " + t;
      return fetch(BASE + "/rest/v1/" + path, { method: options.method || "GET", headers: headers, body: options.body ? JSON.stringify(options.body) : undefined }).then(parse);
    });
  }
  function upsert(table, row, key) {
    return rest(table + "?on_conflict=" + (key || "id"), { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: row }, true)
      .then(function () { return row; });
  }
  function apiPost(url, body, bearer) {
    var headers = { "Content-Type": "application/json" };
    if (bearer) headers.Authorization = "Bearer " + bearer;
    return fetch(url, { method: "POST", headers: headers, body: JSON.stringify(body) }).then(parse);
  }
  var eq = function (v) { return "eq." + encodeURIComponent(v); };
  var remote = mode === "supabase";
  var loadingCategories = null;

  /* -------------------------------------------------------
     공개 API
  ------------------------------------------------------- */
  var DStore = {
    mode: mode,
    newId: newId,

    categories: function () {
      // 메뉴와 본문이 동시에 요청하면 한 번만 불러옴
      if (remote && !loadingCategories) {
        loadingCategories = rest("product_categories?order=sort");
        var done = function () { loadingCategories = null; };
        loadingCategories.then(done, done);
      }
      return (remote ? loadingCategories.then(clone) : localList("categories").then(function (r) { return r.sort(bySort); })).then(localizeAll);
    },

    products: function (category, includeHidden) {
      if (remote && !includeHidden) {      // 홈페이지 목록: 썸네일에 필요한 항목만 (상세 내용은 product 에서)
        return rest("products?select=id,category,type,name,sort,image:images->0,ja:i18n->ja->>name,en:i18n->en->>name&published=eq.true&order=category,sort" + (category ? "&category=" + eq(category) : "")).then(function (rows) {
          return rows.map(function (p) {
            return localize({ id: p.id, category: p.category, type: p.type, name: p.name, sort: p.sort, images: p.image ? [p.image] : [], i18n: { ja: { name: p.ja }, en: { name: p.en } } });
          });
        });
      }
      if (remote) {
        return rest("products?order=category,sort" + (category ? "&category=" + eq(category) : "") + (includeHidden ? "" : "&published=eq.true"), null, includeHidden).then(localizeAll);
      }
      return localList("products").then(function (rows) {
        return rows.filter(function (p) { return (!category || p.category === category) && (includeHidden || p.published); }).sort(bySort).map(localize);
      });
    },
    // 제품 종류 (메뉴의 서브메뉴) — seed.js 의 types
    types: function () { return Promise.resolve(clone(seed.types)).then(localizeAll); },
    product: function (id) {
      if (remote) return rest("products?published=eq.true&id=" + eq(id)).then(function (r) { return localize(r[0]) || null; });
      return DStore.products().then(function (rows) { return rows.find(function (p) { return p.id === id; }) || null; });
    },

    notices: function (limit, includeHidden) {
      if (remote) {
        return rest("notices?order=posted_on.desc.nullslast,sort" + (includeHidden ? "" : "&published=eq.true") + (limit ? "&limit=" + limit : ""), null, includeHidden).then(localizeAll);
      }
      return localList("notices").then(function (rows) {
        rows = rows.filter(function (n) { return includeHidden || n.published; }).sort(byDate).map(localize);
        return limit ? rows.slice(0, limit) : rows;
      });
    },
    notice: function (id) {
      if (remote) return rest("notices?published=eq.true&id=" + eq(id)).then(function (r) { return localize(r[0]) || null; });
      return DStore.notices().then(function (rows) { return rows.find(function (n) { return n.id === id; }) || null; });
    },

    // 연혁: 최근 연도부터
    history: function (includeHidden) {
      if (remote) return rest("history?order=year.desc" + (includeHidden ? "" : "&published=eq.true"), null, includeHidden).then(localizeAll);
      return localList("history").then(function (rows) {
        return rows.filter(function (h) { return includeHidden || h.published; }).sort(function (a, b) { return b.year - a.year; }).map(localize);
      });
    },

    // 게시판 (관리자 페이지에서 추가한 것만. 공지사항·문의는 별도)
    boards: function (includeHidden) {
      if (remote) return rest("boards?order=sort" + (includeHidden ? "" : "&published=eq.true"), null, includeHidden).then(localizeAll);
      return localList("boards").then(function (rows) { return rows.filter(function (b) { return includeHidden || b.published; }).sort(bySort).map(localize); });
    },
    // 상단 고정 글 먼저, 그다음 최신순
    posts: function (board, includeHidden) {
      if (remote) return rest("posts?order=pinned.desc,created_at.desc" + (board ? "&board=" + eq(board) : "") + (includeHidden ? "" : "&published=eq.true"), null, includeHidden).then(localizeAll);
      return localList("posts").then(function (rows) {
        return rows.filter(function (p) { return (!board || p.board === board) && (includeHidden || p.published); })
          .sort(function (a, b) { return a.pinned !== b.pinned ? (a.pinned ? -1 : 1) : (a.created_at < b.created_at ? 1 : -1); }).map(localize);
      });
    },
    post: function (board, id) {
      if (remote) return rest("posts?published=eq.true&board=" + eq(board) + "&id=" + eq(id)).then(function (r) { return localize(r[0]) || null; });
      return DStore.posts(board).then(function (rows) { return rows.find(function (p) { return p.id === id; }) || null; });
    },

    /* 문의 접수: 첨부파일은 서명 URL로 저장소에 직접 업로드한 뒤 본문을 접수 */
    submitInquiry: function (data, file) {
      if (mode === "readonly") return fail("온라인 접수 준비 중입니다. 053-294-2775 또는 dproad@dproad.com 으로 문의해주세요.");
      if (mode === "local") {
        return (file ? readAsDataUrl(file) : Promise.resolve("")).then(function (url) {
          return localSave("inquiries", Object.assign({}, data, {
            id: newId(), status: "new", created_at: new Date().toISOString(),
            attachment_name: file ? file.name : "", attachment_path: url, replies: []
          }));
        });
      }
      var upload = file
        ? apiPost("/api/inquiry-upload", { name: file.name, size: file.size }).then(function (t) {
            return fetch(t.uploadUrl, { method: "PUT", headers: { "Content-Type": file.type || "application/octet-stream" }, body: file }).then(function (res) {
              if (!res.ok) throw new Error("첨부파일 업로드에 실패했습니다. 잠시 후 다시 시도해주세요.");
              return { attachment_path: t.path, attachment_sig: t.sig, attachment_name: file.name };
            });
          })
        : Promise.resolve({});
      return upload.then(function (att) { return apiPost("/api/inquiry", Object.assign({}, data, att)); });
    }
  };

  /* -------------------------------------------------------
     관리자 API
  ------------------------------------------------------- */
  DStore.admin = {
    session: function () {
      if (mode === "local") return Promise.resolve({ email: "로컬 미리보기" });
      if (mode === "readonly" || !getSession()) return Promise.resolve(null);
      return token().then(function () { return DStore.admin.check(); }, function () { return null; });
    },
    // 로그인한 계정이 admins 테이블에 등록된 관리자인지 확인
    check: function () {
      return rest("rpc/is_admin", { method: "POST", body: {} }, true).then(function (ok) {
        if (ok) return getSession();
        setSession(null);
        throw new Error("관리자로 등록되지 않은 계정입니다.");
      });
    },
    // 아이디만 입력하면 뒤에 config.js 의 adminDomain 을 붙여 로그인
    login: function (id, password) {
      if (!remote) return fail("데이터베이스 연결 후 로그인할 수 있습니다.");
      return authCall("password", { email: id.indexOf("@") > -1 ? id : id + "@" + cfg.adminDomain, password: password }).then(null, function (err) {
        throw err.status === 400 ? new Error("아이디 또는 비밀번호가 맞지 않습니다.") : err.status === 429 ? new Error("로그인 시도가 많습니다. 잠시 후 다시 시도해주세요.") : err;
      }).then(function () { return DStore.admin.check(); });
    },
    logout: function () {
      var s = getSession();
      setSession(null);
      if (!remote || !s) return Promise.resolve();
      return fetch(BASE + "/auth/v1/logout", { method: "POST", headers: { apikey: cfg.supabaseAnonKey, Authorization: "Bearer " + s.access_token } }).catch(function () {});
    },

    uploadImage: function (file) {
      if (!/^image\/(png|jpe?g|webp|gif)$/.test(file.type)) return fail("PNG, JPG, WEBP, GIF 이미지만 등록할 수 있습니다.");
      if (file.size > 20 * 1024 * 1024) return fail("이미지는 20MB 이하만 등록할 수 있습니다.");
      if (mode === "local") return readAsDataUrl(file);
      var path = newId() + "." + (file.type.split("/")[1] || "jpg").replace("jpeg", "jpg");
      return token().then(function (t) {
        return fetch(BASE + "/storage/v1/object/site-images/" + path, {
          method: "POST", headers: { apikey: cfg.supabaseAnonKey, Authorization: "Bearer " + t, "Content-Type": file.type, "Cache-Control": "max-age=31536000" }, body: file
        });
      }).then(parse).then(function () { return BASE + "/storage/v1/object/public/site-images/" + path; });
    },

    saveProduct: function (row) { return remote ? upsert("products", row) : localSave("products", row); },
    deleteProduct: function (id) { return remote ? rest("products?id=" + eq(id), { method: "DELETE" }, true) : localRemove("products", id); },
    saveNotice: function (row) { return remote ? upsert("notices", row) : localSave("notices", row); },
    deleteNotice: function (id) { return remote ? rest("notices?id=" + eq(id), { method: "DELETE" }, true) : localRemove("notices", id); },
    saveCategory: function (row) { return remote ? upsert("product_categories", row, "key") : localSave("categories", row, "key"); },

    saveHistory: function (row) { return remote ? upsert("history", row) : localSave("history", row); },
    deleteHistory: function (id) { return remote ? rest("history?id=" + eq(id), { method: "DELETE" }, true) : localRemove("history", id); },

    // 전화·방문 등으로 받은 문의를 관리자가 직접 등록 (알림 메일은 보내지 않음)
    addInquiry: function (data) {
      var row = Object.assign({ id: newId(), created_at: new Date().toISOString() }, data);
      if (remote) return rest("inquiries", { method: "POST", headers: { Prefer: "return=minimal" }, body: row }, true).then(function () { return row; });
      return localSave("inquiries", Object.assign({ attachment_name: "", attachment_path: "", replies: [] }, row));
    },
    saveBoard: function (row) { return remote ? upsert("boards", row) : localSave("boards", row); },
    deleteBoard: function (id) {      // 게시글도 함께 삭제
      if (remote) return rest("boards?id=" + eq(id), { method: "DELETE" }, true);
      return localList("posts").then(function (rows) { return kv("put", "posts", rows.filter(function (p) { return p.board !== id; })); })
        .then(function () { return localRemove("boards", id); });
    },
    savePost: function (row) { return remote ? upsert("posts", row) : localSave("posts", row); },
    deletePost: function (id) { return remote ? rest("posts?id=" + eq(id), { method: "DELETE" }, true) : localRemove("posts", id); },
    deleteInquiry: function (id) { return remote ? rest("inquiries?id=" + eq(id), { method: "DELETE" }, true) : localRemove("inquiries", id); },
    inquiries: function () {
      if (remote) return rest("inquiries?select=*,replies:inquiry_replies(*)&order=created_at.desc", null, true);
      return localList("inquiries").then(function (rows) {
        return rows.sort(function (a, b) { return a.created_at < b.created_at ? 1 : -1; });
      });
    },
    setInquiryStatus: function (id, status) {
      if (remote) return rest("inquiries?id=" + eq(id), { method: "PATCH", headers: { Prefer: "return=minimal" }, body: { status: status } }, true);
      return localSave("inquiries", { id: id, status: status });
    },
    attachmentUrl: function (q) {
      if (!remote) return Promise.resolve(q.attachment_path);
      return token().then(function (t) {
        return fetch(BASE + "/storage/v1/object/sign/inquiry-files/" + q.attachment_path, {
          method: "POST", headers: { apikey: cfg.supabaseAnonKey, Authorization: "Bearer " + t, "Content-Type": "application/json" }, body: JSON.stringify({ expiresIn: 300 })
        });
      }).then(parse).then(function (d) {
        return BASE + "/storage/v1" + (d.signedURL || d.signedUrl) + "&download=" + encodeURIComponent(q.attachment_name || "");
      });
    },
    // 설정 (문의 알림을 받을 이메일 등)
    setting: function (key) {
      return (remote ? rest("site_settings?key=" + eq(key), null, true) : localList("settings").then(function (rows) { return rows.filter(function (r) { return r.key === key; }); }))
        .then(function (rows) { return rows[0] ? rows[0].value : ""; });
    },
    saveSetting: function (key, value) { return remote ? upsert("site_settings", { key: key, value: value }, "key") : localSave("settings", { key: key, value: value }, "key"); },
    testMail: function () { return remote ? token().then(function (t) { return apiPost("/api/mail-test", {}, t); }) : fail("데이터베이스 연결 후 보낼 수 있습니다."); },
    // 답장: 실서버에서는 /api/reply 가 메일 발송 후 기록. 로컬에서는 기록만 남김(메일 발송 없음)
    sendReply: function (inquiry, subject, body) {
      if (remote) return token().then(function (t) { return apiPost("/api/reply", { inquiry_id: inquiry.id, subject: subject, body: body }, t); });
      var reply = { id: newId(), subject: subject, body: body, sent_to: inquiry.email, created_at: new Date().toISOString() };
      return localSave("inquiries", { id: inquiry.id, status: "replied", replies: (inquiry.replies || []).concat(reply) }).then(function () { return { ok: true, preview: true }; });
    },

    // Supabase 연결 직후 비어 있는 DB에 초기 데이터 등록 (names 를 주면 그 항목만)
    importSeed: function (names) {
      return (names || ["categories", "products", "notices", "history"]).reduce(function (chain, name) {
        return chain.then(function () { return upsert(name === "categories" ? "product_categories" : name, clone(seed[name]).map(function (row) { delete row.sampleNo; return row; }), name === "categories" ? "key" : "id"); });
      }, Promise.resolve());
    }
  };

  window.DStore = DStore;
})();
