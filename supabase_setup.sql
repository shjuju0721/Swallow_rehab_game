  -- ═══════════════════════════════════════════════════════════════
  -- 삼킴 운동 게임 — Supabase 표(테이블) 만들기
  --
  -- 쓰는 법: Supabase 화면 왼쪽 메뉴 "SQL Editor" → "New query" →
  --          이 파일 내용을 통째로 붙여넣고 오른쪽 아래 "Run" 누르기
  --
  -- ★ 여러 번 실행해도 안전합니다(이미 있으면 그냥 건너뜁니다).
  --    그래서 나중에 표를 고칠 때도 이 파일만 고쳐서 다시 돌리면 됩니다.
  --
  -- ★ 개인정보 원칙(스펙 §0): 실명·생년월일·연락처는 어디에도 저장하지 않습니다.
  --    환자 식별은 별명/번호(예: "환자01")뿐이라, 클라우드에는
  --    "누구인지 특정할 수 없는 수행 기록"만 남습니다.
  -- ═══════════════════════════════════════════════════════════════


  -- ═══ ① patients — 환자(사용자) ═══
  create table if not exists public.patients (
    id uuid primary key default gen_random_uuid(),  -- 내부 식별자. 자동으로 만들어지는 긴 임의 번호(사람이 볼 일 없음)
    nickname text not null unique,                  -- 별명/번호. ★unique = 같은 별명을 두 번 만들 수 없음(중복 등록 방지)
    created_at timestamptz not null default now(),  -- 등록한 시각. default now() = 안 적어 넣으면 지금 시각이 자동으로 들어감
    difficulty text not null default '기본'         -- 난이도 설정("가볍게"/"기본"/"도전"). 아직 게임에서 안 쓰고 자리만 만들어 둠
  );
    
  comment on table public.patients is '환자(사용자) — 별명만 저장. 실명·생년월일·연락처는 받지 않음';


  -- ═══ ② sessions — 게임 한 판의 기록 (★핵심 표: 모든 그래프의 재료) ═══
  -- 게임 1회 플레이 = 1행.
  -- ★게임마다 쓰는 칸이 다릅니다. 안 쓰는 칸은 비워 둡니다(null).
  --   게임 10개에 표 10개를 만들면 나중에 대시보드에서 합쳐 보기가 아주 복잡해지거든요.
  create table if not exists public.sessions (
    id uuid primary key default gen_random_uuid(),
    patient_id uuid not null                        -- 누가 한 판인가
      references public.patients(id) on delete cascade, -- ★환자 표와 연결. 환자를 지우면 그 기록도 같이 지워짐
    stage int not null,                             -- 어느 게임인가 (1~10. 1=풀숲과 구름 … 10=떠먹여주기)
    played_at timestamptz not null default now(),   -- 언제 했나 — 날짜별 추이·순응도 캘린더의 기준
    completed boolean not null default false,       -- 끝까지 마쳤나(true) / 도중에 나갔나(false)
    duration_sec int,                               -- 걸린 시간(초)

    -- ↓ 여기부터는 게임에 따라 채우거나 비워 두는 칸들
    rep_count   int,                                -- 수행 횟수 (입 벌린 횟수, 혀 내민 횟수, 기침 횟수 …)
    hold_sec    real,                               -- 유지 시간 합계(초) — 줄다리기·복어처럼 "버티는" 게임만
    left_count  int,                                -- 왼쪽 횟수 — 과일 분류(혀 좌우)
    right_count int,                                -- 오른쪽 횟수 — 〃
    up_count    int,                                -- 위 횟수 — 러너(혀 위아래)
    down_count  int,                                -- 아래 횟수 — 〃
    max_effort  real,                               -- ★그 판의 동작 최대치.
                                                    --   ★사용자 확정(2026-08-08): "연습에서 잰 값"이 아니라 **게임 중 실제로 낸 최대치**를 씁니다.
                                                    --   연습을 건너뛰고 "바로 시작"하면 예전 값이 그대로 복사돼 회복 추이가 왜곡되기 때문입니다.
                                                    --   최대치를 정의하기 애매한 게임(러너 등)은 비워 둡니다(null) — 가짜 값을 넣지 않습니다.
                                                    --   날짜별로 이으면 "게임 점수와 무관한 신체 능력 자체의 회복 곡선"이 됩니다
    stuck_step  text,                               -- 막힌 지점(떠먹여주기의 다섯 동작 중 오래 걸린 단계 이름 등)
    condition_emoji text                            -- 시작할 때 고른 컨디션("좋음"/"보통"/"나쁨"). 안 고르면 비어 있음
  );

  -- ★ 좌·우를 따로 남기는 최대치 (사용자 확정 2026-08-08 — 7번 과일 분류의 혀 좌우 가동범위)
  -- 왜 칸을 따로 두나: left_count/right_count는 "몇 번 했나"라서, "왼쪽은 똑같은데 오른쪽만 안 넘어가는"
  -- 비대칭이 안 보입니다. 뻗는 "거리"를 좌우 따로 남겨야 그 비대칭이 그래프에 드러납니다.
  -- ※ alter table ... if not exists = 이미 있으면 그냥 넘어감(이 파일을 여러 번 실행해도 안전)
  alter table public.sessions add column if not exists max_effort_left  real;
  alter table public.sessions add column if not exists max_effort_right real;

  -- ★ 기침 세기 분포 (사용자 확정 2026-08-08 — 9번 기침 볼링)
  -- 왜 따로 남기나: rep_count(총 기침 수)와 max_effort(그날 가장 센 기침)만으로는
  -- "예전엔 살살만 했는데 요즘 세게가 늘었다"는 변화가 안 보입니다. 그 변화가 곧 회복 추이라서
  -- 문서(§19)에도 "임상적으로 의미 있는 추이 데이터"로 적혀 있습니다.
  alter table public.sessions add column if not exists cough_soft int;  -- 살살 기침 횟수
  alter table public.sessions add column if not exists cough_mid  int;  -- 보통 기침 횟수
  alter table public.sessions add column if not exists cough_hard int;  -- 세게 기침 횟수

  -- ★ 복어 로켓(4번)의 보조 최대치 (사용자 확정 2026-08-08)
  -- max_effort     = 볼 너비 변화량 ← ★이 게임의 임상 목적이 "볼(협근) 훈련"이라 이쪽이 동작의 본체입니다
  -- max_effort_lip = 입술 변화량   ← 보조. 왜 같이 남기나:
  --   실측이 볼 +0.017 / 입술 +0.40 이라 **볼 값은 작아서 잡음에 묻힐 수 있습니다.**
  --   입술 값은 크고 안정적이라, 볼 그래프가 흔들려 안 읽힐 때 같은 동작을 다른 각도에서 확인할 수 있습니다.
  alter table public.sessions add column if not exists max_effort_lip real;

  comment on table public.sessions is '게임 한 판의 기록 — 대시보드(회복 추이·비대칭·순응도)의 재료';


  -- ═══ ③ surveys — 사전·중간·사후 식이 설문 ═══
  -- ★안전선(스펙 §1): 이 게임이 식이단계를 "판정"하는 게 아니라, 치료사/의사에게
  --   안내받은 단계를 그대로 "기록"만 하는 표입니다. 화면 문구도 그렇게 씁니다.
  create table if not exists public.surveys (
    id uuid primary key default gen_random_uuid(),
    patient_id uuid not null
      references public.patients(id) on delete cascade,
    answered_at timestamptz not null default now(), -- 응답한 시각
    survey_type text not null,                      -- "사전" / "중간" / "사후"
    diet_level  text,                               -- 식이단계 — ★선택지는 사용자(물리치료사)와 확정 후 채웁니다
    note        text                                -- 자유 메모(선택)
  );
  comment on table public.surveys is '식이 설문 — 치료사에게 안내받은 단계를 기록만 함(게임이 판정하지 않음)';


  -- ═══ 색인(index) — 조회를 빠르게 ═══
  -- 대시보드는 "이 환자의 기록을 최근 날짜순으로" 자주 찾게 됩니다.
  -- 미리 색인을 만들어 두면 기록이 많이 쌓여도 조회가 느려지지 않습니다.
  create index if not exists sessions_patient_played_idx
    on public.sessions (patient_id, played_at desc);
  create index if not exists surveys_patient_answered_idx
    on public.surveys (patient_id, answered_at desc);


  -- ═══════════════════════════════════════════════════════════════
  -- ★ 보안 정책 (RLS = Row Level Security)
  --
  -- 이 게임은 브라우저에서 Supabase에 직접 연결합니다. 그래서 "anon 키"가
  -- 사용자 브라우저에 그대로 드러납니다(원래 그렇게 설계된 키입니다).
  -- 즉 **그 키로 무엇까지 할 수 있는지를 여기서 정하는 것이 유일한 방어선**입니다.
  --
  -- 사용자 확정(2026-08-08): 게임이 실제로 필요한 것만 열어 둡니다.
  --   · 환자 목록 읽기 (select)
  --   · 환자 등록 / 기록 추가 / 설문 추가 (insert)
  --   · 난이도 설정 수정 (patients만 update)
  --   · 삭제(delete)는 **어디에도 허용하지 않음** → 키가 새어 나가도 쌓인 기록이 지워지지 않습니다.
  --
  -- ※ RLS는 "정책이 허용한 것만 가능"하게 동작합니다. 그래서 delete 정책을 아예 안 만들면
  --    delete는 자동으로 막힙니다(따로 금지 문장을 쓸 필요 없음).
  -- ※ 개발 중에 데이터를 지우고 싶으면 Supabase 화면의 Table Editor에서 직접 지우면 됩니다
  --    (그 화면은 모든 권한을 가진 열쇠로 접속하므로 이 정책의 영향을 받지 않습니다).
  -- ═══════════════════════════════════════════════════════════════

  alter table public.patients enable row level security;
  alter table public.sessions enable row level security;
  alter table public.surveys  enable row level security;

  -- ── patients: 읽기 · 추가 · 수정 허용 ──
  drop policy if exists "환자 목록 읽기" on public.patients;
  create policy "환자 목록 읽기" on public.patients
    for select to anon, authenticated using (true);   -- using(true) = 모든 행을 읽을 수 있음

  drop policy if exists "환자 등록" on public.patients;
  create policy "환자 등록" on public.patients
    for insert to anon, authenticated with check (true); -- with check(true) = 어떤 행이든 넣을 수 있음

  drop policy if exists "환자 설정 수정" on public.patients;
  create policy "환자 설정 수정" on public.patients
    for update to anon, authenticated using (true) with check (true); -- 난이도 설정을 바꾸기 위해

  -- ── sessions: 읽기 · 추가만 (수정·삭제 금지 = 한 번 쌓인 기록은 못 바꿈) ──
  drop policy if exists "기록 읽기" on public.sessions;
  create policy "기록 읽기" on public.sessions
    for select to anon, authenticated using (true);

  drop policy if exists "기록 추가" on public.sessions;
  create policy "기록 추가" on public.sessions
    for insert to anon, authenticated with check (true);

  -- ── surveys: 읽기 · 추가만 ──
  drop policy if exists "설문 읽기" on public.surveys;
  create policy "설문 읽기" on public.surveys
    for select to anon, authenticated using (true);

  drop policy if exists "설문 추가" on public.surveys;
  create policy "설문 추가" on public.surveys
    for insert to anon, authenticated with check (true);


  -- ═══════════════════════════════════════════════════════════════
  -- 잘 만들어졌는지 확인 (위 내용을 Run 한 뒤, 아래를 따로 실행해 보세요)
  --
  --   select tablename, rowsecurity as "RLS 켜짐"
  --     from pg_tables where schemaname = 'public' order by tablename;
  --   -- → patients / sessions / surveys 세 줄이 나오고 RLS가 전부 true면 성공
  --
  --   select tablename, policyname, cmd from pg_policies
  --    where schemaname = 'public' order by tablename, cmd;
  --   -- → 정책 7개(select 3 · insert 3 · update 1)가 보이고, delete는 하나도 없어야 정상
  --
  -- ★★ 칸이 하나도 안 빠졌는지 확인 (2026-08-08에 이걸로 사고를 한 번 겪었습니다)
  --    예전 버전 파일을 실행하면 나중에 추가한 칸이 안 생기는데, 그러면 그 게임의 기록이
  --    **화면에는 아무 표시 없이 조용히 저장 실패**합니다. 그래서 확인 쿼리를 둡니다.
  --
  --   select string_agg(missing, ', ') as "빠진 칸(없으면 성공)"
  --     from unnest(array['rep_count','hold_sec','left_count','right_count','up_count','down_count',
  --                       'max_effort','max_effort_left','max_effort_right','max_effort_lip',
  --                       'cough_soft','cough_mid','cough_hard','stuck_step','condition_emoji']) as missing
  --    where missing not in (select column_name from information_schema.columns
  --                           where table_schema='public' and table_name='sessions');
  --   -- → 결과가 비어 있으면(빈 칸) 전부 있는 것 = 성공. 이름이 나오면 그 칸이 빠진 것이니 이 파일을 다시 Run
  -- ═══════════════════════════════════════════════════════════════
