/* =========================================================
   DPROAD — config.js (Supabase 연결 정보)
   - Supabase 프로젝트를 만든 뒤 아래 두 값만 채우면 실데이터로 전환됩니다.
     (Supabase 대시보드 → Project Settings → API)
   - anon(publishable) key 는 공개되어도 되는 키입니다.
     ※ service_role(secret) key 는 절대 이 파일에 넣지 마세요. Vercel 환경변수에만 넣습니다.
   - 비워두면: localhost 에서는 "로컬 미리보기 모드"(이 브라우저에만 저장)로 동작합니다.
   ========================================================= */
window.DPROAD_CONFIG = {
  supabaseUrl: "https://sosrglhiepiwxurupeqb.supabase.co",
  supabaseAnonKey: "sb_publishable_wFJznGkv7xbegGMNGiVVnQ_E62FH2ly",
  adminDomain: "dproad.com"      // 관리자 아이디 뒤에 붙는 주소: dproad_admin → dproad_admin@dproad.com
};
