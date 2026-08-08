// ═══════════════════════════════════════════════
// supabase-config.example.js — "이런 모양으로 만들면 된다"는 본보기 파일
//
// 진짜 값이 든 supabase-config.js 는 깃허브에 안 올라가므로(키 보호),
// 저장소를 새로 받은 컴퓨터에는 이 본보기만 있습니다.
//
// ── 새 컴퓨터에서 할 일 ──
//   1. 이 파일을 같은 폴더에 복사하고 이름을 supabase-config.js 로 바꾸기
//   2. Supabase 화면 → 톱니(Project Settings) → API 에서
//      Project URL 과 anon public 키(최신 화면은 Publishable key)를 복사해 아래에 채우기
//   3. 표(테이블)가 아직 없으면 프로젝트 폴더의 supabase_setup.sql 을
//      Supabase 의 SQL Editor 에 붙여넣고 Run
//
// ⚠ service_role(secret) 키는 절대 넣지 마세요 — 모든 권한을 가진 열쇠입니다.
// ═══════════════════════════════════════════════

export const SUPABASE_URL = "https://여기에-내-프로젝트-주소.supabase.co";
export const SUPABASE_ANON_KEY = "여기에-anon-public-키";
