// ═══════════════════════════════════════════════
// runner.js — 8번 게임 "점프! 숙여! 러너"(혀 위아래)의 그림·달리기를 맡는 파일
//   · 혀를 위로 = 점프, 아래로 = 숙이기로 장애물을 넘는 횡스크롤 러너
//   · 판정(혀가 위인가 아래인가)은 main.js + updown.js가 하고, 이 파일은 "보이는 것"과 달리기 상태를 담당해요
//
// 지금 단계(스펙 6단계): 10개 진행 + 골인 — 장애물 앞에 멈추면 혀 판정(main.js가 runnerAct로 전달)을 기다립니다.
//   · 혀 위(up) → 점프 장애물(가시)이면 폴짝 뛰어 플랫폼을 밟고 넘어감
//   · 혀 아래(down) → 낮은 천장(벽돌담)이면 엎드려서 슝 지나감
//   · 틀린 방향이면 갸우뚱만 하고 다시 기다림 — 실패·게임오버 없음(스펙 §5). 안내 문구는 main.js가 그림.
//   · 장애물은 한 판에 10개(점프 5 + 숙이기 5 무작위 — 같은 종류 3연속 금지, 과일 분류의 makeOrder 패턴).
//     다 지나면 체크무늬 골인 깃발 앞에 서서 폭죽 축하(사용자 확정 2026-08-05) → 3초 뒤 main이 완료 카드를 엽니다.
//   장애물 2종(3단계, 사용자 확정 2026-08-04): 가시 = 은회색 세모+흰 반짝 / 숙이기 = 위에서 내려온 벽돌담. 찔리는 연출은 절대 없음.
// ★ 저작권 주의(스펙 §3): 기존 게임 캐릭터·그림을 쓰지 않고 전부 코드로 그린 오리지널입니다.
//   캐릭터 색 = 주황 티셔츠 + 갈색 머리(사용자 확정 2026-08-03).
// ═══════════════════════════════════════════════

// ── 색 (사용자 확정: 픽셀 하늘 + 초록 언덕 — 마리오"풍"이되 오리지널 색) ──
const SKY_TOP    = "#5c94fc";  // 하늘 위쪽: 쨍한 픽셀 하늘색
const SKY_BOTTOM = "#9cd2ff";  // 하늘 아래쪽: 밝은 하늘색(아래로 갈수록 연하게)
const CLOUD_BODY = "#ffffff";  // 구름: 흰색
const CLOUD_EDGE = "#d8ecff";  // 구름 밑면: 연한 하늘색(입체감)
const HILL_BODY  = "#2ea44f";  // 언덕: 진한 초록
const HILL_EDGE  = "#237c3b";  // 언덕 테두리: 더 진한 초록(픽셀 느낌)
const GRASS      = "#43b047";  // 땅 윗면: 잔디 초록
const GRASS_EDGE = "#2e8b3d";  // 잔디 경계선
const DIRT       = "#a0642c";  // 땅 속: 흙 갈색
const DIRT_DARK  = "#8a5324";  // 흙 체크무늬의 어두운 칸(픽셀 블록 느낌)

// ── 캐릭터 색 (2등신 꼬마 — 주황 티셔츠 + 갈색 머리, 사용자 확정) ──
const SKIN       = "#ffd9b3";  // 살구색 피부
const SKIN_EDGE  = "#d9a06b";  // 피부 테두리(픽셀 느낌)
const HAIR       = "#7a4a21";  // 갈색 머리
const SHIRT      = "#ff8c1a";  // 주황 티셔츠(하늘·초록 위에서 가장 잘 보이는 색)
const SHIRT_EDGE = "#d96c00";  // 티셔츠 테두리
const PANTS      = "#3f6cb5";  // 바지: 청바지 파랑
const SHOES      = "#5a3a1e";  // 신발: 진한 갈색

// ── 장애물 색 (스펙 3단계 — 사용자 확정 2026-08-04: 은회색 세모 가시 + 벽돌담) ──
const BRICK      = "#c9613c";  // 벽돌 몸통: 붉은 벽돌색
const BRICK_LINE = "#a04628";  // 벽돌 줄눈(벽돌 사이 선)·테두리: 어두운 벽돌색
const BRICK_LIT  = "#f0c9a0";  // 벽돌담 밑면의 밝은 선(여기까지가 담이고 아래는 빈틈임을 또렷하게)
const SPIKE      = "#b9c3cd";  // 가시 몸통: 은회색(금속 느낌)
const SPIKE_EDGE = "#2f363d";  // 가시 테두리: 아주 진한 회색(검증 확정: 중간 회색은 하늘·언덕과 밝기가 비슷해
                               //   배경에 따라 가시 형체가 사라졌음 — 캐릭터처럼 진한 윤곽으로 어디서든 또렷하게)
const SPIKE_SHINE = "#ffffff"; // 가시 끝의 흰 반짝(금속 광 — "위험해 보이게"의 포인트)

// ── 골인 깃발 색 (스펙 6단계 — 사용자 확정 2026-08-05: 체크무늬 결승 깃발) ──
const POLE       = "#e8e8e8";  // 깃대: 밝은 회색 기둥
const POLE_EDGE  = "#4a4a4a";  // 깃대 테두리: 진한 회색(픽셀 느낌)
const FLAG_DARK  = "#2b2b2b";  // 체크무늬 깃발의 검은 칸(결승선 깃발 — 어느 배경에서도 또렷)
const FLAG_LITE  = "#ffffff";  // 체크무늬 깃발의 흰 칸
const FW_COLORS  = ["#ff6b6b", "#ffd93d", "#6bcb77", "#4d96ff", "#ff9f43", "#f368e0"]; // 폭죽 색(1~7번 게임과 같은 톤)

// ── 달리기·멈춤 값 (스펙 §6 "달리는 속도: 여유롭게" — 튜닝 가능) ──
const RUN_SPEED  = 150;        // 달리는 속도(초당 픽셀) — 급하지 않게, 구경하는 진행감
const FIRST_STOP = 520;        // 첫 멈춤 자리까지의 거리(세계 픽셀)
const STOP_GAP   = 560;        // 멈춤 자리 사이 간격(세계 픽셀)
const STOP_BEFORE = 90;        // ★ 장애물보다 이만큼 "앞"에서 멈춤(2단계 검증 확정: 자리 위에 딱 멈추면
                               //   캐릭터가 장애물을 통째로 가렸음. 팻말 시절 정한 간격을 장애물에도 그대로 씀)
// (스펙 4단계에서 [임시] 자동 재출발 삭제 — 아래는 통과 동작에 걸리는 시간들)
const JUMP_UP_SEC   = 0.38;    // 점프 ①구간: 뛰어올라 플랫폼 위에 착지하기까지(초)
const JUMP_RUN_SEC  = 0.30;    // 점프 ②구간: 플랫폼 위를 다다다 건너는 시간(초)
const JUMP_DOWN_SEC = 0.34;    // 점프 ③구간: 뛰어내려 땅에 착지하는 시간(초)
const DUCK_SEC   = 0.95;       // 숙이기 통과: 엎드려서 슝 지나가는 시간(초)
const TILT_SEC   = 0.9;        // 틀렸을 때 갸우뚱하는 시간(초) — 이 동안은 새 판정을 안 받음(갸우뚱 도배 방지)
const POP_SEC    = 0.8;        // 통과 순간 "폴짝!"/"슝~!" 글자가 떠 있는 시간(초)
const DECO_GAP   = 190;        // 길가 장식(꽃·풀·덤불) 사이 간격(세계 픽셀)
const CHAR_X     = 0.30;       // 캐릭터가 서 있는 화면 가로 위치(화면 폭의 30% 지점 — 카메라가 세계를 움직임)
const RUN_TOTAL  = 10;         // ★ 한 판의 장애물 개수(스펙 §6 — 점프 5 + 숙이기 5)
const GOAL_BEFORE = 40;        // 골인 깃대보다 이만큼 앞에서 멈춤(꼬마가 깃대를 가리지 않게)
const VICTORY_SEC = 3;         // 골인 축하(폭죽)를 보여주는 시간(초) — 다른 게임들의 축하 3초와 같음

// ── 배경 요소들의 자리(고정 — 무작위로 그리면 매 프레임 춤춰서 어지러워요) ──
// 구름: [가로 위치(0~1), 세로 위치(0~1), 크기 배율] — 달리면 천천히 뒤로 흐름(시차)
const CLOUDS = [ [0.16, 0.16, 1.0], [0.52, 0.09, 0.8], [0.83, 0.20, 1.15], [0.35, 0.30, 0.7] ];
// 언덕: [가로 중심(0~1), 폭 배율, 높이 배율] — 구름보다는 빠르게, 땅보다는 느리게 흐름
const HILLS  = [ [0.18, 1.0, 1.0], [0.58, 0.7, 0.6], [0.92, 0.85, 0.8] ];
// ★ 배경 나비(7단계 다듬기 — 사용자 확정 2026-08-05): [가로 위치(0~1), 세로 위치(0~1), 크기 배율, 날갯짓 빠르기]
//   길가를 팔랑팔랑 날아다니는 잔잔한 장식. 시선을 뺏지 않게 두 마리만, 옅은 색으로.
const BUTTERFLIES = [ [0.30, 0.52, 1.0, 7.0], [0.72, 0.42, 0.8, 8.5] ];
const BFLY_BODY = "#ffd166";   // 나비 날개: 은은한 노랑(초록 언덕·하늘 위에서 부드럽게 보이는 색)
const BFLY_EDGE = "#e0912f";   // 나비 날개 테두리: 살짝 진한 주황

// ── 이번 판의 달리기 상태 ──
let worldX = 0;               // 캐릭터가 세계에서 얼마나 갔나(픽셀) — 카메라도 이만큼 따라감
let mode = "run";             // "run"(달리는 중) / "wait"(장애물 앞 대기) / "jump"(점프 통과 중) / "duck"(엎드려 통과 중)
let stopIdx = 0;              // 다음(또는 지금 서 있는) 멈춤 자리 번호
let phase = 0;                // 점프 통과의 구간 번호(0=뛰어오름, 1=플랫폼 위, 2=뛰어내림)
let phaseT = 0;               // 지금 구간에서 흐른 시간(초) — 숙이기는 전체 통과 시간으로 씀
let tiltT = 0;                // 갸우뚱 남은 시간(초) — 0보다 크면 갸우뚱 중(틀린 직후)
let popT = 0;                 // "폴짝!"/"슝~!" 팝 글자 남은 시간(초)
let popKind = "jump";         // 팝 글자 종류("jump"=폴짝! / "duck"=슝~!)
let animT = 0;                // 애니메이션 시계(팔다리 흔들기·들썩임용)
let obOrder = [];             // ★ 이번 판 장애물 순서("jump"/"duck" 10개 — 점프 5+숙이기 5 무작위, 3연속 금지)
let victoryT = 0;             // 골인 축하가 시작된 뒤 흐른 시간(초) — 완료 카드를 열 때를 재려고
let fwQueue = [];             // 터지기를 기다리는 폭죽 예약 목록(시간이 되면 팡!)
let fwParts = [];             // 이미 터져서 흩어지는 중인 불꽃 조각들
let lastW = 640;              // 최근 화면 가로 크기(폭죽 위치 계산용 — drawRunnerGame이 매 프레임 갱신)
let lastH = 480;              // 최근 화면 세로 크기
let dusts = [];               // ★ 통과 이펙트(7단계): 착지 순간 발밑에 이는 흙먼지 [{x·y 세계/화면 위치, vx·vy 속도, t 나이, life 수명, r 크기}]
let speedLines = [];          // ★ 통과 이펙트: 엎드려 지나갈 때 뒤로 흐르는 "슝" 속도선 [{y 높이, len 길이, t 나이, life 수명}]
let duckLineT = 0;            // 속도선을 일정 간격으로 만들기 위한 시간 재기(초)
let decoT = 0;                // 장식(나비 날갯짓·깃발 펄럭임)용 시계(초) — ★배경 그리기에서 "실제 시각"으로 직접 흘림.
                              //   · updateRunner의 animT를 못 쓰는 이유: 연습 화면에서는 배경만 그려지고 updateRunner가
                              //     안 불려서 나비가 얼어붙음
                              //   · 프레임 수(1/60)로 세지 않는 이유: 120Hz 모니터에서 두 배 빨라짐(검증 확정)
let decoLast = 0;             // 장식 시계를 잴 때 쓴 직전 시각(밀리초) — 0이면 아직 첫 프레임

// ── 멈춤 자리의 세계 위치(번호 → 픽셀) ──
function stopPos(i) {
  return FIRST_STOP + i * STOP_GAP;                // 첫 자리부터 일정 간격으로
}

// ── 골인 깃대의 세계 위치 — 마지막(10번째) 장애물에서 한 간격 더 간 곳 ──
function goalPos() {
  return stopPos(RUN_TOTAL);                       // 장애물 자리 계산을 그대로 써서 간격이 일정하게
}

// ── ★ 점프 5 + 숙이기 5를 섞은 순서 만들기(같은 종류 3연속 금지 — 과일 분류의 makeOrder 패턴) ──
function makeRunOrder() {
  const arr = [];                                  // 순서를 담을 통
  for (let i = 0; i < RUN_TOTAL; i++) {            // 10칸을 돌며
    arr.push(i < RUN_TOTAL / 2 ? "jump" : "duck"); // 일단 앞 절반 점프, 뒤 절반 숙이기(아래에서 섞음)
  }
  for (let tries = 0; tries < 60; tries++) {       // 조건에 맞을 때까지 최대 60번 다시 섞기(보통 몇 번 안에 끝나요)
    for (let i = arr.length - 1; i > 0; i--) {     // 뒤에서부터 한 칸씩
      const j = Math.floor(Math.random() * (i + 1)); // 앞쪽 아무 칸이나 골라
      const t = arr[i]; arr[i] = arr[j]; arr[j] = t; // 서로 바꾸기(골고루 섞는 표준 방법)
    }
    let run = 1;                                   // 같은 종류가 몇 개 이어졌나
    let bad = false;                               // 3연속이 있었나
    for (let i = 1; i < arr.length; i++) {         // 순서를 처음부터 훑으며
      run = arr[i] === arr[i - 1] ? run + 1 : 1;   // 앞과 같으면 이어짐 +1, 다르면 1부터
      if (run >= 3) { bad = true; break; }         // 3연속 발견 → 이 순서는 탈락
    }
    if (!bad) break;                               // 3연속이 없으면 이 순서로 결정
  }
  return arr;                                      // 완성된 순서
}

// ── 캐릭터 크기 단위(머리 반지름, 픽셀) — 화면 세로에 비례. 그리기와 통과 동작 계산이 같이 씀 ──
function kidU(h) {
  return Math.max(16, Math.min(h * 0.038, 26));    // 최소 16, 최대 26픽셀
}

// ── 한 판 시작: 달리기 상태 처음으로 (main의 startRun이 호출) ──
export function resetRunner() {
  worldX = 0;                                      // 출발점부터
  mode = "run";                                    // 달리기부터 시작
  stopIdx = 0;                                     // 첫 멈춤 자리를 향해
  phase = 0;                                       // 점프 구간 번호 처음으로
  phaseT = 0;                                      // 구간 시간 0부터
  tiltT = 0;                                       // 갸우뚱 없음
  popT = 0;                                        // 팝 글자 없음
  animT = 0;                                       // 애니메이션 시계 0부터
  obOrder = makeRunOrder();                        // ★ 이번 판 장애물 순서 새로 섞기(점프 5+숙이기 5 — 스펙 6단계)
  victoryT = 0;                                    // 골인 축하 시간 0부터
  fwQueue = [];                                    // 폭죽 예약 비우기
  fwParts = [];                                    // 터진 불꽃도 비우기
  dusts = [];                                      // 흙먼지도 비우기(7단계 이펙트)
  speedLines = [];                                 // 속도선도 비우기
  duckLineT = 0;                                   // 속도선 간격 시계도 0부터
}

// ── ★ 착지 흙먼지 만들기(7단계 이펙트) — 발밑에서 옆·위로 폴폴 흩어지는 옅은 먼지 ──
// wx = 발 위치(★세계 좌표 — 화면 좌표로 저장하면 카메라가 흐를 때 먼지가 땅에 안 남고 발을 따라다님, 검증 확정),
// y = 발바닥 높이(화면 세로), u = 캐릭터 크기 단위, n = 개수
function puffDust(wx, y, u, n) {
  for (let k = 0; k < n; k++) {                    // 먼지 알갱이를 하나씩
    const side = k % 2 === 0 ? -1 : 1;             // 좌우로 번갈아 퍼지게
    dusts.push({
      x: wx + side * u * 0.2 * Math.random(),      // 발 근처(세계 좌표)에서 시작
      y: y - u * 0.05,                             // 발바닥 살짝 위
      vx: side * (20 + Math.random() * 45),        // 옆으로 퍼지는 속도
      vy: -(18 + Math.random() * 26),              // 살짝 떠오르는 속도(곧 가라앉음)
      t: 0,                                        // 나이 0부터
      life: 0.35 + Math.random() * 0.25,           // 수명(짧게 — 잔잔하게)
      r: u * (0.16 + Math.random() * 0.14),        // 알갱이 크기(캐릭터 비율에 맞춤)
    });
  }
}

// ── 매 프레임 달리기 갱신 (main의 게임 루프가 호출. h = 게임 화면 세로 — 통과 동작 계산에 필요) ──
// dtClock = 실제 흐른 시간(초) — 골인 축하 3초·폭죽 예약처럼 "시계"에는 이걸 씀(검증 확정: 움직임용 dt는
//   느린 컴퓨터에서 0.05초로 잘려, 축하 3초가 실제로는 두 배 가까이 늘어질 수 있음 — 다른 게임들의 dtClock 관례와 통일)
export function updateRunner(dt, h, dtClock) {
  const tClock = dtClock === undefined ? dt : dtClock; // 시계용 시간(안 넘겨주면 dt로 — 안전한 기본값)
  animT += dt;                                     // 애니메이션 시계는 항상 흐름(멈춰도 숨은 쉬니까)
  if (tiltT > 0) tiltT -= dt;                      // 갸우뚱 남은 시간 줄이기
  if (popT > 0) popT -= dt;                        // 팝 글자 남은 시간 줄이기
  if (mode === "run") {                            // 달리는 중이라면
    worldX += RUN_SPEED * dt;                      // 앞으로 전진
    if (stopIdx >= RUN_TOTAL) {                    // ★ 장애물 10개를 다 지났다면 — 이제 목표는 골인 깃발(스펙 6단계)
      if (worldX >= goalPos() - GOAL_BEFORE) {     // 깃대 바로 앞에 닿았다면
        worldX = goalPos() - GOAL_BEFORE;          // 깃대 앞에 딱 서서
        mode = "victory";                          // 골인! 축하 장면으로
        victoryT = 0;                              // 축하 시간 0부터
        for (let i = 0; i < 7; i++) {              // 폭죽 7발 예약(1~7번 게임과 같은 톤)
          fwQueue.push({
            delay: 0.3 + i * 0.45,                 // 잠깐 뒤부터 0.45초 간격으로
            rx: 0.2 + Math.random() * 0.6,         // 터질 가로 위치 — ★화면 폭의 비율로 저장(다듬기: 픽셀로 굳혀 두면
            ry: 0.12 + Math.random() * 0.35,       //   축하 3초 사이에 창 크기를 바꿨을 때 남은 폭죽이 화면 밖에서 터졌음)
          });
        }
      }
    } else if (worldX >= stopPos(stopIdx) - STOP_BEFORE) { // 다음 멈춤 자리 "앞"에 닿았다면(장애물이 오른쪽에 보이게)
      worldX = stopPos(stopIdx) - STOP_BEFORE;     // 그 자리에 딱 맞춰 서기(지나치지 않게)
      mode = "wait";                               // 대기 상태로 — 혀 판정(runnerAct)이 올 때까지 무한정 기다림(스펙 §5 타이밍 압박 없음)
    }
  } else if (mode === "victory") {                 // ── 골인 축하 중이라면: 폭죽 ──
    victoryT += tClock;                            // 축하 시간 누적 — "실제 시간"으로(3초 뒤 main이 완료 카드를 엶)
    for (const q of fwQueue) {                     // 대기 중인 폭죽을 하나씩
      q.delay -= tClock;                           // 남은 대기 시간 줄이기(예약도 실제 시간으로)
      if (q.delay <= 0) burstFirework(q.rx * lastW, q.ry * lastH); // 시간이 됐으면 팡!(터지는 순간의 화면 크기로 자리 계산)
    }
    fwQueue = fwQueue.filter(q => q.delay > 0);    // 이미 터진 예약은 목록에서 제거
    for (const p of fwParts) {                     // 흩어지는 불꽃 조각들 움직이기
      p.x += p.vx * tClock;                        // 가로로 이동(예약·수명과 같은 시계로 — 어긋나지 않게)
      p.y += p.vy * tClock;                        // 세로로 이동
      p.vy += 230 * tClock;                        // 중력: 점점 아래로 처지며 떨어짐
      p.t += tClock;                               // 나이 먹기
    }
    fwParts = fwParts.filter(p => p.t < p.life);   // 수명이 다한 조각은 제거
  } else if (mode === "jump") {                    // 점프로 통과하는 중이라면(3구간: 뛰어오름→플랫폼 위→뛰어내림)
    const u = kidU(h || 600);                      // 캐릭터 크기 단위(착지 자리가 플랫폼 크기에 비례해서 필요)
    const wasPhase = phase;                        // ★ (이펙트용) 시간을 더하기 "전"의 구간 번호 — 이번 프레임에 구간이 바뀌었는지 볼 근거
    phaseT += dt;                                  // 지금 구간의 시간 누적
    const secs = [JUMP_UP_SEC, JUMP_RUN_SEC, JUMP_DOWN_SEC]; // 구간별 걸리는 시간
    while (phase < 3 && phaseT >= secs[phase]) {   // 지금 구간이 끝났으면
      phaseT -= secs[phase];                       // 남은 시간을 다음 구간으로 넘기고
      phase += 1;                                  // 다음 구간으로
    }
    const xs = [-STOP_BEFORE, -u, u, u * 3.5];     // 구간 경계 x(장애물 중심 기준): 멈춘 자리 → 플랫폼 왼발판 → 오른발판 → 착지
    if (phase >= 3) {                              // 세 구간을 다 마쳤다면(착지 완료)
      worldX = stopPos(stopIdx) + u * 3.5;         // 플랫폼과 가시를 다 지난 자리에서
      stopIdx += 1;                                // 다음 멈춤 자리를 향해
      mode = "run";                                // 다시 달리기
      puffDust(worldX, getGroundY(h || lastH), u, 8); // ★ 땅에 착지! 발밑에 흙먼지 폴폴(7단계 이펙트)
    } else {                                       // 아직 통과 중 — 구간 안에서 가로로 일정하게 이동
      const t = phaseT / secs[phase];              // 지금 구간의 진행 비율(0~1)
      worldX = stopPos(stopIdx) + xs[phase] + (xs[phase + 1] - xs[phase]) * t; // 구간 시작→끝 사이를 시간 비율로
      if (wasPhase === 0 && phase === 1) {         // ★ 플랫폼 위에 막 올라선 순간이라면
        puffDust(worldX, getGroundY(h || lastH) - u * 3.5 - 4, u, 6); // 발판 위에도 먼지 폴폴
      }
    }
  } else if (mode === "duck") {                    // 엎드려서 통과하는 중이라면
    phaseT += dt;                                  // 통과 시간 누적
    duckLineT += dt;                               // ★ 속도선 간격 재기(7단계 이펙트)
    if (duckLineT >= 0.07) {                       // 0.07초마다 한 줄씩(너무 촘촘하지 않게)
      duckLineT = 0;                               // 시계 되감기
      const u2 = kidU(h || lastH);                 // 캐릭터 크기 단위(선 높이를 몸 높이에 맞춤)
      speedLines.push({
        y: getGroundY(h || lastH) - u2 * (0.3 + Math.random() * 1.3), // 엎드린 몸 높이 언저리에서
        len: u2 * (1.2 + Math.random() * 1.4),     // 선 길이(제각각)
        t: 0,                                      // 나이 0부터
        life: 0.32,                                // 짧게 스쳐 지나감
      });
    }
    if (phaseT >= DUCK_SEC) {                      // 담 밑을 다 지나갔다면
      worldX = stopPos(stopIdx) + STOP_BEFORE;     // 벽돌담을 지난 자리에서(멈춘 간격과 대칭)
      stopIdx += 1;                                // 다음 멈춤 자리를 향해
      mode = "run";                                // 다시 달리기(일어서서)
      puffDust(worldX, getGroundY(h || lastH), kidU(h || lastH), 6); // 일어서는 순간에도 먼지 살짝
    } else {                                       // 아직 기어가는 중 — 담 앞에서 담 뒤까지 일정 속도로
      worldX = stopPos(stopIdx) - STOP_BEFORE + (STOP_BEFORE * 2) * (phaseT / DUCK_SEC);
    }
  }                                                // "wait"일 땐 여기서 할 일 없음 — runnerAct(혀 판정)가 출발시켜 줌

  // ── ★ 통과 이펙트 움직이기(7단계) — 어느 상태에서든 이미 만들어진 것은 끝까지 잔잔히 사라지게 ──
  for (const p of dusts) {                         // 흙먼지 알갱이 하나씩
    p.x += p.vx * dt;                              // 옆으로 퍼지고
    p.y += p.vy * dt;                              // 살짝 떠올랐다가
    p.vy += 120 * dt;                              // 중력에 다시 가라앉음
    p.vx *= 0.94;                                  // 옆으로 가는 힘은 점점 약해짐(공기 저항 느낌)
    p.t += dt;                                     // 나이 먹기
  }
  dusts = dusts.filter(p => p.t < p.life);         // 수명이 다한 먼지는 제거
  for (const s of speedLines) s.t += dt;           // 속도선도 나이 먹기
  speedLines = speedLines.filter(s => s.t < s.life); // 다 지난 선은 제거
}

// ── ★ 혀 판정을 달리기에 전달 (main의 게임 루프가 호출 — 스펙 4단계) ──
// dir = +1(혀 위) / −1(혀 아래). 장애물 앞에 멈춰 있을 때만 받습니다.
// 맞는 방향 → 통과 동작 시작 / 틀린 방향 → 갸우뚱(실패·게임오버 없음 — 스펙 §5).
export function runnerAct(dir) {
  if (mode !== "wait") return null;                // 멈춰 있을 때만(달리는 중·통과 중엔 무시)
  const kind = obKind(stopIdx);                    // 지금 앞에 있는 장애물 종류
  const need = kind === "jump" ? 1 : -1;           // 가시(점프)면 위(+1), 벽돌담(숙이기)이면 아래(−1)가 정답
  if (dir === need) {                              // 맞는 방향이라면 — ★갸우뚱 중이어도 즉시 받아줌(검증 확정:
    tiltT = 0;                                     //   정답까지 0.9초 막으면 "인식이 안 된다"처럼 보였음) + 갸우뚱 바로 끝
    mode = kind;                                   // 통과 동작 시작("jump" 또는 "duck")
    phase = 0;                                     // 점프 구간 번호 처음부터
    phaseT = 0;                                    // 구간 시간 0부터
    popT = POP_SEC;                                // "폴짝!"/"슝~!" 팝 글자 띄우기
    popKind = kind;                                // 팝 글자 종류 기억
    return { ok: true, kind: kind };               // main에게 "성공" 알림
  }
  if (tiltT > 0) return null;                      // 틀린 방향인데 아직 갸우뚱 중이면 무시(같은 오답 도배 방지 — 잠금은 오답에만)
  tiltT = TILT_SEC;                                // 틀린 방향 → 갸우뚱 시작
  return { ok: false, kind: kind };                // main에게 "틀렸음" 알림(부드러운 안내를 띄우게)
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

// ── 골인했는가? (main이 "골인" 축하 글자를 띄울 때 씀 — 스펙 6단계) ──
export function isRunnerDone() {
  return mode === "victory";                       // 깃대 앞에 서면 곧장 축하 장면이라 이 상태가 "골인"
}

// ── 축하까지 끝났는가? (main이 완료 카드를 열 때를 재는 용 — 스펙 6단계) ──
export function isRunnerWon() {
  return mode === "victory" && victoryT >= VICTORY_SEC; // 폭죽을 3초 보여준 뒤 참이 됨
}

// ── 지금 달리기 상태 알려주기 (main이 안내 문구·진행 표시를 그릴 때 씀) ──
export function getRunnerState() {
  return { mode: mode, stops: stopIdx, total: RUN_TOTAL, kind: obKind(stopIdx), tilt: tiltT > 0 }; // 상태·지난 개수·전체 개수·앞 장애물 종류·갸우뚱 중인지
}

// ── 땅 윗면의 높이 알려주기 (캐릭터·장애물을 이 선 위에 올릴 때 씀) ──
export function getGroundY(h) {
  return h * 0.78;                                 // 화면의 78% 지점이 땅 표면
}

// ── 배경 그리기: 픽셀 하늘 + 구름 + 초록 언덕 + 잔디/흙 땅 (달리면 시차를 두고 흐름) ──
// ctx = 캔버스에 그리는 붓, w·h = 게임 화면의 가로·세로 크기
export function drawRunnerBg(ctx, w, h) {
  const groundY = getGroundY(h);                   // 땅 표면 높이
  const nowMs = performance.now();                 // 지금 시각(밀리초) — 장식 움직임을 "실제 시간"으로 재려고
  if (decoLast > 0) decoT += Math.min(0.05, (nowMs - decoLast) / 1000); // 흐른 시간만큼 시계 진행(한 프레임에 0.05초 상한 = 탭을 잠깐 나갔다 와도 확 튀지 않게)
  decoLast = nowMs;                                // 이번 시각을 기억(다음 프레임에서 뺄셈용)

  // ① 하늘 — 위에서 아래로 은은하게 밝아지는 그러데이션
  const g = ctx.createLinearGradient(0, 0, 0, groundY); // 세로 방향 그러데이션
  g.addColorStop(0, SKY_TOP);                      // 맨 위 색
  g.addColorStop(1, SKY_BOTTOM);                   // 땅 근처 색
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, groundY);                  // 하늘 채우기

  // ② 구름 — 네모 세 개를 겹친 "픽셀 구름". 달리면 아주 천천히 뒤로 흐름(멀리 있는 느낌)
  const cloudShift = worldX * 0.15;                // 구름의 시차(가장 느리게)
  for (const c of CLOUDS) {                        // 정해둔 자리마다
    const span = w + 260;                          // 화면 폭 + 여유(빙 돌아 다시 나오게)
    let cx = ((c[0] * w - cloudShift) % span + span) % span - 130; // 왼쪽으로 흐르다 오른쪽에서 다시 등장
    const cy = c[1] * h, s = c[2] * Math.max(30, w * 0.05); // 높이와 크기
    ctx.fillStyle = CLOUD_EDGE;                    // 밑면(그림자 느낌) 먼저
    ctx.fillRect(cx - s, cy + s * 0.22, s * 2, s * 0.42);       // 아래 넓은 판
    ctx.fillStyle = CLOUD_BODY;                    // 그 위에 흰 몸통
    ctx.fillRect(cx - s, cy - s * 0.20, s * 2, s * 0.5);        // 가운데 넓은 판
    ctx.fillRect(cx - s * 0.55, cy - s * 0.52, s * 1.1, s * 0.5); // 위로 볼록한 판
  }

  // ③ 초록 언덕 — 땅 뒤로 봉긋한 봉우리들. 구름보다는 빠르게 흐름(가까운 느낌)
  const hillShift = worldX * 0.4;                  // 언덕의 시차(중간 빠르기)
  for (const hill of HILLS) {                      // 정해둔 자리마다
    const hw = Math.max(70, w * 0.16) * hill[1];   // 언덕 반지름(가로) — 순환 여유 계산에 먼저 필요
    const hh = Math.max(36, h * 0.09) * hill[2];   // 언덕 높이
    const span = w + hw * 2;                       // ★ 순환 폭 = 화면 폭 + 언덕 전체 폭(검증 확정: 고정 여유 360은
                                                   //   넓은 모니터에서 언덕 반폭보다 작아 가장자리에서 뿅 나타났다 사라졌음)
    let hx = ((hill[0] * w - hillShift) % span + span) % span - hw; // 흐르다 화면 밖에서 다시 등장
    ctx.beginPath();
    ctx.ellipse(hx, groundY, hw, hh, 0, Math.PI, 0); // 땅 표면에서 위로 반원
    ctx.fillStyle = HILL_BODY;
    ctx.fill();
    ctx.strokeStyle = HILL_EDGE;                   // 픽셀 느낌 테두리
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  // ④ 땅 — 잔디 띠 + 체크무늬 흙(픽셀 블록 느낌). 흙 무늬도 달린 만큼 흐름
  const grassH = Math.max(10, h * 0.022);          // 잔디 띠 두께
  ctx.fillStyle = GRASS;
  ctx.fillRect(0, groundY, w, grassH);             // 잔디 띠
  ctx.strokeStyle = GRASS_EDGE;                    // 잔디 윗선(땅 표면 경계를 또렷하게)
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, groundY);
  ctx.lineTo(w, groundY);
  ctx.stroke();

  // ③-2 ★ 나비(7단계 다듬기 — 사용자 확정): 언덕 앞 하늘을 팔랑팔랑. 날개는 두 개의 타원, 날갯짓은 가로 폭을 줄였다 폈다
  const bflyShift = worldX * 0.55;                 // 나비의 시차(언덕보다 조금 빠르게 = 더 가까이 있는 느낌)
  for (const b of BUTTERFLIES) {                   // 정해둔 자리마다
    const s = Math.max(7, w * 0.012) * b[2];       // 나비 크기(화면에 비례, 아주 작게)
    const span = w + s * 6;                        // 순환 폭(화면 밖으로 나가면 반대편에서 다시 등장)
    const bx = ((b[0] * w - bflyShift) % span + span) % span - s * 3; // 흐르는 가로 위치
    const by = b[1] * groundY + Math.sin(decoT * 1.6 + b[0] * 10) * s * 2.2; // 위아래로 팔랑팔랑
    const flap = Math.abs(Math.sin(decoT * b[3])); // 날갯짓(0~1 — 0이면 날개를 접은 순간)
    const wingW = s * (0.25 + 0.75 * flap);        // 접었다 폈다 하는 날개 가로 폭
    ctx.fillStyle = BFLY_BODY;                     // 은은한 노랑 날개
    ctx.strokeStyle = BFLY_EDGE;                   // 살짝 진한 테두리
    ctx.lineWidth = 1.5;
    for (const side of [-1, 1]) {                  // 왼쪽·오른쪽 날개
      ctx.beginPath();
      ctx.ellipse(bx + side * wingW * 0.6, by, wingW * 0.6, s * 0.7, side * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.strokeStyle = "#6b4a2a";                   // 몸통: 짧은 갈색 선
    ctx.lineWidth = Math.max(1.5, s * 0.16);
    ctx.beginPath();
    ctx.moveTo(bx, by - s * 0.5);
    ctx.lineTo(bx, by + s * 0.5);
    ctx.stroke();
  }

  ctx.fillStyle = DIRT;                            // 흙 바탕
  ctx.fillRect(0, groundY + grassH, w, h - groundY - grassH);
  const tile = Math.max(18, Math.round(w * 0.03)); // 흙 블록 한 칸 크기
  const tileShift = Math.floor(worldX / tile);     // 달린 만큼 무늬가 몇 칸 밀렸나(무늬도 같이 흐르게)
  ctx.fillStyle = DIRT_DARK;                       // 어두운 칸으로 체크무늬
  for (let ty = 0; ty * tile < h - groundY - grassH; ty++) {   // 세로 줄마다
    for (let tx = -1; tx * tile < w + tile; tx++) {            // 가로 칸마다(양끝 여유 한 칸)
      if ((tx + ty + tileShift) % 2 === 0) continue; // 한 칸 걸러 하나만 칠하면 체크무늬
      const px = tx * tile - (worldX % tile);      // 달린 만큼 왼쪽으로 민 위치
      ctx.fillRect(px, groundY + grassH + ty * tile, tile, tile); // 어두운 블록 한 칸
    }
  }
}

// ── 세계 좌표 → 화면 좌표 (카메라 = 캐릭터를 화면 30% 지점에 두고 세계를 왼쪽으로 밂) ──
function toScreenX(wx, w) {
  return wx - worldX + w * CHAR_X;                 // 캐릭터의 세계 위치가 화면 30% 지점에 오게
}

// ── 길가 장식(꽃·풀·덤불) 하나 그리기 — 종류는 자리 번호로 정해 매 프레임 같게 ──
function drawDeco(ctx, kind, x, groundY, s) {
  if (kind === 0) {                                // ① 꽃: 줄기 + 노란 가운데 + 분홍 꽃잎
    ctx.strokeStyle = "#2e8b3d";                   // 줄기 초록
    ctx.lineWidth = Math.max(2, s * 0.12);
    ctx.beginPath();
    ctx.moveTo(x, groundY);                        // 땅에서
    ctx.lineTo(x, groundY - s * 0.9);              // 위로 줄기
    ctx.stroke();
    ctx.fillStyle = "#ff8ab5";                     // 분홍 꽃잎 4장
    for (let k = 0; k < 4; k++) {                  // 상하좌우로
      const ang = (Math.PI / 2) * k;               // 90도씩
      ctx.beginPath();
      ctx.arc(x + Math.cos(ang) * s * 0.28, groundY - s * 0.9 + Math.sin(ang) * s * 0.28, s * 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();                               // 노란 가운데
    ctx.fillStyle = "#ffd93d";
    ctx.arc(x, groundY - s * 0.9, s * 0.18, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 1) {                         // ② 풀: 초록 줄 세 가닥
    ctx.strokeStyle = "#2e8b3d";
    ctx.lineWidth = Math.max(2, s * 0.12);
    for (let k = -1; k <= 1; k++) {                // 왼쪽·가운데·오른쪽 가닥
      ctx.beginPath();
      ctx.moveTo(x + k * s * 0.2, groundY);        // 땅에서
      ctx.lineTo(x + k * s * 0.34, groundY - s * 0.55); // 살짝 벌어지며 위로
      ctx.stroke();
    }
  } else {                                         // ③ 덤불: 초록 둔덕 두 개
    ctx.fillStyle = HILL_BODY;
    ctx.strokeStyle = HILL_EDGE;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x - s * 0.3, groundY, s * 0.4, Math.PI, 0); // 왼쪽 둔덕
    ctx.arc(x + s * 0.3, groundY, s * 0.5, Math.PI, 0); // 오른쪽 둔덕
    ctx.fill();
    ctx.stroke();
  }
}

// ── 멈춤 자리의 장애물 종류(번호 → 종류) — ★이번 판에 섞어 둔 순서대로(스펙 6단계 — [임시] 번갈아 배치를 교체) ──
function obKind(i) {
  return obOrder[i] || "jump";                     // 순서표에서 읽기(범위 밖이면 안전하게 "jump" — 골인 뒤에는 안 쓰임)
}

// ── 벽돌 상자 그리기(플랫폼·벽돌담 공용) — 붉은 벽돌을 줄눈(어두운 선)으로 나눠 픽셀 벽돌 느낌 ──
// x·y = 상자의 왼쪽 위, w·h = 상자 크기, u = 캐릭터 크기 단위(벽돌 한 장 크기를 꼬마와 비율 맞춤)
function drawBrickBox(ctx, x, y, w, h, u) {
  ctx.fillStyle = BRICK;                           // 벽돌 바탕색으로
  ctx.fillRect(x, y, w, h);                        // 상자 전체 채우기
  ctx.save();                                      // (붓 상태 잠깐 저장)
  ctx.beginPath();
  ctx.rect(x, y, w, h);                            // 상자 안에서만 그리도록
  ctx.clip();                                      // 줄눈이 상자 밖으로 삐져나가지 않게 가두기
  const bh = Math.max(7, u * 0.42);                // 벽돌 한 단의 높이
  const bw = Math.max(14, u * 0.95);               // 벽돌 한 장의 폭
  ctx.strokeStyle = BRICK_LINE;                    // 줄눈 색
  ctx.lineWidth = 2;
  ctx.beginPath();                                 // ★ 줄눈을 전부 한 경로에 모아 한 번에 긋기(벽돌담은 선이 많아 매 프레임 부담을 줄임)
  for (let row = 0; row * bh < h; row++) {         // 위에서 한 단씩 내려가며
    const yy = y + (row + 1) * bh;                 // 이 단의 아랫선 높이
    ctx.moveTo(x, yy);                             // 가로 줄눈(단과 단 사이 선)
    ctx.lineTo(x + w, yy);
    const off = row % 2 === 0 ? 0 : bw / 2;        // 한 단 걸러 반 장씩 어긋나게(진짜 벽돌 쌓기처럼)
    for (let cx = x + off; cx < x + w; cx += bw) { // 세로 줄눈(벽돌과 벽돌 사이 선)
      ctx.moveTo(cx, yy - bh);
      ctx.lineTo(cx, yy);
    }
  }
  ctx.stroke();                                    // 모아둔 줄눈을 한 번에 그리기
  ctx.restore();                                   // 가두기 해제(붓 상태 복구)
  ctx.strokeStyle = BRICK_LINE;                    // 바깥 테두리로 마무리
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
}

// ── 점프 장애물 그리기: 공중 벽돌 플랫폼 + 아래 은회색 세모 가시 ──
// "가시는 못 밟으니 위로 폴짝 넘자"가 모양만 봐도 보이게(스펙 §5). 찔리는 연출은 어디에도 없음.
// x = 장애물 중심(화면 가로), groundY = 땅 표면 높이, u = 캐릭터 크기 단위
function drawJumpObstacle(ctx, x, groundY, u) {
  // ① 바닥 가시 — 은회색 세모 4개, 끝에 흰 반짝(사용자 확정: 금속 느낌으로 또렷하게)
  const n = 4;                                     // 가시 개수
  const sw = u * 0.8;                              // 가시 하나의 밑변 폭
  const sh = u * 1.15;                             // 가시 높이
  const left = x - (n * sw) / 2;                   // 가시 줄의 왼쪽 끝
  for (let k = 0; k < n; k++) {                    // 가시 하나씩
    const sx = left + k * sw;                      // 이 가시의 왼쪽 밑 위치
    ctx.fillStyle = SPIKE;                         // 은회색 몸통
    ctx.strokeStyle = SPIKE_EDGE;                  // 아주 진한 회색 테두리
    ctx.lineWidth = 3;                             // 테두리를 도톰하게(검증 확정: 2px는 배경에 묻혔음)
    ctx.beginPath();
    ctx.moveTo(sx, groundY);                       // 왼쪽 밑에서
    ctx.lineTo(sx + sw / 2, groundY - sh);         // 꼭대기로
    ctx.lineTo(sx + sw, groundY);                  // 오른쪽 밑으로
    ctx.closePath();                               // 세모 완성
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = SPIKE_SHINE;                 // 끝 근처에 흰 빗금 하나(반짝이는 금속 광)
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx + sw / 2 - u * 0.1, groundY - sh + u * 0.3);  // 꼭대기 바로 아래 왼쪽에서
    ctx.lineTo(sx + sw / 2 + u * 0.02, groundY - sh + u * 0.1); // 꼭대기 쪽으로 짧게
    ctx.stroke();
  }
  // ② 공중 플랫폼 — 가시 위에 뜬 벽돌 발판(윗면에 잔디 = "밟고 지나가는 땅"이라는 표시)
  const pw = u * 4.5;                              // 플랫폼 폭
  const ph = u * 0.9;                              // 플랫폼 두께(벽돌 두 단 정도)
  const py = groundY - u * 3.5;                    // 플랫폼 윗면 높이(꼬마 키보다 살짝 낮아 "폴짝 올라설" 높이로 보임)
  drawBrickBox(ctx, x - pw / 2, py, pw, ph, u);    // 벽돌 상자로 발판 그리기
  ctx.fillStyle = GRASS;                           // 윗면 잔디 띠
  ctx.fillRect(x - pw / 2, py - 4, pw, 6);
  ctx.strokeStyle = GRASS_EDGE;                    // 잔디 테두리
  ctx.lineWidth = 2;
  ctx.strokeRect(x - pw / 2, py - 4, pw, 6);
}

// ── 숙이기 장애물 그리기: 화면 위에서 내려온 벽돌담(아래 빈틈으로 숙여서 지나감 — 사용자 확정) ──
// x = 장애물 중심, groundY = 땅 표면 높이, h = 화면 세로 크기, u = 캐릭터 크기 단위
function drawDuckObstacle(ctx, x, groundY, h, u) {
  const ww = u * 4;                                // 벽돌담 폭
  const gapH = u * 2.4;                            // 아래 빈틈 높이(꼬마 키(약 3.8u)보다 낮아 "숙여야 통과"가 보임)
  drawBrickBox(ctx, x - ww / 2, 0, ww, groundY - gapH, u); // 화면 맨 위(0)부터 빈틈 위까지 벽돌담
  ctx.strokeStyle = BRICK_LIT;                     // 담 밑면에 밝은 선(담의 끝을 또렷하게 — 아래는 지나갈 수 있는 빈틈)
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x - ww / 2, groundY - gapH);          // 담 밑면 왼쪽에서
  ctx.lineTo(x + ww / 2, groundY - gapH);          // 오른쪽까지
  ctx.stroke();
}

// ── ★ 골인 깃발 그리기: 깃대 + 체크무늬 결승 깃발(사용자 확정 2026-08-05 — "여기가 끝"이 모양만 봐도 보이게) ──
// x = 깃대 위치(화면 가로), groundY = 땅 표면 높이, u = 캐릭터 크기 단위
function drawGoalFlag(ctx, x, groundY, u) {
  const poleH = u * 5.4;                           // 깃대 높이(꼬마 키보다 훨씬 크게 — 달려오며 멀리서도 보임)
  ctx.fillStyle = POLE;                            // 밝은 회색 기둥
  ctx.fillRect(x - 3, groundY - poleH, 7, poleH);  // 깃대 세우기
  ctx.strokeStyle = POLE_EDGE;                     // 진한 테두리(픽셀 느낌)
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 3, groundY - poleH, 7, poleH);
  ctx.fillStyle = "#f0c419";                       // 깃대 꼭대기의 금색 동그라미(마무리 장식)
  ctx.beginPath();
  ctx.arc(x, groundY - poleH, u * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = POLE_EDGE;                     // 동그라미도 같은 테두리로
  ctx.stroke();
  // 체크무늬 깃발 — 3행 × 5열 흑백 칸(달리기 결승선 깃발. 어느 배경에서도 또렷)
  //   ★ 펄럭임(7단계 다듬기 — 사용자 확정): 칸을 세로 줄 단위로 물결치듯 위아래로 밀어 천이 나부끼게 만듭니다
  //     (깃대에서 멀수록 크게 흔들려요 — 실제 깃발처럼)
  const fw = u * 2.8, fh = u * 1.7;                // 깃발 크기
  const fx = x + 4, fy = groundY - poleH + u * 0.1; // 깃발 왼쪽 위(깃대 꼭대기 바로 아래)
  const cols = 5, rows = 3;                        // 체크무늬 칸 수
  const cw = fw / cols, chh = fh / rows;           // 칸 하나의 크기
  const waveAmp = u * 0.18;                        // 물결의 최대 높이(살랑이는 정도)
  const waves = [];                                // 각 세로 줄의 물결 높이(아래 테두리 그리기에서 다시 씀)
  for (let c = 0; c < cols; c++) {                 // 세로 줄(칸 열)마다 — 줄 단위로 물결 높이를 정함
    const far = (c + 0.5) / cols;                  // 깃대에서 얼마나 멀리 있나(0~1)
    waves.push(Math.sin(decoT * 4.2 - c * 0.9) * waveAmp * far); // 멀수록 크게 흔들리는 물결
  }
  for (let c = 0; c < cols; c++) {                 // 칸 채우기 — 열마다
    for (let r = 0; r < rows; r++) {               // 그 줄의 칸마다
      ctx.fillStyle = (r + c) % 2 === 0 ? FLAG_DARK : FLAG_LITE; // 검정·흰색을 번갈아
      ctx.fillRect(fx + c * cw, fy + r * chh + waves[c], cw + 1, chh + 0.5); // 물결만큼 위아래로 밀어 그림(+1 = 열 사이 실금 방지)
    }
  }
  // ★ 테두리는 "위·아래 변만" 물결을 따라 이어 긋습니다(검증 확정: 열마다 strokeRect를 쓰면 좌우 변까지 그려져
  //   체크무늬 안에 세로 검은 격자가 생기고, 이웃 열의 물결 높이가 달라 경계마다 단차 토막선이 보였음)
  ctx.strokeStyle = FLAG_DARK;
  ctx.lineWidth = 2;
  for (const edge of [0, fh]) {                    // 윗변(0)과 아랫변(fh) 두 번
    ctx.beginPath();
    for (let c = 0; c < cols; c++) {               // 열을 따라가며 계단처럼 이어 긋기
      const x0 = fx + c * cw, y0 = fy + edge + waves[c]; // 이 열의 변 높이
      if (c === 0) ctx.moveTo(x0, y0);             // 첫 열은 시작점
      else ctx.lineTo(x0, y0);                     // 이후는 이전 열 끝에서 이어짐(세로 단차가 선으로 연결돼 자연스러움)
      ctx.lineTo(x0 + cw, y0);                     // 이 열의 가로 변
    }
    ctx.stroke();
  }
  ctx.beginPath();                                 // 깃대 쪽 세로 변 하나만(깃발이 매달린 쪽 — 여기만 있으면 충분)
  ctx.moveTo(fx, fy + waves[0]);
  ctx.lineTo(fx, fy + fh + waves[0]);
  ctx.stroke();
}

// ── ★ 2등신 꼬마 캐릭터 그리기 (주황 티셔츠 + 갈색 머리 — 사용자 확정, 오리지널) ──
// x = 발 위치(화면 가로), footY = 발바닥 높이, u = 크기 단위(머리 반지름),
// pose = 자세("run" 달리기 / "stand" 서 있기 / "jump" 공중(다리 접기) / "duck" 엎드려 기어가기)
function drawKid(ctx, x, footY, u, pose) {
  if (pose === "duck") {                                 // 엎드린 자세는 모양이 아예 달라서 따로 그림
    drawKidDuck(ctx, x, footY, u);
    return;
  }
  const running = pose === "run";                        // 달리는 중인가
  const jumping = pose === "jump";                       // 공중(점프)인가
  const swing = running ? Math.sin(animT * 11) : 0;      // 달릴 때 팔다리 흔들림(-1~1)
  const bob = running ? Math.abs(Math.sin(animT * 11)) * u * 0.14 // 달리면 통통
            : jumping ? 0                                // 공중에서는 들썩임 없음(포물선이 움직임을 담당)
            : Math.sin(animT * 2.2) * u * 0.05;          // 서 있으면 숨쉬기
  const hipY = footY - u * 1.1 - bob;                    // 엉덩이(다리 시작) 높이
  const bodyH = u * 0.95;                                // 몸통 높이(2등신 = 머리가 몸만큼 큼)
  const headCy = hipY - bodyH - u * 0.72;                // 머리 중심 높이

  ctx.lineWidth = Math.max(2, u * 0.1);                  // 픽셀 느낌 테두리 두께

  // ① 다리 두 개 — 달릴 땐 앞뒤로 갈라지고, 공중에서는 뒤로 접음
  ctx.strokeStyle = PANTS;                               // 바지색 굵은 선으로 다리 표현
  ctx.lineWidth = Math.max(4, u * 0.3);
  ctx.lineCap = "round";                                 // 다리 끝 둥글게
  let f1x, f1y, f2x, f2y;                                // 두 발이 놓일 위치
  if (jumping) {                                         // 공중 자세: 두 다리를 살짝 접어 몸 쪽으로
    f1x = x + u * 0.3;  f1y = footY - u * 0.22;          // 앞다리(조금 앞, 들려 있음)
    f2x = x - u * 0.42; f2y = footY - u * 0.34;          // 뒷다리(뒤로 접힘)
  } else {                                               // 달리기·서 있기: 흔들리는 다리
    f1x = x + swing * u * 0.55; f1y = footY - Math.max(0, swing) * u * 0.28;  // 앞으로 차면 살짝 들림
    f2x = x - swing * u * 0.55; f2y = footY - Math.max(0, -swing) * u * 0.28; // 반대쪽 다리
  }
  ctx.beginPath();                                       // 앞다리
  ctx.moveTo(x, hipY);
  ctx.lineTo(f1x, f1y);
  ctx.stroke();
  ctx.beginPath();                                       // 뒷다리
  ctx.moveTo(x, hipY);
  ctx.lineTo(f2x, f2y);
  ctx.stroke();
  ctx.fillStyle = SHOES;                                 // 신발: 다리 끝 작은 타원
  ctx.beginPath();
  ctx.ellipse(f1x + u * 0.12, f1y, u * 0.24, u * 0.14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(f2x + u * 0.12, f2y, u * 0.24, u * 0.14, 0, 0, Math.PI * 2);
  ctx.fill();

  // ② 몸통 — 주황 티셔츠(둥근 네모)
  ctx.fillStyle = SHIRT;
  ctx.strokeStyle = SHIRT_EDGE;
  ctx.lineWidth = Math.max(2, u * 0.1);
  ctx.beginPath();
  ctx.roundRect(x - u * 0.5, hipY - bodyH, u * 1.0, bodyH, u * 0.25); // 몸통 상자
  ctx.fill();
  ctx.stroke();

  // ③ 팔 — 달릴 땐 다리와 반대로 흔들리고, 공중에서는 만세하듯 위로
  ctx.strokeStyle = SKIN;                                // 팔은 피부색 선
  ctx.lineWidth = Math.max(4, u * 0.22);
  ctx.beginPath();
  ctx.moveTo(x, hipY - bodyH * 0.75);                    // 어깨에서
  if (jumping) {                                         // 공중이면
    ctx.lineTo(x + u * 0.5, hipY - bodyH * 0.75 - u * 0.55); // 앞위로 번쩍(신나는 점프)
  } else {                                               // 평소엔
    ctx.lineTo(x - swing * u * 0.5, hipY - bodyH * 0.75 + u * 0.5); // 아래로 흔들
  }
  ctx.stroke();

  // ④ 머리 — 큰 동그라미(2등신의 핵심). 갸우뚱 중이면 목을 축으로 기울임(스펙 §5 — 틀려도 부드럽게)
  const tiltA = tiltT > 0 ? Math.sin((1 - tiltT / TILT_SEC) * Math.PI) * 0.35 : 0; // 갸우뚱 각도(기울었다 스스로 돌아옴)
  ctx.save();                                            // (붓 상태 저장 — 기울임을 머리에만 적용하려고)
  if (tiltA !== 0) {                                     // 갸우뚱 중이면
    ctx.translate(x, headCy + u * 0.6);                  // 목 근처를 회전 축으로 삼아
    ctx.rotate(tiltA);                                   // 머리를 갸웃 기울이고
    ctx.translate(-x, -(headCy + u * 0.6));              // 축을 원래 자리로
  }
  ctx.fillStyle = SKIN;
  ctx.strokeStyle = SKIN_EDGE;
  ctx.lineWidth = Math.max(2, u * 0.1);
  ctx.beginPath();
  ctx.arc(x, headCy, u, 0, Math.PI * 2);                 // 얼굴 동그라미
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = HAIR;                                  // 머리카락: 위쪽 반원 + 앞머리
  ctx.beginPath();
  ctx.arc(x, headCy, u, Math.PI, 0);                     // 머리 윗부분 덮기
  ctx.fill();
  ctx.beginPath();                                       // 앞머리(오른쪽 이마 쪽 삐죽)
  ctx.arc(x + u * 0.55, headCy - u * 0.35, u * 0.32, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#3a2a1a";                             // 눈: 오른쪽(가는 방향)을 보는 점 두 개
  ctx.beginPath();
  ctx.arc(x + u * 0.32, headCy + u * 0.12, u * 0.09, 0, Math.PI * 2); // 앞눈
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + u * 0.72, headCy + u * 0.12, u * 0.09, 0, Math.PI * 2); // 더 앞쪽 눈(옆모습 느낌)
  ctx.fill();
  ctx.strokeStyle = "#b5652a";                           // 입: 작은 미소
  ctx.lineWidth = Math.max(2, u * 0.08);
  ctx.beginPath();
  ctx.arc(x + u * 0.5, headCy + u * 0.42, u * 0.18, 0.15 * Math.PI, 0.7 * Math.PI); // 씩 웃는 호
  ctx.stroke();
  ctx.fillStyle = "#ffb3a0";                             // 볼: 발그레한 점
  ctx.beginPath();
  ctx.arc(x + u * 0.18, headCy + u * 0.38, u * 0.13, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();                                         // 기울임 원래대로(다른 그림에 영향 없게)
  if (tiltA !== 0) {                                     // 갸우뚱 중엔 머리 옆에 "어…?" 글자(나무라지 않는 반응)
    ctx.font = "bold " + Math.round(u * 0.85) + "px 'Malgun Gothic', sans-serif";
    ctx.textAlign = "center";
    ctx.strokeStyle = "rgba(255,255,255,0.9)";           // 흰 테두리로 또렷하게
    ctx.lineWidth = 4;
    ctx.strokeText("어…?", x + u * 1.3, headCy - u * 1.25);
    ctx.fillStyle = "#7a4a21";                           // 머리색과 같은 갈색 글자
    ctx.fillText("어…?", x + u * 1.3, headCy - u * 1.25);
  }
}

// ── 엎드려 기어가는 꼬마 (숙이기 통과 전용 — 머리 꼭대기 약 2.05u로, 담 빈틈 2.4u보다 낮음) ──
function drawKidDuck(ctx, x, footY, u) {
  const crawl = Math.sin(animT * 12);                    // 기어갈 때 팔다리 꼼지락(-1~1)
  ctx.lineCap = "round";                                 // 선 끝 둥글게
  // ① 뒷다리 — 뒤로 접혀 바닥을 미는 모양
  ctx.strokeStyle = PANTS;                               // 바지색
  ctx.lineWidth = Math.max(4, u * 0.28);
  ctx.beginPath();
  ctx.moveTo(x - u * 0.45, footY - u * 0.45);            // 엉덩이 쪽에서
  ctx.lineTo(x - u * 0.9 + crawl * u * 0.08, footY);     // 뒤로 뻗어 바닥에
  ctx.stroke();
  ctx.beginPath();                                       // 반대쪽 다리(살짝 어긋나게)
  ctx.moveTo(x - u * 0.35, footY - u * 0.45);
  ctx.lineTo(x - u * 0.75 - crawl * u * 0.08, footY);
  ctx.stroke();
  ctx.fillStyle = SHOES;                                 // 신발 한 짝(뒤쪽 끝)
  ctx.beginPath();
  ctx.ellipse(x - u * 0.95 + crawl * u * 0.08, footY, u * 0.2, u * 0.12, 0, 0, Math.PI * 2);
  ctx.fill();
  // ② 몸통 — 옆으로 길게 누운 주황 티셔츠(납작 엎드림)
  ctx.fillStyle = SHIRT;
  ctx.strokeStyle = SHIRT_EDGE;
  ctx.lineWidth = Math.max(2, u * 0.1);
  ctx.beginPath();
  ctx.roundRect(x - u * 0.7, footY - u * 0.95, u * 1.4, u * 0.6, u * 0.25); // 가로로 긴 몸통
  ctx.fill();
  ctx.stroke();
  // ③ 앞팔 — 앞을 짚으며 기어감
  ctx.strokeStyle = SKIN;                                // 피부색 선
  ctx.lineWidth = Math.max(4, u * 0.2);
  ctx.beginPath();
  ctx.moveTo(x + u * 0.4, footY - u * 0.6);              // 어깨(몸 앞쪽)에서
  ctx.lineTo(x + u * 0.7 + crawl * u * 0.1, footY);      // 바닥을 짚음
  ctx.stroke();
  // ④ 머리 — 몸 앞에 낮게(엎드린 핵심). 얼굴은 서 있을 때와 같게, 표정도 즐겁게(무섭지 않게)
  const hx = x + u * 0.85;                               // 머리 중심(몸 앞쪽)
  const hy = footY - u * 1.05;                           // 머리 중심 높이(꼭대기 ≈ footY − 2.05u)
  ctx.fillStyle = SKIN;
  ctx.strokeStyle = SKIN_EDGE;
  ctx.lineWidth = Math.max(2, u * 0.1);
  ctx.beginPath();
  ctx.arc(hx, hy, u, 0, Math.PI * 2);                    // 얼굴 동그라미
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = HAIR;                                  // 머리카락: 위 반원 + 앞머리
  ctx.beginPath();
  ctx.arc(hx, hy, u, Math.PI, 0);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(hx + u * 0.55, hy - u * 0.35, u * 0.32, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#3a2a1a";                             // 눈 두 개(가는 방향을 봄)
  ctx.beginPath();
  ctx.arc(hx + u * 0.32, hy + u * 0.12, u * 0.09, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(hx + u * 0.72, hy + u * 0.12, u * 0.09, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#b5652a";                           // 씩 웃는 입
  ctx.lineWidth = Math.max(2, u * 0.08);
  ctx.beginPath();
  ctx.arc(hx + u * 0.5, hy + u * 0.42, u * 0.18, 0.15 * Math.PI, 0.7 * Math.PI);
  ctx.stroke();
  ctx.fillStyle = "#ffb3a0";                             // 볼 발그레
  ctx.beginPath();
  ctx.arc(hx + u * 0.18, hy + u * 0.38, u * 0.13, 0, Math.PI * 2);
  ctx.fill();
}

// ── ★ 게임 장면 그리기: 배경 + 길가 장식 + 장애물(가시/벽돌담) + 캐릭터 ──
// (main의 drawGame이 게임 화면에서 호출. 글자들은 main이 이 위에 그립니다)
export function drawRunnerGame(ctx, w, h) {
  lastW = w;                                       // 화면 크기 기억(골인 폭죽이 터질 자리 계산용)
  lastH = h;
  drawRunnerBg(ctx, w, h);                         // 배경 먼저(하늘·구름·언덕·땅 — 달린 만큼 흐름)
  const groundY = getGroundY(h);                   // 땅 표면 높이
  const u = kidU(h);                               // 캐릭터 크기 단위(머리 반지름 — updateRunner의 통과 계산과 같은 값)

  // ① 길가 장식 — 세계 좌표에 일정 간격으로 심어두고, 화면에 보이는 것만 그림
  const firstDeco = Math.floor((worldX - w * CHAR_X) / DECO_GAP) - 1; // 화면 왼쪽 끝 근처의 장식 번호
  for (let i = firstDeco; i * DECO_GAP < worldX + w; i++) {           // 화면 오른쪽 끝까지
    if (i < 0) continue;                           // 출발점 앞쪽에는 장식 없음
    const sx = toScreenX(i * DECO_GAP, w);         // 화면 위치로 바꿔서
    if (sx < -40 || sx > w + 40) continue;         // 화면 밖이면 건너뜀
    drawDeco(ctx, i % 3, sx, groundY, Math.max(14, h * 0.03)); // 종류는 번호로 돌려가며(꽃→풀→덤불)
  }

  // ② 장애물 — 멈춤 자리마다 이번 판 순서표(점프/숙이기 섞임)대로 그림(스펙 6단계 — 10개까지만)
  for (let i = Math.max(0, stopIdx - 2); i < RUN_TOTAL && stopPos(i) < worldX + w + 100; i++) { // ★ 지난 자리(−2)부터 화면 오른쪽 끝까지 그림
                                                   //   (검증 확정 2건: 지나친 것을 안 그리면 뿅 사라지고, "+2개 고정"은
                                                   //    초광폭 화면에서 세 칸 앞 장애물이 화면 안쪽에서 뿅 나타났음. 10개 넘게는 없음)
    const sx = toScreenX(stopPos(i), w);           // 장애물의 화면 위치
    if (sx < -u * 3 || sx > w + u * 3) continue;   // 화면 밖이면 건너뜀(장애물 반폭보다 넉넉한 여유)
    if (obKind(i) === "jump") {                    // 점프 자리라면
      drawJumpObstacle(ctx, sx, groundY, u);       // 공중 플랫폼 + 가시
    } else {                                       // 숙이기 자리라면
      drawDuckObstacle(ctx, sx, groundY, h, u);    // 위에서 내려온 벽돌담
    }
  }

  // ②-2 골인 깃발 — 마지막 장애물 다음 자리에 서 있는 체크무늬 결승 깃발(스펙 6단계)
  const gx = toScreenX(goalPos(), w);              // 깃대의 화면 위치
  if (gx > -u * 4 && gx < w + u * 4) {             // 화면 근처일 때만 그림(깃발 폭보다 넉넉한 여유)
    drawGoalFlag(ctx, gx, groundY, u);             // 깃대 + 체크무늬 깃발
  }

  // ③ 캐릭터 — 화면 30% 지점 고정(카메라가 세계를 밀어줌). 통과 동작 중이면 발 높이·자세가 바뀜(스펙 4단계)
  let footY = groundY;                             // 평소엔 발이 땅 위
  let pose = mode === "run" ? "run" : "stand";     // 달리는 중 / 서서 기다리는 중
  if (mode === "jump") {                           // 점프로 통과하는 중이라면
    const platTop = groundY - u * 3.5 - 4;         // 플랫폼 윗면(잔디 띠 위) 높이
    const secs = [JUMP_UP_SEC, JUMP_RUN_SEC, JUMP_DOWN_SEC]; // 구간별 시간(updateRunner와 같은 값)
    const t = Math.min(1, phaseT / secs[Math.min(phase, 2)]); // 지금 구간의 진행 비율(0~1)
    if (phase === 0) {                             // ① 뛰어오르는 중
      footY = groundY + (platTop - groundY) * t - u * 1.5 * Math.sin(Math.PI * t); // 포물선을 그리며 플랫폼 위로
      pose = "jump";                               // 공중 자세(다리 접고 만세)
    } else if (phase === 1) {                      // ② 플랫폼 위를 건너는 중
      footY = platTop;                             // 발판 위에 딱 붙어서
      pose = "run";                                // 다다다 달리는 자세
    } else {                                       // ③ 뛰어내리는 중
      footY = platTop + (groundY - platTop) * t - u * 1.9 * Math.sin(Math.PI * t); // 포물선으로 땅에 착지
      pose = "jump";                               // 공중 자세
    }
  } else if (mode === "duck") {                    // 엎드려 통과하는 중이라면
    pose = "duck";                                 // 기어가는 자세(머리가 담 빈틈보다 낮음)
  } else if (mode === "victory") {                 // ★ 골인 축하 중이라면(스펙 6단계)
    const hop = Math.abs(Math.sin(victoryT * 5));  // 신나서 폴짝폴짝(★victoryT 기준 — 골인 순간 0에서 시작해
                                                   //   땅에서 매끄럽게 이어짐. 검증 확정: animT 기준이면 골인 프레임에 공중으로 튀었음)
    footY = groundY - u * 0.7 * hop;               // 뛰어오른 높이만큼 발이 들림
    pose = "jump";                                 // 축하 내내 만세 자세(검증 확정: 높이에 따라 자세를 바꾸면
                                                   //   jump↔stand의 팔다리 위치가 달라 폴짝마다 뚝뚝 끊겨 보였음)
  }
  // ③-2 ★ 통과 이펙트(7단계 다듬기 — 사용자 확정): 엎드려 지날 때 뒤로 흐르는 "슝" 속도선(캐릭터보다 먼저 = 뒤에 깔림)
  ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";   // 흰 선(흙·벽돌 위에서 속도감이 잘 보임)
  ctx.lineCap = "round";                           // 선 끝 둥글게
  for (const s of speedLines) {                    // 만들어진 선을 하나씩
    const k = 1 - s.t / s.life;                    // 남은 수명 비율(1 → 0)
    ctx.globalAlpha = k * 0.8;                     // 사라질수록 옅게
    ctx.lineWidth = Math.max(2, u * 0.14 * k);     // 가늘어지며 사라짐
    const sx = w * CHAR_X - u * 1.2 - (1 - k) * u * 3.4; // 꼬마 뒤에서 시작해 점점 뒤로 흘러감
    ctx.beginPath();
    ctx.moveTo(sx - s.len, s.y);                   // 선 하나 긋기
    ctx.lineTo(sx, s.y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;                             // 투명도 원래대로

  drawKid(ctx, w * CHAR_X, footY, u, pose);        // 계산한 높이·자세로 꼬마 그리기

  // ③-3 ★ 착지 흙먼지 — 꼬마 발밑에서 폴폴(캐릭터 위에 그려야 발 앞쪽 먼지가 자연스러움)
  for (const p of dusts) {                         // 먼지 알갱이를 하나씩
    const k = 1 - p.t / p.life;                    // 남은 수명 비율(1 → 0)
    ctx.globalAlpha = Math.max(0, k) * 0.55;       // 원래도 옅고, 사라질수록 더 옅게
    ctx.fillStyle = "#c9a877";                     // 흙빛 베이지(땅에서 인 먼지니까)
    ctx.beginPath();
    ctx.arc(toScreenX(p.x, w), p.y, p.r * (1.4 - 0.4 * k), 0, Math.PI * 2); // ★세계 좌표 → 화면 좌표(땅에 남아 뒤로 흘러감)
    ctx.fill();
  }
  ctx.globalAlpha = 1;                             // 투명도 원래대로

  // ④ 통과 순간 팝 글자 — "폴짝!"(점프) / "슝~!"(숙이기) 잠깐 떠올랐다 사라짐
  if (popT > 0) {                                  // 팝이 남아 있으면
    const pt = 1 - popT / POP_SEC;                 // 진행 비율(0→1)
    const py = footY - u * 4.9 - pt * 24;          // ★꼬마 "발 높이" 기준 머리 위(검증 지적: 땅 기준이면 플랫폼 위 꼬마 얼굴에 겹쳤음)
    ctx.font = "bold " + Math.round(u * 1.05) + "px 'Malgun Gothic', sans-serif";
    ctx.textAlign = "center";
    ctx.globalAlpha = Math.min(1, (1 - pt) * 2.5); // 끝에서 사르르 사라짐
    ctx.strokeStyle = "rgba(255,255,255,0.95)";    // 흰 테두리로 또렷하게
    ctx.lineWidth = 5;
    const popTxt = popKind === "jump" ? "폴짝!" : "슝~!"; // 종류별 글자
    ctx.strokeText(popTxt, w * CHAR_X, py);
    ctx.fillStyle = popKind === "jump" ? "#c98a00" : "#1d4f9c"; // 점프=금색, 숙이기=파랑
    ctx.fillText(popTxt, w * CHAR_X, py);
    ctx.globalAlpha = 1;                           // 투명도 원래대로
  }

  // ⑤ 폭죽 — 골인하면 터짐(완료 카드 뒤에서도 계속 보이게 main이 clear 화면에서도 그려 줍니다 — 스펙 6단계)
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
