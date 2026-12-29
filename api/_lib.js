/* =========================================================
   DPROAD — api/_lib.js (서버 함수 공통 도구)
   Vercel 환경변수 (Settings → Environment Variables)
     SUPABASE_URL               Supabase 프로젝트 URL
     SUPABASE_SERVICE_ROLE_KEY  service_role(secret) 키 — 절대 공개 금지
     SMTP_HOST                  메일 서버  예) smtp.gmail.com · smtp.naver.com · smtp.worksmobile.com · smtps.hiworks.com
     SMTP_PORT                  465 (선택, 기본 465)
     SMTP_USER                  보내는 메일 주소
     SMTP_PASS                  그 계정의 앱 비밀번호 — 절대 공개 금지
     MAIL_FROM                  보내는 사람 표시 (선택)  예) 디피로드 <보내는주소>
   문의 알림을 받을 주소는 관리자 페이지 → 설정에서 바꿉니다.
   ========================================================= */
"use strict";
const crypto = require("crypto");
const nodemailer = require("nodemailer");

const env = (key) => {
  const value = (process.env[key] || "").trim();
  if (!value) throw Object.assign(new Error("서버 설정이 완료되지 않았습니다."), { status: 503, detail: "missing env " + key });
  return value;
};

/** 사용자에게 그대로 보여줘도 되는 오류 */
const httpError = (status, message) => Object.assign(new Error(message), { status, expose: true });

async function supabase(path, { method = "GET", body, headers = {}, token } = {}) {
  const key = env("SUPABASE_SERVICE_ROLE_KEY");
  const auth = token || (key.startsWith("sb_") ? null : key);   // 새 형식(sb_secret_) 키는 apikey 헤더만 사용
  const res = await fetch(env("SUPABASE_URL").replace(/\/+$/, "") + path, {
    method,
    headers: { apikey: key, "Content-Type": "application/json", ...(auth ? { Authorization: "Bearer " + auth } : {}), ...headers },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const text = await res.text();
  if (!res.ok) throw Object.assign(new Error("supabase " + res.status), { detail: text.slice(0, 500), upstream: res.status });
  return text ? JSON.parse(text) : null;
}

/** 회사 메일 계정(SMTP)으로 발송. attachments: [{ filename, content }] */
async function sendMail({ to, replyTo, subject, html, text, attachments }) {
  const user = env("SMTP_USER");
  const port = Number(process.env.SMTP_PORT || 465);
  const transporter = nodemailer.createTransport({
    host: env("SMTP_HOST"), port, secure: port === 465, requireTLS: port !== 465,
    auth: { user, pass: env("SMTP_PASS") },
    connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 30000
  });
  try {
    await transporter.sendMail({
      from: (process.env.MAIL_FROM || "").trim() || { name: "디피로드 홈페이지", address: user },
      to, replyTo, subject: oneLine(subject).slice(0, 200), html, text, attachments
    });
  } finally {
    transporter.close();
  }
}

/** 관리자 화면에 보여줄 발송 실패 이유 */
const mailReason = (err) =>
  err.expose ? err.message
    : err.status === 503 ? "메일 계정 설정이 없습니다. (Vercel 환경변수 SMTP_HOST · SMTP_USER · SMTP_PASS)"
    : err.code === "EAUTH" ? "메일 계정 로그인에 실패했습니다. 메일 주소와 앱 비밀번호를 확인해주세요."
    : ["ECONNECTION", "ETIMEDOUT", "ESOCKET", "EDNS", "ENOTFOUND"].includes(err.code) ? "메일 서버에 연결하지 못했습니다. SMTP_HOST 와 SMTP_PORT 를 확인해주세요."
    : "메일 발송에 실패했습니다. " + oneLine(err.message).slice(0, 200);

/** 문의 알림을 받을 주소 (관리자 페이지 → 설정, 쉼표로 여러 명) */
async function inquiryRecipients() {
  const rows = await supabase("/rest/v1/site_settings?select=value&key=eq.inquiry_email");
  const list = String((rows[0] && rows[0].value) || "").split(/[,;\s]+/).filter(isEmail);
  if (!list.length) throw httpError(400, "받는 이메일이 없습니다. 관리자 페이지 → 설정에서 입력해주세요.");
  return list;
}

/** 로그인한 관리자인지 확인 */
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

const oneLine = (v) => String(v || "").replace(/[\r\n\t]+/g, " ").trim();
const escapeHtml = (v) => String(v || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const isEmail = (v) => /^[^\s@<>"(),;:]+@[^\s@<>"(),;:]+\.[a-z]{2,}$/i.test(v) && v.length <= 200;

/** 서버가 발급한 첨부 경로인지 확인하기 위한 서명 */
const signPath = (path) => crypto.createHmac("sha256", env("SUPABASE_SERVICE_ROLE_KEY")).update("inquiry-file:" + path).digest("hex");

/** 같은 IP에서 10분에 limit 회까지만 허용 (IP 원문은 저장하지 않음) */
async function rateLimit(req, scope, limit) {
  const ip = String(req.headers["x-real-ip"] || req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "unknown";
  const hash = scope + ":" + crypto.createHmac("sha256", env("SUPABASE_SERVICE_ROLE_KEY")).update(ip).digest("hex").slice(0, 32);
  const since = encodeURIComponent(new Date(Date.now() - 10 * 60 * 1000).toISOString());
  const rows = await supabase(`/rest/v1/inquiry_hits?select=id&ip_hash=eq.${encodeURIComponent(hash)}&created_at=gte.${since}&limit=${limit}`);
  if (rows.length >= limit) throw httpError(429, "짧은 시간에 여러 번 접수되었습니다. 잠시 후 다시 시도해주세요.");
  await supabase("/rest/v1/inquiry_hits", { method: "POST", headers: { Prefer: "return=minimal" }, body: { ip_hash: hash } });
}

/** POST 전용 핸들러 래퍼: 오류 응답 형식 통일 */
const post = (handler) => async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ message: "허용되지 않은 요청입니다." });
  try {
    const body = req.body && typeof req.body === "object" ? req.body : {};
    return res.status(200).json(await handler(req, body));
  } catch (err) {
    console.error(err.message, err.detail || "");
    const known = err.expose || err.status === 503;
    return res.status(known ? err.status : 500).json({ message: known ? err.message : "처리 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요." });
  }
};

module.exports = { env, httpError, supabase, sendMail, mailReason, inquiryRecipients, requireAdmin, oneLine, escapeHtml, isEmail, signPath, rateLimit, post };
