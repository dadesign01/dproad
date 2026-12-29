/* POST /api/inquiry — 문의 접수: DB 저장 + 담당자에게 알림 메일 */
"use strict";
const { env, httpError, supabase, sendMail, oneLine, escapeHtml, isEmail, signPath, rateLimit, post } = require("./_lib");

const LANGS = { ko: "한국어", ja: "일본어", en: "영어" };
const TYPES = ["견적 문의", "전사지", "잉크", "코팅제", "기타"];

module.exports = post(async (req, body) => {
  // 사람 눈에 보이지 않는 칸이 채워져 있으면 스팸봇 → 접수한 것처럼 응답하고 버림
  if (oneLine(body.website)) return { ok: true };

  const quote = body.type === "견적 문의";
  const row = {
    lang: Object.keys(LANGS).includes(body.lang) ? body.lang : "ko",
    type: oneLine(body.type),
    product: quote ? oneLine(body.product).slice(0, 200) : "",
    name: oneLine(body.name).slice(0, 50),
    phone: oneLine(body.phone).slice(0, 30),
    email: oneLine(body.email),
    quantity: quote ? oneLine(body.quantity).slice(0, 100) : "",
    message: String(body.message || "").trim().slice(0, 5000),
    attachment_path: "",
    attachment_name: ""
  };
  if (!TYPES.includes(row.type)) throw httpError(400, "문의 유형을 선택해주세요.");
  if (quote && (!row.product || !row.quantity)) throw httpError(400, "희망 제작 제품과 제작수량을 입력해주세요.");
  if (!row.name || !row.message) throw httpError(400, "성함과 문의내용을 입력해주세요.");
  if (!/^[0-9+()\-\s.]{7,30}$/.test(row.phone)) throw httpError(400, "연락처를 확인해주세요.");
  if (!isEmail(row.email)) throw httpError(400, "이메일 주소를 확인해주세요.");
  if (body.agree !== true) throw httpError(400, "개인정보 수집 및 이용에 동의해주세요.");
  if (body.attachment_path) {
    if (body.attachment_sig !== signPath(String(body.attachment_path))) throw httpError(400, "첨부파일을 다시 선택해주세요.");
    row.attachment_path = String(body.attachment_path);
    row.attachment_name = oneLine(body.attachment_name).slice(0, 200);
  }
  await rateLimit(req, "send", 5);

  const [saved] = await supabase("/rest/v1/inquiries", { method: "POST", headers: { Prefer: "return=representation" }, body: row });

  // 메일이 실패해도 문의는 이미 저장됨 → 관리자 페이지에 "알림 메일 실패"로 표시
  try {
    const lines = [["작성 언어", row.lang === "ko" ? "" : LANGS[row.lang]], ["문의 유형", row.type], ["희망 제작 제품", row.product], ["성함", row.name], ["연락처", row.phone], ["이메일", row.email], ["제작수량", row.quantity], ["첨부파일", row.attachment_name], ["문의내용", row.message]].filter((l) => l[1]);
    await sendMail({
      to: env("INQUIRY_TO"),
      replyTo: row.email,
      subject: `[홈페이지 문의] ${row.type} - ${row.name}`,
      text: lines.map((l) => l.join(": ")).join("\n") + "\n\n첨부파일 확인과 답장은 홈페이지 관리자 페이지(/admin)에서 할 수 있습니다.",
      html: `<div style="font-family:sans-serif;font-size:15px;line-height:1.6;color:#191919"><h2 style="color:#010887;font-size:20px">홈페이지 문의가 접수되었습니다.</h2><table style="border-collapse:collapse;width:100%;max-width:640px">${lines
        .map((l) => `<tr><th style="text-align:left;vertical-align:top;padding:10px 16px 10px 0;border-top:1px solid #e3e5ec;white-space:nowrap">${l[0]}</th><td style="padding:10px 0;border-top:1px solid #e3e5ec;white-space:pre-wrap">${escapeHtml(l[1])}</td></tr>`)
        .join("")}</table><p style="color:#757589">첨부파일 확인과 답장은 홈페이지 관리자 페이지(/admin)에서 할 수 있습니다.</p></div>`
    });
  } catch (err) {
    console.error("알림 메일 실패", err.message, err.detail || "");
    await supabase("/rest/v1/inquiries?id=eq." + saved.id, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: { mail_error: err.message } }).catch(() => {});
  }
  return { ok: true };
});
