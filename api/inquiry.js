/* POST /api/inquiry — 문의 접수: DB 저장 + 담당자에게 알림 메일 */
"use strict";
const { env, httpError, supabase, sendMail, mailReason, inquiryRecipients, oneLine, escapeHtml, isEmail, signPath, rateLimit, post } = require("./_lib");

const LANGS = { ko: "한국어", ja: "일본어", en: "영어" };
const TYPES = ["견적 문의", "전사지", "잉크", "코팅제", "기타"];

const MAX_ATTACH = 15 * 1024 * 1024;      // 이보다 큰 첨부는 메일에 붙이지 않고 관리자 페이지에서 확인

/** 메일에 붙일 첨부파일. 너무 크거나 받지 못하면 안내 문구만 */
async function mailAttachment(row) {
  if (!row.attachment_path) return { note: "", files: [] };
  const key = env("SUPABASE_SERVICE_ROLE_KEY");
  const res = await fetch(env("SUPABASE_URL").replace(/\/+$/, "") + "/storage/v1/object/inquiry-files/" + row.attachment_path, {
    headers: { apikey: key, ...(key.startsWith("sb_") ? {} : { Authorization: "Bearer " + key }) }
  }).catch(() => null);
  if (!res || !res.ok || Number(res.headers.get("content-length")) > MAX_ATTACH) {
    return { note: row.attachment_name + " (관리자 페이지에서 내려받아주세요)", files: [] };
  }
  const content = Buffer.from(await res.arrayBuffer());
  if (content.length > MAX_ATTACH) return { note: row.attachment_name + " (용량이 커서 관리자 페이지에서 내려받아주세요)", files: [] };
  return { note: row.attachment_name + " (메일에 첨부됨)", files: [{ filename: row.attachment_name, content }] };
}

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
    const to = await inquiryRecipients();
    const attachment = await mailAttachment(row);
    const lines = [["작성 언어", row.lang === "ko" ? "" : LANGS[row.lang]], ["문의 유형", row.type], ["희망 제작 제품", row.product], ["성함", row.name], ["연락처", row.phone], ["이메일", row.email], ["제작수량", row.quantity], ["첨부파일", attachment.note], ["문의내용", row.message]].filter((l) => l[1]);
    await sendMail({
      to,
      replyTo: row.email,
      subject: `[${row.name}]새로운 문의가 접수되었습니다.`,
      attachments: attachment.files,
      text: lines.map((l) => l.join(": ")).join("\n") + "\n\n이 메일에 답장하면 문의하신 분에게 바로 전달됩니다. 문의 내역은 홈페이지 관리자 페이지(/admin)에서도 볼 수 있습니다.",
      html: `<div style="font-family:sans-serif;font-size:15px;line-height:1.6;color:#191919"><h2 style="color:#010887;font-size:20px">홈페이지 문의가 접수되었습니다.</h2><table style="border-collapse:collapse;width:100%;max-width:640px">${lines
        .map((l) => `<tr><th style="text-align:left;vertical-align:top;padding:10px 16px 10px 0;border-top:1px solid #e3e5ec;white-space:nowrap">${l[0]}</th><td style="padding:10px 0;border-top:1px solid #e3e5ec;white-space:pre-wrap">${escapeHtml(l[1])}</td></tr>`)
        .join("")}</table><p style="color:#757589">이 메일에 답장하면 문의하신 분에게 바로 전달됩니다. 문의 내역은 홈페이지 관리자 페이지(/admin)에서도 볼 수 있습니다.</p></div>`
    });
    await supabase("/rest/v1/inquiries?id=eq." + saved.id, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: { notified_at: new Date().toISOString() } }).catch((e) => console.error("발송 시각 기록 실패", e.message));
  } catch (err) {
    console.error("알림 메일 실패", err.message, err.detail || "");
    await supabase("/rest/v1/inquiries?id=eq." + saved.id, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: { mail_error: mailReason(err) } }).catch(() => {});
  }
  return { ok: true };
});
