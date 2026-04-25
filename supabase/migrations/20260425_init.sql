-- Tutor Management ERP — initial schema
-- Run in Supabase SQL editor (or supabase db push) before first launch.

create extension if not exists "pgcrypto";

-- 1) tutors: synced from "Active 튜터" Google Sheet tab.
--    Columns mirror the sheet: id, user_id, name, birth_year, university, major,
--    gender, tutor_status, tutor_rank.
create table if not exists tutors (
  admin_tutor_id text primary key,    -- sheet "id"
  user_id        text,                -- sheet "user_id"
  name           text not null,
  birth_year     int,
  university     text,
  major          text,
  gender         text check (gender in ('MALE', 'FEMALE') or gender is null),
  admin_status   text,                -- sheet "tutor_status"
  tutor_rank     text,                -- sheet "tutor_rank"
  email          text,                -- 시트엔 없음 — 향후 admin fetch로 채움
  phone          text,
  is_active      boolean not null default true,
  raw            jsonb,
  synced_at      timestamptz not null default now()
);

-- 2) penalties: 페널티 마이그 시트(B:Q) 컬럼을 그대로 보관 + 정규화된 category/severity.
create table if not exists penalties (
  id                 uuid primary key default gen_random_uuid(),
  admin_tutor_id     text not null,
  tutor_name         text,
  user_id            text,
  user_name          text,
  subject_detail     text,
  type               text,             -- 시트 I열 — 노쇼/계도/일정 미변경 등 원문
  unique_key         text,             -- 시트 J열 (Key)
  category           text not null,    -- 정규화된 카테고리
  severity           int not null default 0,
  reason             text,             -- 자유 메모
  evidence_url       text,
  tutor_explanation  text,             -- 시트 M열 (소명 사유)
  admin_review       text,             -- 시트 N열 (소명 내용)
  issue_date         date,             -- 시트 C열 (사고 발생일)
  deadline_at        date,             -- 시트 K열 (소명 기한)
  responded_at       date,             -- 시트 L열 (응답 날짜)
  issued_by          text not null default 'harry',
  issued_at          timestamptz not null default now(),
  status             text not null default 'active'
    check (status in ('active', 'expired', 'canceled'))
);
create index if not exists penalties_admin_tutor_id_idx on penalties (admin_tutor_id);
create index if not exists penalties_status_idx          on penalties (status);
create unique index if not exists penalties_unique_key_idx
  on penalties (unique_key) where unique_key is not null;

-- 3) message_logs
create table if not exists message_logs (
  id                uuid primary key default gen_random_uuid(),
  admin_tutor_id    text not null,
  content           text not null,
  sent_via          text not null default 'admin_playwright',
  sent_by           text not null default 'harry',
  sent_at           timestamptz not null default now(),
  playwright_job_id uuid
);
create index if not exists message_logs_admin_tutor_id_idx on message_logs (admin_tutor_id);

-- 4) playwright_jobs
create table if not exists playwright_jobs (
  id              uuid primary key default gen_random_uuid(),
  operation       text not null
    check (operation in ('status_change', 'send_message', 'fetch_info')),
  admin_tutor_id  text,
  params          jsonb,
  status          text not null default 'pending'
    check (status in ('pending', 'running', 'done', 'failed')),
  result          jsonb,
  error           text,
  started_at      timestamptz not null default now(),
  finished_at     timestamptz
);
create index if not exists playwright_jobs_admin_status_idx
  on playwright_jobs (admin_tutor_id, status);

-- RLS off (개인 도구)
alter table tutors          disable row level security;
alter table penalties       disable row level security;
alter table message_logs    disable row level security;
alter table playwright_jobs disable row level security;
