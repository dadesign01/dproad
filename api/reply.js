/* POST /api/reply — 관리자 페이지에서 문의자에게 답장 메일 발송 (로그인한 관리자만) */
"use strict";
const { env, httpError, supabase, sendMail, oneLine, escapeHtml, post } = require("./_lib");

// 문의가 작성된 언어에 맞춘 메일 하단 문구
const MAIL = {
  ko: { original: "문의하신 내용", address: "대구광역시 북구 3공단로 173. 2층 디피로드", tel: "TEL 053-294-2775 / FAX 053-294-2776" },
  ja: { original: "お問い合わせ内容", address: "大韓民国 大邱広域市 北区 3工団路 173 2階 DPROAD", tel: "TEL +82-53-294-2775 / FAX +82-53-294-2776" },
  en: { original: "Your inquiry", address: "2F, 173 3gongdan-ro, Buk-gu, Daegu, Republic of Korea", tel: "TEL +82-53-294-2775 / FAX +82-53-294-2776" }
};

async function requireAdmin(req) {
  const token = String(req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  if (!token) throw httpError(401, "로그인이 필요합니다.");
  let user;
  try {
    user = await supabase("/auth/v1/user", { token });
  } catch (err) {
    throw httpError(401, "로그인이 만료되었습니다. 다시 로그인해주세요.");
  }
  const rows = await supabase("/rest/v1/admins?select=user_id&user_id=eq." + encodeURIComponent(user.id));
  if (!rows.length) throw httpError(403, "관리자 권한이 없습니다.");
  return user;
}

module.exports = post(async (req, body) => {
  const user = await requireAdmin(req);
  const id = String(body.inquiry_id || "");
  const subject = oneLine(body.subject).slice(0, 200);
  const message = String(body.body || "").trim().slice(0, 10000);
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw httpError(400, "문의를 찾을 수 없습니다.");
  if (!subject || !message) throw httpError(400, "제목과 내용을 입력해주세요.");

  // 받는 주소는 요청값이 아니라 DB에 저장된 문의자의 이메일만 사용
  const [inquiry] = await supabase("/rest/v1/inquiries?select=id,name,email,message,lang&id=eq." + id);
  if (!inquiry) throw httpError(404, "문의를 찾을 수 없습니다.");
  if (!inquiry.email) throw httpError(400, "이메일이 없는 문의입니다.");
  const mail = MAIL[inquiry.lang] || MAIL.ko;

  try {
    await sendMail({
      to: inquiry.email,
      replyTo: env("INQUIRY_TO"),
      subject,
      text: `${message}\n\n----- ${mail.original} -----\n${inquiry.message}`,
      html: `<div style="font-family:sans-serif;font-size:15px;line-height:1.7;color:#191919;max-width:640px"><div style="white-space:pre-wrap">${escapeHtml(message)}</div><div style="margin-top:32px;padding:16px 20px;background:#f0f1f4;border-radius:10px;color:#555b6e;font-size:14px"><strong>${mail.original}</strong><div style="white-space:pre-wrap;margin-top:8px">${escapeHtml(inquiry.message)}</div></div><p style="margin-top:32px;color:#010887;font-size:13px"><strong style="color:#ff710c">DPROAD</strong><br>${mail.address}<br>${mail.tel}</p></div>`
    });
  } catch (err) {
    console.error("답장 메일 실패", err.message, err.detail || "");
    throw httpError(502, "메일을 보내지 못했습니다. 메일 발송 설정을 확인해주세요.");
  }

  // 메일은 이미 발송됨 → 기록이 실패해도 오류로 응답하지 않음 (같은 답장이 두 번 나가는 것 방지)
  try {
    await supabase("/rest/v1/inquiry_replies", { method: "POST", headers: { Prefer: "return=minimal" }, body: { inquiry_id: id, subject, body: message, sent_to: inquiry.email, sent_by: user.id } });
    await supabase("/rest/v1/inquiries?id=eq." + id, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: { status: "replied" } });
  } catch (err) {
    console.error("답장 기록 실패", err.message, err.detail || "");
    return { ok: true, warning: "메일은 보냈지만 답장 기록을 저장하지 못했습니다. 다시 보내지 마세요." };
  }
  return { ok: true };
});
