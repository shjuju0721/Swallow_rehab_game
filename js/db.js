// ═══════════════════════════════════════════════
// db.js — Supabase(클라우드 데이터베이스)와 이야기하는 창구
//
// ★이 파일의 가장 중요한 약속 (스펙 §3·§5):
//   **저장이 게임을 방해하지 않는다.**
//   인터넷이 끊겼든 설정이 없든, 여기 있는 함수들은 절대 오류를 밖으로 던지지 않고
//   "안 됐어요"라는 결과만 조용히 돌려줍니다. 게임은 그대로 계속됩니다.
//
// 지금 단계(2단계): 연결 + 테스트 저장/조회까지.
//   환자 선택 화면(3단계)·세션 저장(4단계)은 이 파일에 이어서 붙입니다.
// ═══════════════════════════════════════════════

// supabase-js 라이브러리를 어디서 가져올지 — 인터넷 주소(CDN)에서 바로 받아 씁니다.
// 이 프로젝트는 npm(빌드 도구)을 안 쓰기 때문에, tfjs를 CDN으로 불러오는 것과 같은 방식입니다.
const SUPABASE_LIB = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

let client = null;        // 연결 객체(한 번 만들면 계속 재사용)
let noConfig = false;     // 설정 파일이 아예 없는가 — 이 경우엔 다시 시도해도 소용없으니 기억해 둠
let lastError = "";       // 가장 최근 실패 이유(확인용. 화면에는 안 띄웁니다)

// ── 연결 객체 얻기(없으면 만들어서) ──
// 성공하면 연결 객체를, 실패하면 null을 돌려줍니다. ★절대 오류를 던지지 않습니다.
export async function getDb() {
  if (client) return client;                      // 이미 만들어 뒀으면 그대로 재사용
  if (noConfig) return null;                      // 설정 파일이 없는 건 다시 시도해도 똑같으니 바로 포기

  try {
    // ① 내 주소·키 읽기. ★import()를 "함수 안에서" 쓰는 이유:
    //    supabase-config.js는 깃허브에 안 올라가는 파일이라 없을 수도 있는데,
    //    파일 맨 위에서 import 하면 파일이 없을 때 main.js까지 통째로 멈춰서 게임이 아예 안 켜집니다.
    let cfg;
    try {
      cfg = await import("./supabase-config.js");
    } catch (e) {
      noConfig = true;                            // 설정 파일 자체가 없음
      lastError = "supabase-config.js 파일이 없습니다(supabase-config.example.js를 복사해 만드세요)";
      console.warn("[db] " + lastError);
      return null;
    }

    const url = (cfg.SUPABASE_URL || "").trim();  // 앞뒤 공백은 붙여넣다 딸려오기 쉬워서 미리 잘라냄
    const key = (cfg.SUPABASE_ANON_KEY || "").trim();
    if (!url || !key) {                           // 따옴표 안이 아직 비어 있으면
      noConfig = true;
      lastError = "supabase-config.js에 주소나 키가 비어 있습니다";
      console.warn("[db] " + lastError);
      return null;
    }

    // ② 라이브러리 받아오기(처음 한 번만 실제로 내려받고, 다음부터는 브라우저가 기억해 둔 걸 씁니다)
    const { createClient } = await import(SUPABASE_LIB);

    // ③ 연결 객체 만들기
    client = createClient(url, key, {
      auth: { persistSession: false },            // 로그인 기능을 안 쓰므로 세션을 저장하지 않음(노인 친화 = 비밀번호 없음)
    });
    return client;
  } catch (e) {
    lastError = String(e && e.message ? e.message : e); // 인터넷이 끊겼거나 CDN을 못 받아온 경우
    console.warn("[db] 연결 실패:", lastError);
    return null;                                  // ★게임은 그대로 계속됩니다
  }
}

// ── 지금 연결이 되는 상태인가?(확인용) ──
export function getDbError() {
  return lastError;                               // 마지막 실패 이유(없으면 빈 글자)
}

// ═══ [3단계] 환자(별명) 다루기 ═══
// ★모든 함수는 { ok: true/false, ... } 모양으로 돌려줍니다 — 오류를 밖으로 던지지 않기 위해서예요.
//   화면 쪽(main.js)은 ok만 보고 "됐다/안 됐다"를 판단하면 되고, 안 돼도 게임은 계속됩니다.

// ── 등록된 별명 목록 가져오기(오래된 순) ──
export async function listPatients() {
  const db = await getDb();
  if (!db) return { ok: false, reason: lastError, list: [] };
  const r = await db.from("patients")
    .select("id, nickname")                       // 필요한 두 칸만(적게 받을수록 빠름)
    .order("created_at", { ascending: true });    // 먼저 등록한 사람이 위로
  if (r.error) {
    lastError = r.error.message;
    console.warn("[db] 환자 목록 실패:", lastError);
    return { ok: false, reason: lastError, list: [] };
  }
  return { ok: true, list: r.data };
}

// ── 새 별명 등록하기 ──
// 성공하면 { ok:true, patient:{id, nickname} }.
// ★같은 별명이 이미 있으면(표의 unique 규칙) 오류로 보지 않고 "그 사람"을 그대로 돌려줍니다.
//   어르신이 예전에 만든 별명을 다시 입력했을 때 "이미 있습니다"로 막으면 당황스러우니까요.
export async function addPatient(nickname) {
  const name = String(nickname || "").trim();     // 앞뒤 공백 제거(실수로 눌린 띄어쓰기 정리)
  if (!name) return { ok: false, reason: "별명을 입력해주세요" };

  const db = await getDb();
  if (!db) return { ok: false, reason: lastError };

  const ins = await db.from("patients")
    .insert({ nickname: name })
    .select("id, nickname")
    .single();                                    // 한 줄만 돌려받기
  if (!ins.error) return { ok: true, patient: ins.data, isNew: true };

  // 여기 왔다 = 넣기가 실패함. 이미 있는 별명이어서일 수도 있으니 한 번 찾아봅니다.
  const found = await db.from("patients")
    .select("id, nickname")
    .eq("nickname", name)                         // 별명이 정확히 같은 사람
    .maybeSingle();                               // 없으면 null(오류 아님)
  if (found.data) return { ok: true, patient: found.data, isNew: false };

  lastError = ins.error.message;
  console.warn("[db] 환자 등록 실패:", lastError);
  return { ok: false, reason: lastError };
}

// ── 별명 하나가 아직 있는지 확인 ──
// 이 컴퓨터가 기억한 환자가 클라우드에서 지워졌을 수도 있어서(Table Editor에서 지운 경우),
// 앱을 켤 때 한 번 확인합니다. 없으면 다시 고르게 합니다.
export async function findPatientById(id) {
  if (!id) return { ok: false, reason: "id 없음" };
  const db = await getDb();
  if (!db) return { ok: false, reason: lastError };
  const r = await db.from("patients").select("id, nickname").eq("id", id).maybeSingle();
  if (r.error) { lastError = r.error.message; return { ok: false, reason: lastError }; }
  if (!r.data) return { ok: false, reason: "없는 환자" };
  return { ok: true, patient: r.data };
}

// ═══ [4단계] 게임 한 판의 기록(세션) 저장 + ★못 보낸 것 다시 보내기 ═══
//
// ★왜 "다시 보내기"가 필요한가 (2026-08-08에 실제로 겪은 사고):
//   저장이 실패해도 화면에는 아무 표시가 없습니다(스펙 §5 "저장이 게임을 방해하지 않기").
//   그래서 표에 칸 하나가 빠져 있던 날, 게임은 멀쩡히 끝났는데 **그 판이 통째로 사라졌습니다.**
//   스펙 §3이 "실패하면 다음 기회에 재시도"라고 적어 둔 이유가 이것이라, 여기서 구현합니다.
//   → 못 보낸 판을 이 컴퓨터에 적어 뒀다가, 다음에 게임을 켜거나 시작할 때 조용히 다시 보냅니다.
//     (오늘 사고도 이 기능이 있었다면 칸을 고친 뒤 저절로 되살아났을 겁니다)

const PENDING_KEY = "swallow_rehab_pending_v1";   // 아직 못 보낸 판들을 적어 둘 이름표
const PENDING_MAX = 50;                           // 너무 많이 쌓이지 않게 상한(넘으면 오래된 것부터 버림)
const PENDING_KEEP_DAYS = 30;                     // 이보다 오래된 것은 포기(끝없이 재시도하지 않게)

// ── 못 보낸 목록 읽기/쓰기 (저장이 막힌 브라우저에서도 게임이 안 멈추게 try/catch) ──
function readPending() {
  try {
    const raw = localStorage.getItem(PENDING_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];       // 모양이 이상하면 빈 목록으로(옛 형식·손상 대비)
  } catch (e) { return []; }
}
function writePending(list) {
  try { localStorage.setItem(PENDING_KEY, JSON.stringify(list)); } catch (e) { /* 저장이 막힌 브라우저 — 그냥 넘어감 */ }
}

// ── 못 보낸 판 하나를 적어 두기 ──
function queuePending(row) {
  const list = readPending();
  list.push({ row: row, at: new Date().toISOString() }); // 언제 실패했는지도 같이(오래된 것 버릴 때 씀)
  while (list.length > PENDING_MAX) list.shift();  // 상한을 넘으면 가장 오래된 것부터 버림
  writePending(list);
  console.warn("[db] 나중에 다시 보내려고 적어 둠. 대기 " + list.length + "건");
}

// ── ★못 보낸 판들을 다시 보내기 ──
// 앱을 켤 때와 게임을 시작할 때 부릅니다. 큐가 비어 있으면 아무것도 안 하고 곧바로 끝납니다.
export async function flushPending() {
  const list = readPending();
  if (!list.length) return { ok: true, sent: 0, left: 0 }; // 보낼 게 없으면 인터넷도 안 건드림

  const db = await getDb();
  if (!db) return { ok: false, sent: 0, left: list.length }; // 아직 연결이 안 되면 다음 기회에

  const 살릴것 = [];                               // 이번에도 못 보낸 것들(다음 기회에 다시)
  let sent = 0;
  const 시한 = Date.now() - PENDING_KEEP_DAYS * 24 * 60 * 60 * 1000; // 이보다 오래되면 포기
  for (const item of list) {
    if (new Date(item.at).getTime() < 시한) continue; // 너무 오래된 건 조용히 버림
    const r = await db.from("sessions").insert(item.row).select("id").single();
    if (r.error) { 살릴것.push(item); continue; }  // 아직도 안 되면 그대로 두고 다음 기회에
    sent++;
  }
  writePending(살릴것);
  if (sent) console.log("[db] 못 보냈던 기록 " + sent + "건을 다시 보냈습니다");
  return { ok: true, sent: sent, left: 살릴것.length };
}

// ── 지금 몇 건이 못 보낸 채 남아 있나(8단계 확인 화면에서 쓸 값) ──
export function pendingCount() {
  return readPending().length;
}

// ★게임이 끝나는 순간에 부릅니다. **기다리지 않고 던져 놓기만** 하세요(await 하지 말 것) —
//   인터넷이 느리면 완료 카드가 늦게 뜨게 되거든요. 실패해도 게임은 그대로 계속됩니다.
export async function saveSession(row) {
  const db = await getDb();
  if (!db) { queuePending(row); return { ok: false, reason: lastError }; } // 연결 자체가 안 되면 적어 뒀다 나중에

  const r = await db.from("sessions").insert(row).select("id").single();
  if (r.error) {
    lastError = r.error.message;
    console.warn("[db] 세션 저장 실패:", lastError, row); // 무엇을 못 보냈는지 같이 남겨 나중에 원인을 찾기 쉽게
    queuePending(row);                            // ★사라지지 않게 적어 두기 — 다음에 다시 보냅니다
    return { ok: false, reason: lastError };
  }
  console.log("[db] 세션 저장됨", r.data.id);      // 개발 중 눈으로 확인용(8단계 확인 화면이 생기면 지워도 됨)
  return { ok: true, id: r.data.id };
}

// ═══ [2단계] 연결 테스트 ═══
// 실제로 한 건 저장하고 다시 읽어와서, 주소·키·표·보안 정책이 전부 맞는지 한 번에 확인합니다.
// 브라우저 콘솔에서 부르거나, 나중에 8단계 "저장 확인 도구"에서 부를 수 있게 export 해 둡니다.
export async function testConnection() {
  const out = { ok: false, steps: [] };           // 결과를 단계별로 담아 돌려줍니다
  const add = (name, ok, detail) => out.steps.push({ 항목: name, 성공: ok, 내용: detail });

  const db = await getDb();                       // ① 연결
  if (!db) { add("연결", false, lastError); return out; }
  add("연결", true, "supabase-js 준비됨");

  try {
    // ② 읽기 시험 — 환자 표를 읽어 봅니다(RLS의 select 정책이 살아 있는지 확인)
    const r1 = await db.from("patients").select("id, nickname").limit(5);
    if (r1.error) { add("읽기(patients)", false, r1.error.message); return out; }
    add("읽기(patients)", true, "지금 " + r1.data.length + "명 보임");

    // ③ 쓰기 시험 — 눈에 잘 띄는 이름으로 한 명 넣어 봅니다(나중에 지우기 쉽게)
    //    ★같은 별명은 두 번 못 들어가므로(unique), 이미 있으면 그걸 그대로 씁니다.
    const 테스트별명 = "연결테스트";
    let patientId = null;
    const ins = await db.from("patients").insert({ nickname: 테스트별명 }).select("id").single();
    if (ins.error) {
      // 이미 있어서 실패한 경우(중복)라면 오류가 아니라 정상 — 기존 것을 찾아 씁니다
      const found = await db.from("patients").select("id").eq("nickname", 테스트별명).single();
      if (found.error) { add("쓰기(patients)", false, ins.error.message); return out; }
      patientId = found.data.id;
      add("쓰기(patients)", true, "이미 있어서 기존 것을 씀(정상)");
    } else {
      patientId = ins.data.id;
      add("쓰기(patients)", true, "새로 등록됨");
    }

    // ④ 세션 표에도 한 줄 — 표끼리 연결(외래키)이 잘 걸렸는지까지 확인
    const s = await db.from("sessions").insert({
      patient_id: patientId,
      stage: 1,                                   // 1 = 풀숲과 구름(연결 시험용 가짜 값)
      completed: true,
      duration_sec: 1,
      rep_count: 1,
    }).select("id, played_at").single();
    if (s.error) { add("쓰기(sessions)", false, s.error.message); return out; }
    add("쓰기(sessions)", true, "저장된 시각 " + s.data.played_at);

    // ⑤ 다시 읽어오기 — 방금 넣은 게 실제로 클라우드에 남았는지
    const r2 = await db.from("sessions").select("id").eq("patient_id", patientId);
    if (r2.error) { add("읽기(sessions)", false, r2.error.message); return out; }
    add("읽기(sessions)", true, "이 환자의 기록 " + r2.data.length + "건");

    // ⑥ ★삭제가 정말 막혀 있는지 — 선택하신 보안 정책(삭제 금지)이 실제로 도는지 확인
    //    여기서 "지워졌다"고 나오면 정책이 잘못 걸린 것이라 오히려 문제입니다.
    const del = await db.from("sessions").delete().eq("id", s.data.id).select("id");
    const 못지움 = !!del.error || (del.data && del.data.length === 0);
    add("삭제 차단", 못지움, 못지움 ? "예상대로 지워지지 않음(정책 정상)" : "⚠ 지워졌습니다 — 정책을 다시 확인하세요");

    out.ok = out.steps.every((x) => x.성공);      // 전부 통과해야 성공
    return out;
  } catch (e) {
    add("예외", false, String(e && e.message ? e.message : e));
    return out;                                   // ★여기서도 오류를 밖으로 던지지 않습니다
  }
}
