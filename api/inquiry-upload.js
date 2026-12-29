/* POST /api/inquiry-upload — 첨부파일을 저장소에 직접 올릴 수 있는 1회용 URL 발급
   (Vercel 함수는 4.5MB 까지만 받을 수 있어 파일은 브라우저 → Supabase 로 바로 전송) */
"use strict";
const crypto = require("crypto");
const { env, httpError, supabase, signPath, rateLimit, post } = require("./_lib");

const MAX_SIZE = 50 * 1024 * 1024;
const ALLOWED = ["ai", "psd", "pdf", "png", "jpg", "jpeg", "webp", "eps", "tif", "tiff", "zip"];

module.exports = post(async (req, body) => {
  const ext = (String(body.name || "").match(/\.([a-z0-9]{1,5})$/i) || [])[1];
  if (!ext || !ALLOWED.includes(ext.toLowerCase())) throw httpError(400, "첨부할 수 없는 파일 형식입니다. (" + ALLOWED.join(", ") + ")");
  if (!(Number(body.size) > 0) || Number(body.size) > MAX_SIZE) throw httpError(400, "첨부파일은 50MB 이하만 가능합니다. 큰 파일은 메일로 보내주세요.");
  await rateLimit(req, "file", 10);

  const path = new Date().toISOString().slice(0, 7) + "/" + crypto.randomUUID() + "." + ext.toLowerCase();
  const signed = await supabase("/storage/v1/object/upload/sign/inquiry-files/" + path, { method: "POST", body: {} });
  return { path, sig: signPath(path), uploadUrl: env("SUPABASE_URL").replace(/\/+$/, "") + "/storage/v1" + signed.url };
});
