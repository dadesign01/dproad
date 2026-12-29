/* =========================================================
   DPROAD — admin-demo.js (관리자 화면 미리보기용 예시 데이터)
   js/config.js 가 비어 있고 localhost 일 때만 사용합니다. Supabase 를 연결하면 자동으로 쓰이지 않습니다.
   ========================================================= */
(function () {
  "use strict";
  var cfg = window.DPROAD_CONFIG || {};
  if (cfg.supabaseUrl && cfg.supabaseAnonKey) return;

  var seed = window.DPROAD_SEED;
  function daysAgo(d, h) { var t = new Date(); t.setDate(t.getDate() - d); t.setHours(h, 20, 0, 0); return t.toISOString(); }
  function inquiry(id, d, h, data) {
    return Object.assign({ id: "sample-inquiry-" + id, created_at: daysAgo(d, h), type: "견적 문의", product: "", quantity: "", phone: "", email: "", lang: "ko", status: "new", attachment_name: "", attachment_path: "", replies: [] }, data);
  }
  seed.inquiries = [
    inquiry(1, 1, 14, { name: "(예시) 홍길동", product: "쿨링 타올", quantity: "300장", phone: "010-0000-0000", email: "sample1@example.com", message: "행사용 쿨링 타올 300장 견적 부탁드립니다. (예시 문의)" }),
    inquiry(2, 2, 10, { name: "(예시) Sample Company", type: "전사지", email: "sample2@example.com", lang: "en", message: "Could you send us information about your transfer paper? (Sample inquiry)" }),
    inquiry(3, 5, 16, { name: "(예시) 김디피", product: "유니폼", quantity: "50벌", phone: "010-0000-0000", email: "sample3@example.com", status: "replied", message: "유니폼 제작 기간이 궁금합니다. (예시 문의)",
      replies: [{ id: "sample-reply-1", subject: "[디피로드] 문의하신 내용에 답변드립니다.", body: "안녕하세요. 답장 내용이 이렇게 기록됩니다. (예시)", sent_to: "sample3@example.com", created_at: daysAgo(4, 11) }] })
  ];
})();
