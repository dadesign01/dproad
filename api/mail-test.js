/* POST /api/mail-test — 관리자 설정 화면의 "테스트 메일 보내기" (로그인한 관리자만) */
"use strict";
const { httpError, sendMail, inquiryRecipients, requireAdmin, mailReason, post } = require("./_lib");

module.exports = post(async (req) => {
  await requireAdmin(req);
  const to = await inquiryRecipients();
  try {
    await sendMail({
      to,
      subject: "[디피로드 홈페이지] 테스트 메일입니다.",
      text: "문의 알림 메일이 정상적으로 설정되었습니다.\n홈페이지에 문의가 접수되면 이 주소로 알려드립니다."
    });
  } catch (err) {
    console.error("테스트 메일 실패", err.message);
    throw httpError(502, mailReason(err));
  }
  return { ok: true, to };
});
