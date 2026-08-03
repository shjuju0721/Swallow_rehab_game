// ═══════════════════════════════════════════════
// fruit.js — 7번 게임 "과일 분류"(혀 좌우)의 과일·연출을 맡는 파일
//   · 빨간 사과는 오른쪽으로, 파란 포도는 왼쪽으로 밀어 보내는 게임
//   · 판정(혀가 어느 쪽으로 갔나)은 main.js가 하고, 이 파일은 과일 상태와 "보이는 것"을 담당해요
//
// ★ 화면 배치(2026-08-03 사용자 지정 — 모바일 세로 분류 게임 스타일):
//   화면 가운데 "세로 통로"가 있고, 과일들이 위 구멍에서 내려와 세로로 한 줄로 쌓임.
//   맨 아래 과일이 지금 판정 대상(가장 크게, 흰 빛 테두리).
//   혀 방향이 인정되면 맨 아래 과일이 그쪽 옆으로 밀려나 좌우 여백에 차곡차곡 쌓이고,
//   줄이 한 칸 아래로 내려옴. 남은 개수는 화면 아래쪽에 숫자로 표시.
//   틀려도 실패·감점 없음(스펙 §5) — 과일이 살짝 도리도리하고 그대로 기다립니다.
// ═══════════════════════════════════════════════

// ── 색 (사용자 확정: "나무 좌판" 테마 — 따뜻한 갈색 + 미색) ──
const BG_TOP    = "#fdf3e0";  // 배경 위쪽: 밝은 미색(과일 색이 잘 보이게 연하게)
const BG_BOTTOM = "#f6e4c8";  // 배경 아래쪽: 살짝 더 진한 미색(위아래로 은은한 그러데이션)
const WOOD_DARK = "#8a5a33";  // 나무의 진한 갈색(상자 테두리·나뭇결)
const WOOD_MID  = "#b87d4b";  // 나무의 중간 갈색(좌판 상판)
const WOOD_LITE = "#d3a068";  // 나무의 밝은 갈색(빛 받는 면)
const HOLE_DARK = "#6d4526";  // 통로 위 구멍(과일이 나오는 입구)의 어두운 속

// ── 과일 색 (스펙 §1 색약 배려: 색만이 아니라 "모양"도 다르게 — 사과=동그라미, 포도=알맹이 뭉치) ──
const APPLE_BODY = "#d8433b"; // 사과 몸통: 빨강
const APPLE_EDGE = "#a32c26"; // 사과 테두리: 진한 빨강
const GRAPE_BODY = "#4a5fd6"; // 포도 알: 파랑(스펙 §1 "파란 포도")
const GRAPE_EDGE = "#32409e"; // 포도 테두리: 진한 파랑
const STEM_COLOR = "#7a4a21"; // 꼭지: 갈색
const LEAF_COLOR = "#3f9142"; // 사과 잎: 초록

// ── 나뭇결 무늬를 매번 다르게 흔들지 않으려고 미리 정해 둔 값들 ──
// (무작위로 그리면 매 프레임 무늬가 춤춰서 어지러워요. 고정된 숫자를 쓰면 가만히 있습니다)
const GRAIN = [0.08, 0.23, 0.31, 0.47, 0.55, 0.69, 0.78, 0.91];

// ── 과일 개수·규칙 (★ 사용자 확정 2026-08-03: 한 판 10개, 좌우 반반) ──
const FRUIT_TOTAL = 10;       // 한 판에 나눌 과일 수(사과 5 + 포도 5)

// ── 연출 시간(초) — 빠르기 조절은 여기서 ──
const FLY_SEC    = 0.5;       // 과일이 옆으로 밀려나 쌓이는 자리까지 가는 시간
const SLIDE_SEC  = 0.30;      // 줄이 한 칸 아래로 내려오는 시간
const WIGGLE_SEC = 0.5;       // 틀렸을 때 과일이 도리도리하는 시간
const SPARK_SEC  = 0.5;       // 쌓이는 순간 반짝이가 보이는 시간
const VICTORY_CLEAR_SEC = 3.0; // 마지막 축하(폭죽)가 시작된 뒤 완료 카드가 나오기까지(초) — 다른 게임들과 같음

// ── 7단계 다듬기 연출(사용자 선택 3종, 2026-08-03) ──
const SPIN_AMT   = 1.1;       // ① 밀려날 때 데굴 구르는 총 회전각(라디안 ≈ 63도)
const SQUASH_SEC = 0.35;      // ② 더미에 쌓이는 순간 쏙 눌렸다 펴지는 시간(초)
const SETTLE_SEC = 0.25;      // ③ 새 과일이 판정 자리에 서며 통통 튀는 시간(초)
const SETTLE_AMP = 7;         // ③ 통통 튈 때 떠오르는 높이(px)

// ── 폭죽 불꽃 색깔 후보(1~6번 게임의 폭죽과 같은 톤 — 터질 때마다 무작위로 골라 씀) ──
const FW_COLORS = ["#ff6b6b", "#ffd93d", "#6bcb77", "#4d96ff", "#ff9f43", "#f368e0"];

// ── 세로 줄의 자리 — 맨 아래(0번)가 판정 자리, 위로 갈수록 작게(스펙 §3 "남은 개수 보이게") ──
// dy = 판정 자리에서 위로 몇 배(판정 과일 반지름 기준) 떨어졌나, sc = 크기 배율
const SLOTS = [
  { dy: 0,   sc: 1.00 },      // 0번: 판정 자리(통로 맨 아래, 가장 큼)
  { dy: 2.0, sc: 0.80 },      // 1번: 바로 위
  { dy: 3.4, sc: 0.64 },      // 2번
  { dy: 4.6, sc: 0.50 },      // 3번
  { dy: 5.6, sc: 0.38 },      // 4번: 보이는 줄의 맨 위(가장 작게)
  { dy: 6.4, sc: 0.30 },      // (가상) 새 과일이 위 구멍에서 나올 때 출발하는 자리
];

// ── 좌우 여백에 쌓이는 자리(차곡차곡 피라미드: 아래 3개 + 위 2개) — 쌓인 순서대로 이 자리에 놓임 ──
// [가로, 세로] — 쌓인 과일 반지름(pr)의 몇 배만큼 더미 중심에서 떨어졌나(세로 −는 좌판 위쪽)
const PILE_POS = [
  [-1.9, -0.95], [0, -0.95], [1.9, -0.95],        // 아랫줄 세 개(좌판에 닿게)
  [-0.95, -2.6], [0.95, -2.6],                    // 윗줄 두 개(아랫줄 사이에 얹힘)
];

// ── 반짝이 조각이 퍼지는 방향(고정 — 무작위면 매 프레임 춤춰서 어지러워요) ──
const SPARK_DIR = [[-0.9, -0.5], [0.9, -0.6], [0, -1], [-0.55, -1], [0.55, -1], [1, -0.15], [-1, -0.15]];

// ── 이번 판의 과일 상태 ──
let fruits = [];              // 이번 판 과일 순서 전체("apple" 또는 "grape")
let nextIdx = 0;              // 지금 판정 자리에 선 과일 번호(판정 기준 — 인정되는 순간 바로 다음으로 넘어감)
let visIdx = 0;               // ★ 눈에 보이는 줄의 맨 앞 번호 — 한 칸 내려오는 애니가 끝나야 nextIdx를 따라감
                              //   (빠르게 연달아 인정되면 밀린 칸을 "한 칸씩 이어서" 내려오게 — 줄이 순간 점프하던 검증 확정 수정)
let sortedCount = 0;          // 옆으로 보낸 과일 수(정답으로 밀려나기 시작하면 셈)
let leftPile = 0;             // 왼쪽 여백에 쌓인 개수(포도)
let rightPile = 0;            // 오른쪽 여백에 쌓인 개수(사과)
let leftQueued = 0;           // 왼쪽으로 출발한 개수(날아가는 중 포함 — 쌓일 자리 번호를 미리 정해줌)
let rightQueued = 0;          // 오른쪽으로 출발한 개수
let wrongCount = 0;           // 방향을 헷갈린 횟수(감점 아님 — 참고 기록용)
let flights = [];             // 밀려나는 중인 과일들 [{kind(종류), dir(방향), slot(쌓일 자리), t(진행 0~1)}]
let sparks = [];              // 쌓인 순간 반짝이들 [{dir(어느 쪽), slot(자리), t(지난 시간)}]
let slideT = 1;               // 줄이 한 칸 내려오는 진행(0→1. 1이면 다 내려와 제자리)
let wiggleT = 9;              // 도리도리가 지난 시간(WIGGLE_SEC보다 크면 안 하는 중)
let settleT = 9;              // 새 과일이 판정 자리에 선 뒤 지난 시간(SETTLE_SEC보다 크면 통통 안 하는 중)
let elapsed = 0;              // 게임이 흘러간 시간(판정 과일이 살짝 들썩이는 움직임용)
let mode = "idle";            // "idle"(시작 전) / "run"(분류 중) / "victory"(다 나눔 — 폭죽 축하)
let modeTime = 0;             // 축하 장면이 시작된 뒤 흐른 시간(완료 카드를 열 때를 재려고)
let fwQueue = [];             // 터지기를 기다리는 폭죽 예약 목록(시간이 되면 팡!)
let fwParts = [];             // 이미 터져서 흩어지는 중인 불꽃 조각들
let lastW = 640;              // 최근 화면 가로 크기(폭죽 위치 계산용 — drawFruitGame이 매 프레임 갱신)
let lastH = 480;              // 최근 화면 세로 크기

// ── 사과 5 + 포도 5를 섞은 순서 만들기 (같은 과일 3연속 금지 — 스펙 §6 "한쪽만 계속 나오지 않게") ──
function makeOrder() {
  const arr = [];                                  // 순서를 담을 통
  for (let i = 0; i < FRUIT_TOTAL; i++) {          // 10칸을 돌며
    arr.push(i < FRUIT_TOTAL / 2 ? "apple" : "grape"); // 일단 앞 절반 사과, 뒤 절반 포도(아래에서 섞음)
  }
  for (let tries = 0; tries < 60; tries++) {       // 조건에 맞을 때까지 최대 60번 다시 섞기(보통 몇 번 안에 끝나요)
    for (let i = arr.length - 1; i > 0; i--) {     // 뒤에서부터 한 칸씩
      const j = Math.floor(Math.random() * (i + 1)); // 앞쪽 아무 칸이나 골라
      const t = arr[i]; arr[i] = arr[j]; arr[j] = t; // 서로 바꾸기(골고루 섞는 표준 방법)
    }
    let run = 1;                                   // 같은 과일이 몇 개 이어졌나
    let bad = false;                               // 3연속이 있었나
    for (let i = 1; i < arr.length; i++) {         // 순서를 처음부터 훑으며
      run = arr[i] === arr[i - 1] ? run + 1 : 1;   // 앞 과일과 같으면 이어짐 +1, 다르면 1부터
      if (run >= 3) { bad = true; break; }         // 3연속 발견 → 이 순서는 탈락
    }
    if (!bad) break;                               // 3연속이 없으면 이 순서로 결정
  }
  return arr;                                      // 완성된 순서
}

// ── 한 판 시작: 과일·더미·연출 전부 처음 상태로 (main의 startRun이 호출) ──
export function resetFruit() {
  fruits = makeOrder();                            // 이번 판의 과일 순서 새로 섞기
  nextIdx = 0;                                     // 첫 과일부터
  visIdx = 0;                                      // 눈에 보이는 줄도 처음부터
  sortedCount = 0;                                 // 나눈 개수 0부터
  leftPile = 0;                                    // 왼쪽 더미 비우고
  rightPile = 0;                                   // 오른쪽 더미도 비우고
  leftQueued = 0;                                  // 출발한 개수 기억도 0부터
  rightQueued = 0;
  wrongCount = 0;                                  // 헷갈린 횟수도 0부터
  flights = [];                                    // 밀려나던 과일도 없음
  sparks = [];                                     // 반짝이도 없음
  slideT = 1;                                      // 줄은 제자리부터
  wiggleT = 9;                                     // 도리도리도 안 하는 중
  settleT = 9;                                     // 통통 튐도 안 하는 중
  elapsed = 0;                                     // 시간 0부터
  mode = "run";                                    // 분류 시작!
  modeTime = 0;                                    // 축하 시간도 0부터
  fwQueue = [];                                    // 폭죽 예약 비우기
  fwParts = [];                                    // 터진 불꽃도 비우기
}

// ── ★ 혀 방향이 1회 인정됐을 때 (main의 updateLRJudge가 호출) ──
// dir = +1(왼쪽) / −1(오른쪽). 돌려주는 값: "ok"(정답, 밀려남) / "wrong"(방향 다름) / "idle"(나눌 과일 없음)
export function onFruitDir(dir) {
  if (mode !== "run") return "idle";               // 분류 중이 아니면(다 나눴으면) 반응 없음
  if (nextIdx >= fruits.length) return "idle";     // (안전) 남은 과일이 없으면 — 마지막 과일이 밀려나는 중
  const kind = fruits[nextIdx];                    // 지금 판정 자리에 선 과일
  const need = kind === "grape" ? 1 : -1;          // 포도는 왼쪽(+1), 사과는 오른쪽(−1)이 정답(스펙 §1)
  if (dir !== need) {                              // 방향이 정답과 다르면
    wrongCount += 1;                               // 헷갈린 횟수만 기록(감점·실패 없음 — 스펙 §5)
    wiggleT = 0;                                   // 과일이 살짝 도리도리(사라지지 않고 그대로 기다림)
    return "wrong";                                // main이 "다시 해볼까요?" 안내를 띄움
  }
  const slot = dir > 0 ? leftQueued : rightQueued; // 이 과일이 쌓일 자리 번호(먼저 출발한 순서대로)
  if (dir > 0) leftQueued += 1;                    // 왼쪽으로 출발한 개수 +1
  else rightQueued += 1;                           // 오른쪽으로 출발한 개수 +1
  flights.push({ kind: kind, dir: dir, slot: slot, t: 0 }); // 정답! 그쪽 여백으로 밀려나기 시작
  nextIdx += 1;                                    // 다음 과일이 판정 자리로(판정은 즉시 넘어감)
  sortedCount += 1;                                // 나눈 개수 +1
  if (slideT >= 1) slideT = 0;                     // ★ 줄이 쉬고 있을 때만 새로 내려오기 시작 — 내려오는 중이면
                                                   //   그 칸을 마저 끝낸 뒤 이어서 내려옴(updateFruit가 처리. 순간 점프 방지)
  wiggleT = 9;                                     // 도리도리 중이었으면 끝냄
  return "ok";                                     // main이 "✓ 왼쪽!/오른쪽!" 표시를 띄움
}

// ── 매 프레임 과일 세계 움직이기 (main의 게임 루프가 호출) ──
export function updateFruit(dt) {
  if (mode === "idle") return;                     // 판이 시작되기 전에는 할 일 없음
  elapsed += dt;                                   // 시간 흘리기(들썩임·반짝임용)
  if (slideT < 1) {                                // 줄이 한 칸 내려오는 중이라면
    slideT = Math.min(1, slideT + dt / SLIDE_SEC); // 애니 진행
    if (slideT >= 1) {                             // 한 칸 내려오기 완료!
      visIdx += 1;                                 // 눈에 보이는 줄이 한 칸 전진
      if (visIdx < nextIdx) slideT = 0;            // ★ 아직 밀린 칸이 남았으면(빠른 연속 인정) 다음 칸을 이어서 내려옴
      else settleT = 0;                            // 다 내려왔으면 새 판정 과일이 통통 한 번(다듬기 ③)
    }
  }
  if (wiggleT < WIGGLE_SEC) wiggleT += dt;         // 도리도리 애니 진행(끝나면 그 값에서 멈춤)
  if (settleT < SETTLE_SEC) settleT += dt;         // 통통 튐 애니 진행(끝나면 그 값에서 멈춤)

  const stay = [];                                 // 아직 밀려나는 중인 과일만 남길 통
  for (const f of flights) {                       // 밀려나는 과일을 하나씩
    f.t += dt / FLY_SEC;                           // 진행(0→1)
    if (f.t >= 1) {                                // 자기 자리에 도착!
      if (f.dir > 0) leftPile += 1;                // 왼쪽 더미에 쌓기
      else rightPile += 1;                         // 오른쪽 더미에 쌓기
      sparks.push({ dir: f.dir, slot: f.slot, t: 0 }); // 쌓인 자리에 반짝 연출
    } else {
      stay.push(f);                                // 아직 가는 중이면 계속
    }
  }
  flights = stay;                                  // 도착한 과일은 목록에서 뺌

  for (const s of sparks) s.t += dt;               // 반짝이 시간 진행
  sparks = sparks.filter(s => s.t < SPARK_SEC);    // 다 반짝인 것은 지움

  if (mode === "run" && fruits.length > 0 && nextIdx >= fruits.length && flights.length === 0) {
    mode = "victory";                              // 마지막 과일까지 자리에 도착 — 다 나눴다! 축하(폭죽) 장면으로
    modeTime = 0;                                  // 축하 시간 0부터
    for (let i = 0; i < 7; i++) {                  // 폭죽 7발 예약(1~6번 게임과 같은 톤 — 스펙 6단계)
      fwQueue.push({
        delay: 0.3 + i * 0.45,                     // 잠깐 뒤부터 0.45초 간격으로
        x: (0.2 + Math.random() * 0.6) * lastW,    // 터질 가로 위치(화면 가운데 60% 안 무작위)
        y: (0.12 + Math.random() * 0.35) * lastH,  // 터질 세로 위치(화면 위쪽 무작위)
      });
    }
  }

  if (mode === "victory") {                        // ── 축하 장면: 폭죽 ──
    modeTime += dt;                                // 연출 시간 누적(3초 뒤 main이 완료 카드를 엶)
    for (const q of fwQueue) {                     // 대기 중인 폭죽을 하나씩
      q.delay -= dt;                               // 남은 대기 시간 줄이기
      if (q.delay <= 0) burstFirework(q.x, q.y);   // 시간이 됐으면 팡!
    }
    fwQueue = fwQueue.filter(q => q.delay > 0);    // 이미 터진 예약은 목록에서 제거
    for (const p of fwParts) {                     // 흩어지는 불꽃 조각들 움직이기
      p.x += p.vx * dt;                            // 가로로 이동
      p.y += p.vy * dt;                            // 세로로 이동
      p.vy += 230 * dt;                            // 중력: 점점 아래로 처지며 떨어짐
      p.t += dt;                                   // 나이 먹기
    }
    fwParts = fwParts.filter(p => p.t < p.life);   // 수명이 다한 조각은 제거
  }
}

// ── 폭죽 한 발 터뜨리기(x·y = 터지는 자리) — 불꽃 조각 36개를 사방으로(다른 게임들과 같은 방식) ──
function burstFirework(x, y) {
  const color = FW_COLORS[Math.floor(Math.random() * FW_COLORS.length)]; // 색 하나 무작위 선택
  for (let k = 0; k < 36; k++) {                   // 불꽃 조각 36개를
    const ang = (Math.PI * 2 * k) / 36 + Math.random() * 0.2; // 사방(360도)으로 고르게 + 약간 흔들림
    const spd = 130 + Math.random() * 150;         // 퍼지는 속도(제각각)
    fwParts.push({
      x: x, y: y,                                  // 터진 자리에서 시작
      vx: Math.cos(ang) * spd,                     // 가로 속도(각도 방향)
      vy: Math.sin(ang) * spd,                     // 세로 속도(각도 방향)
      color: color,                                // 이 폭죽의 색
      t: 0,                                        // 지난 시간 0부터
      life: 1.1 + Math.random() * 0.5,             // 수명(1.1~1.6초, 제각각 사라짐)
    });
  }
}

// ── 다 나눴는가? (main이 "다 나눔" 글자 표시에 씀) ──
export function isFruitDone() {
  return mode === "victory";                       // 다 나누면 곧장 축하 장면이라 이 상태가 "다 나눔"
}

// ── 축하(폭죽)까지 끝나 완료 카드를 열 때인가? (main의 게임 루프가 매 프레임 물어봄 — 스펙 6단계) ──
export function isFruitWon() {
  return mode === "victory" && modeTime >= VICTORY_CLEAR_SEC; // 폭죽을 3초 보여준 뒤 참이 됨
}

// ── 이번 판 진행 상황 알려주기 (main이 표시·기록에 씀) ──
export function getFruitStats() {
  return {
    sorted: sortedCount,                           // 옆으로 보낸 과일 수
    total: fruits.length || FRUIT_TOTAL,           // 전체 과일 수(판 시작 전이면 기본값)
    wrong: wrongCount,                             // 방향을 헷갈린 횟수(참고 기록)
    leftPile: leftPile,                            // 왼쪽(포도) 더미에 쌓인 개수
    rightPile: rightPile,                          // 오른쪽(사과) 더미에 쌓인 개수
  };
}

// ═══ 아래는 그리기 ═══

// ── 화면 배치 계산 — 그리기와 밀려나는 목적지가 "같은 값"을 쓰도록 한 곳에 모아둠 ──
const TOP_SPACE = 170;        // 통로가 시작되는 최소 높이(위쪽은 제목·안내 글자 자리)
function layout(w, h) {
  const deskY = h * 0.72;                          // 좌판 윗면(drawFruitBg와 같은 값)
  const deskH = Math.max(18, h * 0.045);           // 상판 두께
  const R = Math.max(24, Math.min(h * 0.075, 42)); // 판정 자리 과일의 반지름(화면 세로에 비례, 24~42px)
  const last = SLOTS[SLOTS.length - 1];            // 줄의 맨 위(가상 입장 자리)
  // ★ 줄 간격 배율: 판정 자리~글자 영역 사이 "실제 세로 공간"에 맞춰 줄 간격을 줄입니다
  //   (낮은 창에서 줄이 글자를 뚫고 올라가거나 위 칸이 잘리는 것 방지 — 가로판 시절 검증 확정의 세로판 버전)
  const qs = Math.max(0.45, Math.min(1,            // 간격 축소 배율(0.45~1. 1이면 기본 간격 그대로)
    ((deskY - R) - TOP_SPACE - R * 0.5) / (R * last.dy))); // 가용 높이에서 맨 위 과일 몫(0.5R)을 빼고 나눔
  const qf = 0.62 + 0.38 * qs;                     // 줄 과일 크기 배율(간격보다 완만하게 줄여 덜 작아 보이게)
  const jy = deskY - R * qf;                       // 판정 자리 과일의 중심 높이(통로 맨 아래, 좌판 위에 얹힘)
  const pr = Math.max(14, Math.min(R * 0.5, 22));  // 좌우 더미에 쌓인 과일의 반지름(작게)
  const pileEdge = pr * 2.9 + 8;                   // 더미가 화면 밖으로 잘리지 않는 최소 가장자리 거리
  const px = Math.max(pileEdge, w * 0.16);         // 더미 중심이 가장자리에서 떨어진 거리
  return {
    deskY: deskY,                                  // 좌판 윗면 높이
    deskH: deskH,                                  // 상판 두께
    R: R,                                          // 판정 과일 기본 반지름
    qs: qs,                                        // 줄 간격 축소 배율
    qf: qf,                                        // 줄 과일 크기 축소 배율
    cx: w / 2,                                     // 통로(가로 한가운데)
    jy: jy,                                        // 판정 자리 중심 높이
    topY: jy - R * qs * last.dy,                   // 통로 위 구멍(과일이 나오는 입구)의 높이
    pr: pr,                                        // 더미 과일 반지름
    pileL: { x: px },                              // 왼쪽(포도) 더미 중심
    pileR: { x: w - px },                          // 오른쪽(사과) 더미 중심
  };
}

// ── 배경 그리기: 미색 벽 + 나무 좌판 ──
// ctx = 캔버스에 그리는 붓, w·h = 게임 화면의 가로·세로 크기
export function drawFruitBg(ctx, w, h) {
  // ① 배경(벽) — 위에서 아래로 은은하게 색이 바뀌는 미색
  const g = ctx.createLinearGradient(0, 0, 0, h);  // 세로 방향 그러데이션 만들기
  g.addColorStop(0, BG_TOP);                       // 맨 위 색
  g.addColorStop(1, BG_BOTTOM);                    // 맨 아래 색
  ctx.fillStyle = g;                               // 이 색으로
  ctx.fillRect(0, 0, w, h);                        // 화면 전체 칠하기

  // ② 나무 좌판 — 화면 아래쪽에 놓인 가로로 긴 나무 판
  const deskY = h * 0.72;                          // 좌판 윗면의 높이(화면의 72% 지점)
  const deskH = Math.max(18, h * 0.045);           // 상판 두께(너무 얇아지지 않게 최소 18px)

  ctx.fillStyle = WOOD_LITE;                       // 빛을 받는 윗면은 밝은 갈색
  ctx.fillRect(0, deskY, w, deskH);                // 상판 그리기

  ctx.fillStyle = WOOD_MID;                        // 그 아래 몸통은 중간 갈색
  ctx.fillRect(0, deskY + deskH, w, h - deskY - deskH); // 좌판 아래를 화면 끝까지 채움

  // ③ 나뭇결 — 상판 아래 몸통에 세로로 은은한 결 넣기
  ctx.strokeStyle = WOOD_DARK;                     // 진한 갈색 선으로
  ctx.globalAlpha = 0.18;                          // 아주 연하게(무늬가 튀지 않게)
  ctx.lineWidth = Math.max(2, w * 0.004);          // 화면 크기에 맞춘 선 두께
  for (const t of GRAIN) {                         // 미리 정해 둔 위치마다
    ctx.beginPath();
    ctx.moveTo(w * t, deskY + deskH);              // 상판 바로 아래에서 시작해
    ctx.lineTo(w * t, h);                          // 화면 아래 끝까지 세로선
    ctx.stroke();
  }
  ctx.globalAlpha = 1;                             // 투명도 원래대로(다음 그림에 영향 안 가게)

  // ④ 상판의 위아래 경계선 — 판이 도톰해 보이게
  ctx.strokeStyle = WOOD_DARK;                     // 진한 갈색
  ctx.lineWidth = 2;                               // 얇은 선
  ctx.beginPath();
  ctx.moveTo(0, deskY);                            // 상판 윗선
  ctx.lineTo(w, deskY);
  ctx.moveTo(0, deskY + deskH);                    // 상판 아랫선
  ctx.lineTo(w, deskY + deskH);
  ctx.stroke();
}

// ── 좌판 윗면의 높이를 알려주기 (과일·더미를 이 선 위에 올릴 때 씀) ──
export function getDeskY(h) {
  return h * 0.72;                                 // 위 drawFruitBg의 deskY와 같은 값
}

// ── 좌판 위 그림자 한 점 (과일이 공중에 뜬 것처럼 보이지 않게) ──
function drawShadow(ctx, x, deskY, r) {
  ctx.beginPath();
  ctx.fillStyle = "rgba(0,0,0,0.10)";              // 아주 연한 그림자
  ctx.ellipse(x, deskY + 3, r * 0.9, r * 0.2, 0, 0, Math.PI * 2); // 납작한 타원
  ctx.fill();
}

// ── 사과 한 개 그리기 (중심 x·y, 반지름 r) — 동그란 실루엣 ──
function drawApple(ctx, x, y, r) {
  ctx.strokeStyle = STEM_COLOR;                    // 꼭지: 갈색 짧은 선
  ctx.lineWidth = Math.max(2, r * 0.14);           // 크기에 맞는 두께
  ctx.beginPath();
  ctx.moveTo(x, y - r * 0.85);                     // 몸통 위에서 시작해
  ctx.lineTo(x + r * 0.10, y - r * 1.22);          // 살짝 기울여 올라감
  ctx.stroke();

  ctx.beginPath();                                 // 잎: 꼭지 옆 작은 초록 타원
  ctx.fillStyle = LEAF_COLOR;
  ctx.ellipse(x + r * 0.42, y - r * 1.10, r * 0.32, r * 0.16, -0.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();                                 // 몸통: 살짝 눌린 빨간 동그라미
  ctx.fillStyle = APPLE_BODY;
  ctx.strokeStyle = APPLE_EDGE;
  ctx.lineWidth = Math.max(2, r * 0.09);
  ctx.ellipse(x, y, r, r * 0.92, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();                                 // 왼쪽 위 하이라이트(윤기)
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  ctx.ellipse(x - r * 0.38, y - r * 0.38, r * 0.22, r * 0.13, -0.6, 0, Math.PI * 2);
  ctx.fill();
}

// ── 포도 한 송이 그리기 — 알맹이가 뭉친 실루엣(사과의 동그라미와 확실히 다르게) ──
function drawGrape(ctx, x, y, r) {
  ctx.strokeStyle = STEM_COLOR;                    // 꼭지: 갈색 짧은 선
  ctx.lineWidth = Math.max(2, r * 0.14);
  ctx.beginPath();
  ctx.moveTo(x, y - r * 0.80);                     // 송이 위에서 시작해
  ctx.lineTo(x - r * 0.15, y - r * 1.22);          // 살짝 기울여 올라감
  ctx.stroke();

  const br = r * 0.42;                             // 포도 알 하나의 반지름
  const BERRY = [                                  // 알들의 자리(가로·세로, 반지름 배) — 위 3알·가운데 2알·아래 1알
    [-0.72, -0.45], [0, -0.52], [0.72, -0.45],
    [-0.38, 0.15], [0.38, 0.15],
    [0, 0.72],
  ];
  ctx.fillStyle = GRAPE_BODY;                      // 알 색: 파랑
  ctx.strokeStyle = GRAPE_EDGE;                    // 테두리: 진한 파랑
  ctx.lineWidth = Math.max(1.5, r * 0.07);
  for (const b of BERRY) {                         // 알을 하나씩
    ctx.beginPath();
    ctx.arc(x + b[0] * r, y + b[1] * r, br, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.beginPath();                                 // 왼쪽 위 알에 하이라이트 한 점
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  ctx.arc(x - 0.72 * r - br * 0.2, y - 0.45 * r - br * 0.25, br * 0.30, 0, Math.PI * 2);
  ctx.fill();
}

// ── 종류에 맞는 과일 그리기 ──
function drawFruit(ctx, kind, x, y, r) {
  if (kind === "apple") drawApple(ctx, x, y, r);   // 사과면 사과를
  else drawGrape(ctx, x, y, r);                    // 아니면 포도를
}

// ── 가운데 세로 통로 그리기 — 위 구멍에서 좌판까지 내려오는 나무 미끄럼틀 느낌 ──
function drawChute(ctx, L) {
  const topHalf = L.R * L.qf * 1.0;                // 통로 위쪽 절반 너비(위는 좁게)
  const botHalf = L.R * L.qf * 1.7;                // 통로 아래쪽 절반 너비(아래는 넓게 — 원근감)
  const topY = L.topY - L.R * 0.35;                // 통로 윗변(구멍 살짝 위부터)
  const botY = L.deskY + L.deskH * 0.5;            // 통로 아랫변(좌판에 닿게)

  ctx.beginPath();                                 // 통로 몸통: 아래로 갈수록 넓어지는 사다리꼴
  ctx.moveTo(L.cx - topHalf, topY);                // 위 왼쪽
  ctx.lineTo(L.cx + topHalf, topY);                // 위 오른쪽
  ctx.lineTo(L.cx + botHalf, botY);                // 아래 오른쪽
  ctx.lineTo(L.cx - botHalf, botY);                // 아래 왼쪽
  ctx.closePath();
  ctx.fillStyle = "rgba(211, 160, 104, 0.28)";     // 나무 밝은 갈색을 아주 연하게(배경과 구분만 되게)
  ctx.fill();
  ctx.strokeStyle = "rgba(184, 125, 75, 0.55)";    // 통로 양옆 테두리(중간 갈색 반투명)
  ctx.lineWidth = 3;
  ctx.stroke();
}

// ── 통로 위 구멍(과일이 나오는 입구) — ★ 과일 줄보다 나중에 그려서, 새 과일이 구멍 "뒤에서" 나오는 느낌을 줌 ──
function drawGate(ctx, L) {
  const topHalf = L.R * L.qf * 1.0;                // 통로 위쪽 절반 너비(drawChute와 같은 값)
  const topY = L.topY - L.R * 0.35;                // 통로 윗변 높이(drawChute와 같은 값)
  ctx.beginPath();                                 // 어두운 구멍
  ctx.fillStyle = HOLE_DARK;
  ctx.ellipse(L.cx, topY + 2, topHalf * 0.92, Math.max(7, L.R * 0.22), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = WOOD_DARK;                     // 구멍 테두리
  ctx.lineWidth = 2.5;
  ctx.stroke();
}

// ── 좌우 여백의 더미(쌓인 과일들) 그리기 (dir = +1 왼쪽 / −1 오른쪽 — 방금 쌓인 과일을 찾는 데 씀) ──
function drawPile(ctx, L, dir, kind, count) {
  const x = dir > 0 ? L.pileL.x : L.pileR.x;       // 이 더미의 중심 x
  for (let i = 0; i < Math.min(count, PILE_POS.length); i++) { // 쌓인 순서대로(최대 5개 자리)
    const p = PILE_POS[i];                         // 이 과일의 자리(피라미드)
    const fx = x + p[0] * L.pr;                    // 실제 화면 x
    const fy = L.deskY + p[1] * L.pr;              // 실제 화면 y(좌판 위로 쌓임)
    if (p[1] > -1.5) drawShadow(ctx, fx, L.deskY, L.pr); // 아랫줄만 좌판 그림자(윗줄은 과일 위라 생략)

    let squash = 0;                                // 눌림 정도(0 = 평소)
    for (const sp of sparks) {                     // 방금 쌓인 과일인지 반짝이 목록에서 찾기(같은 도착 순간을 공유)
      if (sp.dir === dir && sp.slot === i && sp.t < SQUASH_SEC) { // 이 자리에 막 도착한 참이면
        squash = Math.sin(Math.PI * sp.t / SQUASH_SEC); // 눌렸다가(중간 최대) 다시 펴지는 곡선(다듬기 ②)
        break;                                     // 하나면 충분
      }
    }
    if (squash > 0) {                              // 쏙 눌리는 중이면 바닥을 기준으로 눌리게 그림
      ctx.save();                                  // 붓 상태 저장
      ctx.translate(fx, fy + L.pr);                // 과일 바닥점으로 기준 이동(바닥은 그대로, 위만 눌리게)
      ctx.scale(1 + 0.15 * squash, 1 - 0.35 * squash); // 가로로 살짝 볼록·세로로 쏙
                                                   //   (가로 0.30배는 옆에 쌓인 포도 송이를 파고들어 실루엣이 뭉개졌음 — 검증 지적 반영)
      drawFruit(ctx, kind, 0, -L.pr, L.pr);        // 옮긴 기준 위에 과일
      ctx.restore();                               // 붓 상태 원래대로
    } else {
      drawFruit(ctx, kind, fx, fy, L.pr);          // 평소 모습 그대로
    }
  }
}

// ── 쌓일 자리의 실제 좌표 구하기 (밀려나는 애니와 반짝이가 같은 자리를 쓰게) ──
function pileSpot(L, dir, slot) {
  const x = dir > 0 ? L.pileL.x : L.pileR.x;       // 어느 쪽 더미인지
  const p = PILE_POS[Math.min(slot, PILE_POS.length - 1)]; // 이 과일이 놓일 자리
  return { x: x + p[0] * L.pr, y: L.deskY + p[1] * L.pr }; // 화면 좌표
}

// ── ★ 게임 장면 그리기: 통로 + 세로 줄 + 좌우 더미 + 밀려나는 과일 + 아래 안내 줄 ──
// (main의 drawGame이 게임 화면에서 호출. 위쪽 상태 글자들은 main이 이 위에 그립니다)
export function drawFruitGame(ctx, w, h) {
  if (mode === "idle") return;                     // 판이 시작되기 전에는 그릴 게 없음
  lastW = w;                                       // 폭죽 위치 계산에 쓰려고 화면 크기를 기억해 둠
  lastH = h;
  const L = layout(w, h);                          // 오늘 화면 크기에 맞는 배치 계산

  // ① 가운데 세로 통로(과일이 내려오는 길)
  drawChute(ctx, L);

  // ② 판정 자리 표시 — 맨 아래 과일 뒤 흰 빛 + 좌판 위 금빛 방석(여기 있는 과일을 보내요)
  const pulse = 1 + Math.sin(elapsed * 2.4) * 0.06; // 살짝 숨쉬듯 커졌다 작아졌다
  ctx.beginPath();
  ctx.fillStyle = "rgba(255,255,255,0.55)";        // 흰 빛무리(지금 판정 대상이라는 강조)
  ctx.arc(L.cx, L.jy, L.R * L.qf * 1.22 * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.fillStyle = "rgba(245, 159, 0, 0.45)";       // 금빛 방석(0.18은 나무색에 묻혀 안 보였음 — 검증 지적 반영)
  ctx.ellipse(L.cx, L.deskY + 4, L.R * L.qf * 1.6 * pulse, L.R * L.qf * 0.34 * pulse, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(200, 120, 0, 0.6)";      // 금색 테두리 한 겹(나무 위에서도 윤곽이 읽히게)
  ctx.lineWidth = 2;
  ctx.stroke();

  // ③ 좌우 여백의 더미 — 지금까지 분류한 결과가 눈에 보이게(왼쪽 = 포도, 오른쪽 = 사과)
  drawPile(ctx, L, 1, "grape", leftPile);          // 왼쪽 더미
  drawPile(ctx, L, -1, "apple", rightPile);        // 오른쪽 더미

  // ④ 세로 줄의 과일들 — 위(작은 것)부터 아래(판정 자리) 순서로 그려 아래 과일이 위에 겹치게
  //    ★ 자리는 visIdx(눈에 보이는 줄) 기준 — 빠른 연속 인정 때도 한 칸씩 이어 내려와 순간 점프가 없음(검증 확정)
  const k = slideT * slideT * (3 - 2 * slideT);    // 줄 내려오기 진행을 부드럽게(천천히 출발, 천천히 도착)
  for (let s = 4; s >= 0; s--) {                   // 보이는 자리(위 4번부터 아래 0번까지)
    const idx = visIdx + s + (visIdx < nextIdx ? 1 : 0); // 이 자리로 "내려오는 중"인 과일 번호(검증 확정 수정)
                                                   //   ★ 내려오는 중에는 한 칸 위 번호를 그려야 이어짐 — 쉬는 자리 기준(visIdx+s)으로 그리면
                                                   //     인정 순간 줄 전체가 한 칸 위로 점프했다 되내려오는 반대 방향 애니가 됐었음
    if (idx >= fruits.length) continue;            // 남은 과일이 그만큼 없으면 건너뜀
    if (idx < nextIdx) continue;                   // 이미 옆으로 밀려난(날아가는 중인) 과일은 줄에서 그리지 않음
    const now = SLOTS[s];                          // 이 과일의 지금 자리
    const from = SLOTS[s + 1];                     // 한 칸 위 자리(내려오는 중이면 여기서 출발)
    const dy = (from.dy + (now.dy - from.dy) * k) * L.qs; // 지금 그릴 세로 위치(반지름 배 × 간격 배율)
    const sc = (from.sc + (now.sc - from.sc) * k) * L.qf; // 지금 그릴 크기 배율(화면에 맞춘 축소 포함)
    let x = L.cx;                                  // 통로 한가운데
    const r = L.R * sc;                            // 실제 반지름
    let y = L.jy - L.R * dy;                       // 판정 자리에서 위로 떨어진 높이
    if (s === 0) {                                 // 맨 아래(판정 자리) 과일이라면
      y -= Math.max(0, Math.sin(elapsed * 2.4)) * 2.5; // 살짝 들썩(살아있는 느낌)
      if (settleT < SETTLE_SEC) {                  // 방금 판정 자리에 선 참이면(다듬기 ③)
        y -= SETTLE_AMP * Math.sin(Math.PI * settleT / SETTLE_SEC); // 살짝 떠올랐다 내려앉는 통통 한 번
      }
      if (wiggleT < WIGGLE_SEC) {                  // 틀려서 도리도리 중이면
        x += Math.sin(wiggleT * 25) * 8 * (1 - wiggleT / WIGGLE_SEC); // 좌우로 흔들리다 점점 잦아듦
      }
      drawShadow(ctx, x, L.deskY, r);              // 판정 과일만 좌판 그림자(위 줄은 통로 안이라 생략)
    }
    drawFruit(ctx, fruits[idx], x, y, r);          // 과일 본체
  }

  // ④-2 통로 위 구멍을 과일 줄 위에 다시 그림 — 새 과일이 구멍 뒤에서 쏙 나오는 것처럼 보이게
  drawGate(ctx, L);

  // ⑤ 밀려나는 과일들 — 판정 자리에서 자기 더미 자리까지 옆으로 쓩
  for (const f of flights) {
    const t = f.t * f.t * (3 - 2 * f.t);           // 진행을 부드럽게(출발·도착이 자연스럽게)
    const spot = pileSpot(L, f.dir, f.slot);       // 쌓일 자리의 좌표
    const x0 = L.cx, y0 = L.jy;                    // 출발: 판정 자리
    const y1 = Math.min(y0, spot.y) - h * 0.06;    // 곡선 꼭대기(살짝만 떠서 — "밀려나는" 느낌)
    const x1 = (x0 + spot.x) / 2;                  // 곡선 가운데 지점
    const u = 1 - t;                               // 2차 곡선(베지어) 계산용
    const x = u * u * x0 + 2 * u * t * x1 + t * t * spot.x; // 곡선 위의 지금 x
    const y = u * u * y0 + 2 * u * t * y1 + t * t * spot.y; // 곡선 위의 지금 y
    const r = L.R * L.qf + (L.pr - L.R * L.qf) * t; // 출발 크기에서 더미 크기로 점점 줄어듦
    ctx.save();                                    // 붓 상태 저장(회전이 다른 그림에 안 번지게)
    ctx.translate(x, y);                           // 과일 자리로 기준을 옮기고
    ctx.rotate(-f.dir * Math.sin(Math.PI * t) * SPIN_AMT); // 밀려나는 쪽으로 데굴 기울었다가 "바로 서며" 착지(다듬기 ①)
                                                   //   ★ t에 비례시키면 기운 채 도착해 다음 프레임에 툭 바로 서는 끊김이 보였음(검증 확정)
                                                   //     — sin 곡선은 중간(t=0.5)에 최대로 기울고 도착 때 0으로 돌아와 더미와 이어짐
    drawFruit(ctx, f.kind, 0, 0, r);               // 옮긴 기준 위에 과일을 그림
    ctx.restore();                                 // 붓 상태 원래대로
  }

  // ⑥ 더미 반짝이 — 과일이 쌓인 순간 ✦가 퍼짐
  ctx.textAlign = "center";                        // ✦ 글자를 가운데 기준으로
  for (const s of sparks) {
    const spot = pileSpot(L, s.dir, s.slot);       // 쌓인 자리
    const p = s.t / SPARK_SEC;                     // 진행(0→1)
    ctx.globalAlpha = 1 - p;                       // 점점 옅어짐
    ctx.fillStyle = "#f5b31a";                     // 금색
    ctx.font = Math.round(11 + 7 * p) + "px sans-serif"; // 조금씩 커지며
    for (const d of SPARK_DIR) {                   // 정해둔 방향들로
      const dist = L.pr * (1.2 + 2.2 * p);         // 퍼진 거리
      ctx.fillText("✦", spot.x + d[0] * dist, spot.y + d[1] * dist);
    }
    ctx.globalAlpha = 1;                           // 투명도 원래대로
  }

  // ⑦ 아래 안내 줄: "◀ 포도"(왼쪽) · 남은 개수(가운데) · "사과 ▶"(오른쪽) — 좌판 몸통 위에
  const rowY = L.deskY + L.deskH + 30;             // 이 줄의 높이(좌판 상판 바로 아래)
  ctx.textAlign = "center";                        // 각 글자를 제자리 가운데 기준으로
  ctx.strokeStyle = "rgba(255,255,255,0.9)";       // 흰 테두리(나무 위에서도 또렷하게)
  ctx.lineWidth = 5;

  ctx.font = "bold 24px 'Malgun Gothic', sans-serif"; // 방향 라벨 글자
  ctx.strokeText("◀ 포도", L.pileL.x, rowY);       // 왼쪽 = 포도(테두리 먼저)
  ctx.fillStyle = GRAPE_EDGE;                      // 파란 글자(포도 색)
  ctx.fillText("◀ 포도", L.pileL.x, rowY);
  ctx.strokeText("사과 ▶", L.pileR.x, rowY);       // 오른쪽 = 사과
  ctx.fillStyle = APPLE_EDGE;                      // 빨간 글자(사과 색)
  ctx.fillText("사과 ▶", L.pileR.x, rowY);

  const remain = (fruits.length - sortedCount);    // 아직 통로에 남은 과일 수
  ctx.font = "bold 28px 'Malgun Gothic', sans-serif"; // 남은 개수는 조금 더 크게
  const remainTxt = mode === "victory" ? "다 나눴어요!" : "남은 과일 " + remain + "개"; // 다 나눴으면 축하 문구로
  ctx.strokeText(remainTxt, L.cx, rowY);           // 가운데(테두리 먼저)
  ctx.fillStyle = "#6b4a2a";                       // 부드러운 갈색
  ctx.fillText(remainTxt, L.cx, rowY);

  // ⑧ 폭죽 — 다 나눴을 때 터짐(완료 카드 뒤에서도 계속 보이게 main이 clear 화면에서도 그려 줍니다)
  for (const p of fwParts) {                       // 흩어지는 불꽃 조각을 하나씩
    const kk = 1 - p.t / p.life;                   // 남은 수명 비율(1 → 0)
    ctx.globalAlpha = Math.max(0, kk);             // 사라질수록 투명하게
    ctx.fillStyle = p.color;                       // 이 폭죽의 색
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3.4 * kk + 1, 0, Math.PI * 2); // 점점 작아지는 불꽃 알갱이
    ctx.fill();
  }
  ctx.globalAlpha = 1;                             // 투명도 원래대로(다음 그림에 영향 없게)
}
