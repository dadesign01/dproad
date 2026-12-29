-- =========================================================
-- DPROAD — Supabase 스키마
-- 순서: ① Authentication → Users 에서 관리자 계정을 먼저 만들고
--       ② 이 파일 전체를 SQL Editor 에 붙여넣고 Run 하세요. (여러 번 실행해도 안전)
-- =========================================================

-- ---------- 관리자 ----------
-- 이 테이블에 등록된 계정만 관리자입니다. (맨 아래에서 등록)
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- ---------- 제품 ----------
create table if not exists public.product_categories (
  key text primary key,
  name text not null,
  intro text not null default '',
  sort int not null default 0
);

create table if not exists public.products (
  id text primary key default gen_random_uuid()::text,
  category text not null references public.product_categories (key) on update cascade,
  name text not null,
  summary text not null default '',
  description text not null default '',
  images jsonb not null default '[]',         -- [{src, fit, bg}]
  specs jsonb not null default '[]',          -- [{label, value}]
  detail_blocks jsonb not null default '[]',  -- [{type:'image',src} | {type:'text',text}]
  guide_title text not null default '',
  guides jsonb not null default '[]',         -- [{title, items[]}]
  sort int not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.products add column if not exists type text not null default '';   -- 제품 종류 (js/seed.js 의 types)
create index if not exists products_category_idx on public.products (category, sort);

-- ---------- 공지 ----------
create table if not exists public.notices (
  id text primary key default gen_random_uuid()::text,
  label text not null default '공지',
  title text not null,
  body text not null default '',
  posted_on date,
  sort int not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now()
);

-- ---------- 연혁 (기업 소개) ----------
create table if not exists public.history (
  id text primary key default gen_random_uuid()::text,
  year int not null unique,
  items jsonb not null default '[]',         -- ["내용", ...]
  i18n jsonb not null default '{}',          -- { "ja": {items: []}, "en": {items: []} }
  published boolean not null default true,
  created_at timestamptz not null default now()
);

-- ---------- 게시판 ----------
-- 관리자 페이지에서 추가하는 게시판. 공개하면 홈페이지 커뮤니티 메뉴에 자동으로 나옵니다.
create table if not exists public.boards (
  id text primary key check (id ~ '^[a-z][a-z0-9_]{1,19}$'),
  name text not null,
  type text not null default 'list' check (type in ('list', 'gallery')),
  i18n jsonb not null default '{}',          -- { "ja": {name}, "en": {name} }
  sort int not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists public.posts (
  id text primary key default gen_random_uuid()::text,
  board text not null references public.boards (id) on delete cascade,
  title text not null,
  body text not null default '',
  images jsonb not null default '[]',        -- [{src, fit, bg}]
  i18n jsonb not null default '{}',          -- { "ja": {title, body}, "en": {...} }
  pinned boolean not null default false,
  published boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists posts_board_idx on public.posts (board, pinned desc, created_at desc);

-- ---------- 문의 ----------
create table if not exists public.inquiries (
  id uuid primary key default gen_random_uuid(),
  type text not null,
  product text not null default '',
  name text not null,
  phone text not null,
  email text not null,
  quantity text not null default '',
  message text not null,
  attachment_path text not null default '',
  attachment_name text not null default '',
  status text not null default 'new' check (status in ('new', 'replied', 'closed')),
  mail_error text not null default '',        -- 알림 메일 발송 실패 시 사유
  created_at timestamptz not null default now()
);
create index if not exists inquiries_created_idx on public.inquiries (created_at desc);

create table if not exists public.inquiry_replies (
  id uuid primary key default gen_random_uuid(),
  inquiry_id uuid not null references public.inquiries (id) on delete cascade,
  subject text not null,
  body text not null,
  sent_to text not null,
  sent_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists inquiry_replies_inquiry_idx on public.inquiry_replies (inquiry_id);

-- ---------- 다국어 ----------
-- i18n: { "ja": {name, summary, ...}, "en": {...} }  비어 있는 항목은 한국어로 표시
alter table public.product_categories add column if not exists i18n jsonb not null default '{}';
alter table public.products add column if not exists i18n jsonb not null default '{}';
alter table public.notices add column if not exists i18n jsonb not null default '{}';
alter table public.inquiries add column if not exists lang text not null default 'ko' check (lang in ('ko', 'ja', 'en'));  -- 문의가 작성된 언어

alter table public.inquiries add column if not exists notified_at timestamptz;      -- 알림 메일을 보낸 시각

-- ---------- 설정 ----------
-- inquiry_email : 문의 알림을 받을 이메일 (관리자 페이지 → 설정, 쉼표로 여러 명)
create table if not exists public.site_settings (
  key text primary key,
  value text not null default ''
);

-- 도배 방지용 접수 기록 (IP는 해시로만 저장)
create table if not exists public.inquiry_hits (
  id bigint generated always as identity primary key,
  ip_hash text not null,
  created_at timestamptz not null default now()
);
create index if not exists inquiry_hits_idx on public.inquiry_hits (ip_hash, created_at);

-- ---------- 권한 (RLS) ----------
alter table public.admins enable row level security;              -- 정책 없음 = 외부 접근 불가
alter table public.product_categories enable row level security;
alter table public.products enable row level security;
alter table public.notices enable row level security;
alter table public.history enable row level security;
alter table public.boards enable row level security;
alter table public.posts enable row level security;
alter table public.inquiries enable row level security;
alter table public.inquiry_replies enable row level security;
alter table public.site_settings enable row level security;       -- 관리자만
alter table public.inquiry_hits enable row level security;        -- 서버 함수만 사용

revoke all on public.site_settings, public.admins, public.inquiries, public.inquiry_replies, public.inquiry_hits from anon;
revoke all on public.admins, public.inquiry_hits from authenticated;
grant select on public.product_categories, public.products, public.notices, public.history, public.boards, public.posts to anon;
grant select, insert, update, delete on public.product_categories, public.products, public.notices, public.history, public.boards, public.posts to authenticated;
grant select, insert, update, delete on public.inquiries, public.site_settings to authenticated;
grant select on public.inquiry_replies to authenticated;
grant all on all tables in schema public to service_role;
grant usage on all sequences in schema public to service_role;

drop policy if exists "누구나 카테고리 조회" on public.product_categories;
create policy "누구나 카테고리 조회" on public.product_categories for select to anon, authenticated using (true);
drop policy if exists "관리자 카테고리 관리" on public.product_categories;
create policy "관리자 카테고리 관리" on public.product_categories for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists "누구나 공개 제품 조회" on public.products;
create policy "누구나 공개 제품 조회" on public.products for select to anon, authenticated using (published);
drop policy if exists "관리자 제품 관리" on public.products;
create policy "관리자 제품 관리" on public.products for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists "누구나 공개 공지 조회" on public.notices;
create policy "누구나 공개 공지 조회" on public.notices for select to anon, authenticated using (published);
drop policy if exists "관리자 공지 관리" on public.notices;
create policy "관리자 공지 관리" on public.notices for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists "누구나 공개 연혁 조회" on public.history;
create policy "누구나 공개 연혁 조회" on public.history for select to anon, authenticated using (published);
drop policy if exists "관리자 연혁 관리" on public.history;
create policy "관리자 연혁 관리" on public.history for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists "누구나 공개 게시판 조회" on public.boards;
create policy "누구나 공개 게시판 조회" on public.boards for select to anon, authenticated using (published);
drop policy if exists "관리자 게시판 관리" on public.boards;
create policy "관리자 게시판 관리" on public.boards for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- 비공개 게시판의 글은 글이 공개여도 보이지 않음
drop policy if exists "누구나 공개 게시글 조회" on public.posts;
create policy "누구나 공개 게시글 조회" on public.posts for select to anon, authenticated
  using (published and exists (select 1 from public.boards b where b.id = board and b.published));
drop policy if exists "관리자 게시글 관리" on public.posts;
create policy "관리자 게시글 관리" on public.posts for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists "관리자 설정 관리" on public.site_settings;
create policy "관리자 설정 관리" on public.site_settings for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- 문의는 관리자만 조회·직접 등록. 홈페이지 접수는 서버 함수(service_role)로만 가능
drop policy if exists "관리자 문의 등록" on public.inquiries;
create policy "관리자 문의 등록" on public.inquiries for insert to authenticated with check ((select public.is_admin()));
drop policy if exists "관리자 문의 조회" on public.inquiries;
create policy "관리자 문의 조회" on public.inquiries for select to authenticated using ((select public.is_admin()));
drop policy if exists "관리자 문의 수정" on public.inquiries;
create policy "관리자 문의 수정" on public.inquiries for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists "관리자 문의 삭제" on public.inquiries;
create policy "관리자 문의 삭제" on public.inquiries for delete to authenticated using ((select public.is_admin()));
drop policy if exists "관리자 답장 조회" on public.inquiry_replies;
create policy "관리자 답장 조회" on public.inquiry_replies for select to authenticated using ((select public.is_admin()));

-- ---------- 파일 저장소 ----------
-- site-images   : 제품 이미지 (공개)
-- inquiry-files : 문의 첨부파일 (비공개, 관리자만 다운로드)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-images', 'site-images', true, 20971520, array['image/png', 'image/jpeg', 'image/webp', 'image/gif'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
insert into storage.buckets (id, name, public, file_size_limit)
values ('inquiry-files', 'inquiry-files', false, 52428800)
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit;

drop policy if exists "관리자 제품 이미지 관리" on storage.objects;
create policy "관리자 제품 이미지 관리" on storage.objects for all to authenticated
  using (bucket_id = 'site-images' and (select public.is_admin()))
  with check (bucket_id = 'site-images' and (select public.is_admin()));
drop policy if exists "관리자 첨부파일 조회" on storage.objects;
create policy "관리자 첨부파일 조회" on storage.objects for select to authenticated
  using (bucket_id = 'inquiry-files' and (select public.is_admin()));

-- ---------- 관리자 등록 ----------
-- 로그인 아이디 dproad_admin = 계정 이메일 dproad_admin@dproad.com (js/config.js 의 adminDomain)
insert into public.admins (user_id)
select id from auth.users where email = 'dproad_admin@dproad.com'
on conflict do nothing;

-- 새 테이블·항목을 API 에 바로 반영
notify pgrst, 'reload schema';

-- 결과가 1 이면 관리자 등록 완료, 0 이면 계정을 만든 뒤 이 파일을 다시 실행하세요.
select count(*) as admin_count from public.admins;
