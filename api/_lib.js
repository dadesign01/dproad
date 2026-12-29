/* =========================================================
   DPROAD — api/_lib.js (서버 함수 공통 도구)
   Vercel 환경변수 (Settings → Environment Variables)
     SUPABASE_URL               Supabase 프로젝트 URL
     SUPABASE_SERVICE_ROLE_KEY  service_role(secret) 키 — 절대 공개 금지
     RESEND_API_KEY             Resend API 키 (메일 발송)
     MAIL_FROM                  발신 주소  예) 디피로드 <noreply@dproad.com>  ※ Resend 에서 인증한 도메인
     INQUIRY_TO                 문의 알림을 받을 주소  예) dproad@dproad.com
   ========================================================= */
"use strict";
const crypto = require("crypto");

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

async function sendMail({ to, replyTo, subject, html, text }) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: "Bearer " + env("RESEND_API_KEY"), "Content-Type": "application/json" },
    body: JSON.stringify({ from: env("MAIL_FROM"), to: [to], reply_to: replyTo, subject: oneLine(subject).slice(0, 200), html, text })
  });
  if (!res.ok) throw Object.assign(new Error("mail " + res.status), { detail: (await res.text()).slice(0, 500) });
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

module.exports = { env, httpError, supabase, sendMail, oneLine, escapeHtml, isEmail, signPath, rateLimit, post };
