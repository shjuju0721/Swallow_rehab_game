// ═══════════════════════════════════════════════
// bowling.js — 9번 게임 "기침 볼링"(기침하기)의 그림과 볼링 세계를 맡는 파일
//   · 판정(마이크 소리)은 mic.js와 main.js가 하고, 이 파일은 "보이는 것 + 핀·공의 움직임"을 담당해요
//
// 스펙 1단계: 볼링장 배경(원근 레인) / ★스펙 5단계(2026-08-06): 핀 10개 + 볼링공 + 쓰러지는 연출
//   · main이 기침 세기 등급(1=살살/2=보통/3=세게)으로 rollBall(lv)을 부르면 공이 굴러가 핀을 쓰러뜨립니다
//   · 원근(멀수록 좁아짐)으로 레인을 그려서, 위쪽이 "핀이 서는 안쪽"으로 보이게 했어요
// ★스펙 7단계 다듬기(2026-08-07, 사용자 확정 3건) — 카드9의 마지막 단계:
//   ① 핀 "튕겨 날아가기": 옆으로 기울며 흐려지던 것 → 뒤로 튕기며 빙글 돌고 바닥에 통통 튀다가 피트로 쏙
//      (세게 기침일수록 더 멀리·더 빠르게 튐 = 내 기침이 셌다는 게 눈에 보임)
//   ② 스트라이크 "부드러운 빛": 화면 번쩍 대신 금색 빛이 은은하게 퍼짐 + 글자가 통! 튀어나옴 + 금색 반짝이가 흩날림
//      (어르신께 갑작스러운 화면 번쩍임은 눈부시고 불편할 수 있어서 스펙의 "화면 번쩍"을 이 방식으로 바꿈)
//   ③ 볼링공 "손가락 구멍 3개 + 회전": 굴러가는 만큼 구멍이 같이 돌아 "구른다"는 게 보임
// ★ 저작권 주의(다른 스테이지와 같은 원칙): 그림 파일 없이 전부 코드로 그린 오리지널입니다.
// ═══════════════════════════════════════════════

// ── 볼링장 색 (사용자 확정: 나무 레인 테마 — 카드9 표지와 같은 톤) ──
const WALL_TOP    = "#2f3a56";  // 뒷벽 위쪽: 짙은 남색(핀이 흰색이라 뒤가 어두워야 또렷하게 보여요)
const WALL_BOTTOM = "#4a5578";  // 뒷벽 아래쪽: 조금 밝은 남색(위에서 아래로 은은하게)
const PIT         = "#1b2233";  // 핀 뒤 구멍(쓰러진 핀이 떨어지는 어두운 공간)
const LANE_LIGHT  = "#e8c48f";  // 레인 나무: 밝은 단풍나무색(멀리 = 밝게)
const LANE_DARK   = "#d0a163";  // 레인 나무: 가까운 쪽 진한 색
const LANE_LINE   = "#bb8f52";  // 나무 널 사이 선(가느다란 결)
const DECK        = "#f0dbb6";  // 핀 데크(핀이 서는 맨 안쪽 바닥) — 살짝 더 밝게 구분
const GUTTER      = "#3c4450";  // 양옆 홈통(거터): 짙은 회색
const GUTTER_EDGE = "#22272f";  // 홈통 테두리(움푹 팬 느낌)
const FOUL        = "#c0392b";  // 파울 라인: 빨간 선
const APPROACH    = "#b0834f";  // 어프로치(공을 던지는 맨 앞 바닥): 레인보다 어두운 나무
const FLOOR       = "#5c4632";  // 레인 양옆의 볼링장 바닥: 짙은 갈색(밝은 레인이 도드라져 보이게)

// ── 레인의 자리 계산 (원근: 위로 갈수록 좁아짐) ──
// w·h = 게임 화면의 가로·세로 크기
function laneGeom(w, h) {
  return {
    cx: w / 2,                                   // 레인 한가운데(가로)
    frontY: h * 0.95,                            // 레인 맨 앞(가까운 쪽) 높이
    backY: h * 0.20,                             // 레인 맨 안쪽(핀 자리) 높이
    frontHalf: Math.max(60, w * 0.31),           // 맨 앞의 반쪽 폭(넓게)
    backHalf: Math.max(28, w * 0.15),            // 맨 안쪽의 반쪽 폭(좁게 = 멀어 보임)
  };
}

// 레인 위의 한 지점 — t = 0이면 맨 앞(가까이), 1이면 맨 안쪽(핀 자리)
function laneAt(g, t) {
  return {
    y: g.frontY + (g.backY - g.frontY) * t,      // 그 지점의 화면 높이
    half: g.frontHalf + (g.backHalf - g.frontHalf) * t, // 그 지점의 반쪽 폭
  };
}

// ── ★ 볼링장 배경 그리기 (main의 drawGame이 호출) ──
export function drawBowlingBg(ctx, w, h) {
  const g = laneGeom(w, h);                      // 이 화면 크기에 맞는 레인 자리 계산

  // ⓪ ★ 화면 전체를 먼저 채우기 — 레인은 사다리꼴이라 양옆이 남는데, 안 칠하면 웹페이지 미색이 그대로 비치고
  //    움직이는 그림(공·핀)의 잔상이 그 자리에 쌓입니다(검증 확정. 다른 게임들의 배경 함수도 전부 이렇게 시작해요)
  ctx.fillStyle = FLOOR;
  ctx.fillRect(0, 0, w, h);                      // 볼링장 바닥색으로 도화지 전체 덮기

  // ① 뒷벽 — 레인 안쪽 끝보다 위쪽 전부(핀 뒤의 벽)
  const wall = ctx.createLinearGradient(0, 0, 0, g.backY); // 위에서 아래로 은은한 그러데이션
  wall.addColorStop(0, WALL_TOP);                // 맨 위 색
  wall.addColorStop(1, WALL_BOTTOM);             // 레인 근처 색
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, w, g.backY);                // 뒷벽 채우기

  // ② 핀 뒤 구멍 — 벽 아래쪽의 어두운 띠(쓰러진 핀이 떨어지는 곳처럼 보이게)
  ctx.fillStyle = PIT;
  ctx.fillRect(g.cx - g.backHalf * 1.6, g.backY - Math.max(14, h * 0.045), g.backHalf * 3.2, Math.max(14, h * 0.045));

  // ③ 어프로치(맨 앞 바닥) — 레인 앞쪽부터 화면 아래 끝까지
  ctx.fillStyle = APPROACH;
  ctx.fillRect(0, g.frontY, w, h - g.frontY);

  // ④ 양옆 홈통(거터) — 레인 바깥으로 살짝 넓은 사다리꼴 두 개
  const gutW = Math.max(10, w * 0.045);          // 홈통 폭(앞쪽 기준)
  for (const side of [-1, 1]) {                  // 왼쪽(−1)·오른쪽(+1)
    ctx.beginPath();
    ctx.moveTo(g.cx + side * g.frontHalf, g.frontY);                    // 레인 앞 모서리에서
    ctx.lineTo(g.cx + side * (g.frontHalf + gutW), g.frontY);           // 바깥쪽으로
    ctx.lineTo(g.cx + side * (g.backHalf + gutW * 0.48), g.backY);      // 안쪽 끝 바깥 모서리(원근으로 좁게)
    ctx.lineTo(g.cx + side * g.backHalf, g.backY);                      // 레인 안쪽 모서리로
    ctx.closePath();
    ctx.fillStyle = GUTTER;                      // 짙은 회색 홈
    ctx.fill();
    ctx.strokeStyle = GUTTER_EDGE;               // 테두리로 움푹 팬 느낌
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // ⑤ 레인(나무 바닥) — 위가 좁은 사다리꼴
  ctx.save();                                    // (붓 상태 저장 — 나무 결을 레인 안에만 그리려고)
  ctx.beginPath();
  ctx.moveTo(g.cx - g.frontHalf, g.frontY);      // 앞 왼쪽
  ctx.lineTo(g.cx + g.frontHalf, g.frontY);      // 앞 오른쪽
  ctx.lineTo(g.cx + g.backHalf, g.backY);        // 안쪽 오른쪽
  ctx.lineTo(g.cx - g.backHalf, g.backY);        // 안쪽 왼쪽
  ctx.closePath();
  const lane = ctx.createLinearGradient(0, g.frontY, 0, g.backY); // 가까운 쪽 → 안쪽 그러데이션
  lane.addColorStop(0, LANE_DARK);               // 가까운 쪽은 진한 나무
  lane.addColorStop(1, LANE_LIGHT);              // 안쪽은 밝은 나무(조명 받는 느낌)
  ctx.fillStyle = lane;
  ctx.fill();
  ctx.clip();                                    // 여기부터는 레인 안에만 그려지게 가두기

  // ⑤-2 나무 널 — 앞의 넓은 간격에서 안쪽의 좁은 간격으로 이어 그으면 자연스럽게 원근이 생겨요
  ctx.strokeStyle = LANE_LINE;
  ctx.lineWidth = 1.5;
  ctx.beginPath();                               // 선을 한 경로에 모아 한 번에 긋기(가볍게)
  const planks = 12;                             // 널 개수
  for (let i = 1; i < planks; i++) {             // 널과 널 사이 선마다
    const r = i / planks;                        // 왼쪽 끝(0) ~ 오른쪽 끝(1) 사이 비율
    ctx.moveTo(g.cx - g.frontHalf + g.frontHalf * 2 * r, g.frontY); // 앞쪽 자리에서
    ctx.lineTo(g.cx - g.backHalf + g.backHalf * 2 * r, g.backY);    // 안쪽 자리로(멀수록 모임)
  }
  ctx.stroke();
  ctx.restore();                                 // 가두기 해제(붓 상태 복구)

  // ⑥ 핀 데크 — 레인 맨 안쪽의 밝은 바닥(핀이 서는 자리. 핀은 스펙 5단계에서 올립니다)
  const d0 = laneAt(g, 0.86);                    // 데크가 시작되는 자리
  ctx.beginPath();
  ctx.moveTo(g.cx - d0.half, d0.y);              // 데크 앞 왼쪽
  ctx.lineTo(g.cx + d0.half, d0.y);              // 데크 앞 오른쪽
  ctx.lineTo(g.cx + g.backHalf, g.backY);        // 데크 안쪽 오른쪽
  ctx.lineTo(g.cx - g.backHalf, g.backY);        // 데크 안쪽 왼쪽
  ctx.closePath();
  ctx.fillStyle = DECK;                          // 살짝 밝은 바닥으로 구분
  ctx.fill();

  // ⑦ 파울 라인 — 레인 맨 앞의 빨간 가로선(여기부터가 레인이라는 표시)
  ctx.strokeStyle = FOUL;
  ctx.lineWidth = Math.max(3, h * 0.008);
  ctx.beginPath();
  ctx.moveTo(g.cx - g.frontHalf, g.frontY);      // 앞 왼쪽에서
  ctx.lineTo(g.cx + g.frontHalf, g.frontY);      // 앞 오른쪽까지
  ctx.stroke();
}

// ═══════════════════════════════════════════════
// ★ 스펙 5단계: 핀 10개 + 볼링공 + 쓰러지는 연출 (2026-08-06)
// ═══════════════════════════════════════════════

// ── 핀이 서는 자리 — 클래식 삼각형 배치(스펙 §3 "클래식 볼링장 느낌") ──
// t = 레인 깊이(0 앞 ~ 1 맨 안쪽), u = 그 지점 폭 안에서의 좌우 비율(−1 왼쪽 끝 ~ +1 오른쪽 끝)
// 1번 핀(맨 앞 가운데)이 공과 제일 먼저 만나고, 뒤로 갈수록 한 줄에 핀이 하나씩 늘어요
const PIN_SPOTS = [
  { t: 0.885, u: 0 },                                                     // 1번 핀(맨 앞 가운데)
  { t: 0.925, u: -0.30 }, { t: 0.925, u: 0.30 },                          // 2열(2개)
  { t: 0.960, u: -0.58 }, { t: 0.960, u: 0 }, { t: 0.960, u: 0.58 },      // 3열(3개)
  { t: 0.992, u: -0.84 }, { t: 0.992, u: -0.28 },                         // 맨 뒷열(4개)
  { t: 0.992, u: 0.28 }, { t: 0.992, u: 0.84 },
];
// ── ★7단계(사용자 확정): 볼링공의 손가락 구멍 3개 ──
//   lx = 공 가운데에서 좌우로 떨어진 정도(공 반지름을 1로 친 값) / ph = 도는 위상(구멍끼리 조금씩 어긋나 삼각형처럼 보이게)
//   공은 우리에게서 멀어지며 구르니까, 앞면의 구멍은 아래로 흘러내려 가다가 공 뒤로 넘어가 사라집니다
const BALL_HOLES = [
  { lx: -0.24, ph: 0.28 },                       // 검지 구멍(왼쪽 위)
  { lx: 0.24, ph: 0.28 },                        // 중지 구멍(오른쪽 위)
  { lx: 0.00, ph: -0.34 },                       // 엄지 구멍(가운데 아래)
];

const FALL_SEC = 0.55;        // 핀 하나가 튕겨 날아가 사라지기까지 걸리는 시간(초)
                              //   ★7단계에서 0.38→0.55로 늘림 — 통 튀어올랐다가 바닥에 한 번 통통 튀는 걸 볼 시간이 필요해서
const PIN_GRAV = 44;          // ★7단계: 튕겨 오른 핀을 다시 끌어내리는 중력(핀 높이 단위 / 초² — 클수록 빨리 떨어져요)
                              //   ★수치가 큰 이유: 중력이 약하면 핀이 천천히 붕 떠서 FALL_SEC(0.55초) 안에 바닥에 못 닿아
                              //   "통통 튀는" 게 아예 안 보입니다. 세게 올리고 빨리 떨어뜨려야 짧은 시간에 통통이 보여요
                              //   ★38→44 상향(검증 지적): 38이면 "세게" 기침의 첫 착지가 0.46초라 페이드 시작(0.41초)과 겹쳐
                              //   가장 신나야 할 세게 기침에서만 통통이 안 보였습니다. 44면 세게도 0.40초 안에 착지해요
const PIN_BOUNCE = 0.42;      // ★7단계: 바닥에 닿았을 때 다시 튀어오르는 비율(0.42 = 부딪히기 전 힘의 42%만 남음)
const PIN_BOUNCE_MAX = 2;     // ★7단계: 통통 튀는 최대 횟수(그 뒤엔 바닥을 미끄러지며 피트로 들어감)
const STRIKE_SEC = 1.7;       // "스트라이크!" 문구가 떠 있는 시간(초)
const STRIKE_GLOW_SEC = 0.4;  // ★7단계: 스트라이크 순간 금색 빛이 은은하게 퍼지는 시간(초)
                              //   ★사용자 확정 2026-08-07: "화면 번쩍"이 아니라 "부드러운 빛" — 어르신께 갑작스러운 번쩍임은 눈부시고 불편할 수 있어서
const RACK_WAIT = 2.2;        // 다 쓰러진 뒤 다음(쉬기/클리어)으로 넘어가기까지 기다리는 시간(초 — 칭찬 문구 읽을 시간)
const FRAMES_TOTAL = 3;       // ★ 총 프레임 수(스펙 §6 — 세기에 따라 총 기침 3~9번, 임상 안전 10회 이내)
const REST_MIN_SEC = 3.0;     // 프레임 사이 최소 쉬는 시간(초) — 사용자 확정 2026-08-06: "3초 쉬고 + 기침으로 재개"
const VICTORY_SEC = 3.0;      // 3프레임 클리어 축하(폭죽) 시간(초) — 다른 스테이지들과 같은 3초

// ── 핀·공 상태 ──
let pins = [];                // 핀 10개 [{t, u, knocked(쓰러뜨리기로 정해짐), fallT(쓰러짐 진행 시계), dir(쓰러질 방향)}]
let ball = null;              // 굴러가는 공 {t(0 앞~1 핀), lv(세기 등급), dur(걸리는 시간), hit(핀을 쳤는가)} — 없으면 null
let pendingLv = 0;            // ★ 공이 굴러가는 중에 또 기침했을 때 "다음 굴림" 예약(0 = 예약 없음)
                              //   (기침을 버리지 않으려고 — 공이 끝나면 예약된 세기로 바로 굴러갑니다)
let strikeT = 0;              // "스트라이크!" 문구가 남은 시간(초)
let strikeGlowT = 0;          // ★7단계: 스트라이크 금색 빛이 남은 시간(초 — 0.4초 동안 은은하게 퍼졌다 사라짐)
let sparkles = [];            // ★7단계: 스트라이크 금색 반짝이들 [{rx, ry, vx, vy, life, size, color}] — 좌표는 화면 비율(창 크기가 바뀌어도 안전)
let praiseT = 0;              // "와! 다 쓰러뜨렸어요!" 문구가 남은 시간(초 — 스트라이크가 아닐 때의 칭찬)
let rackDoneT = 0;            // 다 쓰러진 뒤 다음 단계(쉬기/클리어)로 넘어가기까지 남은 시간(초)
let frame = 1;                // ★ 지금 몇 번째 프레임인가(1~3 — 스펙 6단계)
let mode = "play";            // 진행 상태: "play"(기침 받는 중) / "rest"(쉬는 중) / "ready"(준비되면 콜록) / "victory"(클리어 축하)
let restT = 0;                // 쉬는 시간이 흐른 시간(초)
let victoryT = 0;             // 클리어 축하가 흐른 시간(초)
let strikes = 0;              // 이번 판 스트라이크 횟수(완료 카드·기록용)
let fireworks = [];           // 축하 폭죽 조각들 [{rx, ry, vx, vy, life, color}] — ★좌표는 화면 비율(러너의 리사이즈 교훈 §18)
let fwTimer = 0;              // 다음 폭죽 한 발까지 남은 시간(초)

// ── 핀 10개를 새로 세우기 ──
function resetPins() {
  pins = PIN_SPOTS.map((s) => ({                 // 자리표마다 핀 하나씩
    t: s.t,                                      // 레인 깊이
    u: s.u,                                      // 좌우 비율
    knocked: false,                              // 아직 안 쓰러짐
    fallT: 0,                                    // 쓰러짐 시계(음수 = 제 차례를 기다리는 중)
    dir: 1,                                      // 쓰러질 방향(쓰러뜨릴 때 정함)
    // ★7단계(사용자 확정 "튕겨 날아가기"): 공에 맞은 뒤의 움직임을 담는 값들 — 서 있는 동안은 전부 0이에요
    ot: 0,                                       // 원래 자리에서 안쪽(핀 뒤 구멍) 쪽으로 얼마나 날아갔나
    ou: 0,                                       // 원래 자리에서 좌우로 얼마나 날아갔나
    z: 0,                                        // 바닥에서 얼마나 떠 있나(핀 높이를 1로 친 단위)
    rot: 0,                                      // 얼마나 빙글 돌았나(라디안)
    vt: 0,                                       // 안쪽으로 날아가는 속도
    vu: 0,                                       // 좌우로 날아가는 속도
    vz: 0,                                       // 위아래 속도(+면 올라가는 중, −면 떨어지는 중)
    vr: 0,                                       // 도는 속도
    bounces: 0,                                  // 바닥에 몇 번 튕겼나(PIN_BOUNCE_MAX까지만 튐)
  }));
}
resetPins();                                     // 파일이 읽히는 순간 일단 한 벌 세워 둠(연습 화면에서도 핀이 보이게)

// ── 새 판 시작(main의 startRun이 부름) ──
export function resetBowling() {
  resetPins();                                   // 핀 10개 새로
  ball = null;                                   // 굴러가던 공 치우기
  pendingLv = 0;                                 // 예약도 지우기
  strikeT = 0; praiseT = 0; rackDoneT = 0;       // 문구·전환 시계도 처음으로
  strikeGlowT = 0; sparkles = [];                // ★7단계: 스트라이크 빛·반짝이도 치우기(지난 판 것이 남지 않게)
  frame = 1;                                     // 1번째 프레임부터(스펙 6단계)
  mode = "play";                                 // 기침 받는 상태로
  restT = 0; victoryT = 0;                       // 쉬기·축하 시계도 처음으로
  strikes = 0;                                   // 스트라이크 기록도 0부터
  fireworks = []; fwTimer = 0;                   // 폭죽도 치우기
}

// ── 서 있는 핀 개수 세기 ──
function standingCount() {
  let n = 0;                                     // 세는 통
  for (const p of pins) if (!p.knocked) n += 1;  // 안 쓰러진 핀만 셈
  return n;
}

// ── ★ 기침 세기 등급 → 쓰러뜨릴 개수 (사용자 확정 2026-08-06: 범위 내 랜덤 + 몰아주기) ──
function knockCountFor(lv, standing) {
  let n;                                         // 쓰러뜨릴 개수
  if (lv >= 3) n = standing;                     // 세게!! = 남은 핀 전부(꽉 찬 10개면 스트라이크)
  else if (lv === 2) n = 6 + (Math.random() < 0.5 ? 0 : 1); // 보통! = 6~7개(스펙 §1 문구 그대로 랜덤)
  else n = 3 + (Math.random() < 0.5 ? 0 : 1);    // 살살 = 3~4개
  if (n > standing) n = standing;                // 남은 핀보다 많이 쓰러뜨릴 수는 없음
  if (standing - n <= 2) n = standing;           // ★ 몰아주기: 1~2개만 남을 상황이면 같이 쓰러짐
                                                 //   (프레임당 최대 3번 기침 = 3프레임 총 9번 이내 보장 — 임상 안전(스펙 §5) + 실패 없음 원칙)
  return n;
}

// ── ★ 기침 인정! 공 굴리기 (main이 부름 — lv = 세기 등급 1/2/3) ──
export function rollBall(lv) {
  if (mode === "rest" || mode === "victory") return; // 쉬는 시간·클리어 축하 중에는 안 굴림(main이 안내를 담당 — 스펙 §5)
  const busy = ball !== null || anyFalling() || rackDoneT > 0; // 공·핀·문구가 아직 움직이는 중인가
  if (busy) {                                    // 움직이는 중이면
    pendingLv = lv;                              // 이번 기침은 "다음 굴림"으로 예약(끝나는 즉시 굴러감)
    return;                                      //   (예약이 이미 있으면 최신 것으로 바꿈 — 디바운스 1초라 겹칠 일은 드묾)
  }
  if (mode === "ready") mode = "play";           // ★ "준비되면 콜록!" 대기 중의 첫 기침 — 이 공이 새 프레임의 첫 공(사용자 확정)
  startRoll(lv);                                 // 굴리기 시작!
}

// ── 공 굴리기 시작 ──
function startRoll(lv) {
  ball = {
    t: 0,                                        // 파울 라인에서 출발
    lv: lv,                                      // 이 공의 세기 등급
    dur: lv >= 3 ? 0.72 : lv === 2 ? 0.88 : 1.05, // 걸리는 시간 — 세게 기침일수록 공도 빠르게(세기가 눈에 보이게)
    hit: false,                                  // 아직 핀을 안 침
    rot: 0,                                      // ★7단계: 공이 얼마나 굴렀나(라디안 — 손가락 구멍이 이만큼 돌아가요)
    spin: lv >= 3 ? 13 : lv === 2 ? 9 : 6.5,     // ★7단계: 도는 속도(라디안/초) — 세게 기침일수록 빨리 구름
                                                 //   ★11→13 / 7→6.5(검증 지적): 세게일수록 공이 빨리 지나가서, 속도만 올리면
                                                 //   구르는 바퀴 수는 등급이 다 비슷했습니다. 이제 살살 약 1.1바퀴 → 세게 약 1.5바퀴로 벌어져요
  };
}

// ── 지금 쓰러지는 중인 핀이 있나? ──
function anyFalling() {
  for (const p of pins) {                        // 핀을 하나씩 보며
    if (p.knocked && p.fallT < FALL_SEC) return true; // 쓰러지기로 정해졌는데 아직 다 안 넘어간 핀이 있으면
  }
  return false;                                  // 전부 끝났으면 없음
}

// ── ★ 공이 핀에 닿았다! — 세기만큼 핀을 골라 쓰러뜨리기 ──
function doKnock(lv) {
  const before = standingCount();                // 치기 전에 서 있던 개수
  const n = knockCountFor(lv, before);           // 이번에 쓰러뜨릴 개수(랜덤 + 몰아주기)

  // 어느 핀이 쓰러질지 고르기 — 공은 가운데로 굴러가니 "앞쪽 + 가운데" 핀부터 자연스럽게
  const alive = pins.filter((p) => !p.knocked);  // 서 있는 핀만 추리고
  alive.sort((a, b) =>                           // 점수가 작은 것(앞·가운데)부터 서게 정렬
    (a.t + Math.abs(a.u) * 0.35 + Math.random() * 0.18) -
    (b.t + Math.abs(b.u) * 0.35 + Math.random() * 0.18)); // 랜덤을 살짝 섞어 매번 조금씩 다르게
  // ★7단계: 세게 기침일수록 핀이 더 멀리·더 빠르게 튕깁니다(내 기침이 셌다는 게 눈에 보이게 — 임상 목표인 "세게 기침" 동기부여)
  const power = lv >= 3 ? 1.35 : lv === 2 ? 1.10 : 0.85; // 세게 1.35배 / 보통 1.10배 / 살살 0.85배

  for (let i = 0; i < n; i++) {                  // 골라진 n개를
    const p = alive[i];                          // 하나씩
    p.knocked = true;                            // 쓰러뜨리기로 확정
    p.fallT = -(i * 0.055);                      // ★ 제 차례까지 잠깐 대기(앞 핀부터 차례로 넘어져 "도미노" 느낌)
    p.dir = p.u > 0.05 ? 1 : p.u < -0.05 ? -1 : (Math.random() < 0.5 ? -1 : 1); // 바깥쪽으로 쓰러짐(가운데 핀은 아무 쪽)
    // ★7단계(사용자 확정 "튕겨 날아가기"): 맞은 핀에 속도를 넣어 줍니다 — 뒤로 튕기고, 옆으로 날고, 위로 통 뜨고, 빙글빙글 돕니다
    p.vt = (0.05 + Math.random() * 0.09) * power; // 안쪽(핀 뒤 구멍) 쪽으로 날아가는 속도
    p.vu = p.dir * (0.50 + Math.random() * 0.45) * power; // 쓰러질 방향으로 옆으로 나는 속도
    p.vz = (4.5 + Math.random() * 2.0) * power;  // 위로 통! 뜨는 속도(중력 PIN_GRAV에 다시 내려와 통통 튀어요)
                                                 //   살살이면 핀 높이의 약 0.3배, 세게면 약 1배까지 튀어오릅니다
    p.vr = p.dir * (5 + Math.random() * 5) * power; // 빙글빙글 도는 속도(라디안/초)
    p.ot = 0; p.ou = 0; p.z = 0; p.rot = 0; p.bounces = 0; // 움직임은 지금 이 자리에서 시작
  }

  if (before - n <= 0) {                         // 이번에 다 쓰러졌다면 = 프레임 완료!
    if (before === 10 && n === 10) {             // 꽉 찬 10개를 한 번에 = 스트라이크!(스펙 §1 — 제일 신나는 순간)
      strikeT = STRIKE_SEC;                      // 금색 문구 켜기
      strikeGlowT = STRIKE_GLOW_SEC;             // ★7단계: 금색 빛이 은은하게 퍼지기 시작(사용자 확정 — 화면 번쩍 아님)
      spawnSparkles();                           // ★7단계: 금색 반짝이가 위로 흩날리기 시작
      strikes += 1;                              // 스트라이크 횟수 기록(완료 카드·기록용 — 스펙 6단계)
    } else {
      praiseT = 1.6;                             // 남은 핀을 다 쓰러뜨림 = 칭찬 문구
    }
    rackDoneT = RACK_WAIT;                       // 문구를 읽을 시간 뒤에 다음으로(쉬는 시간 또는 클리어 — updateBowling이 처리)
  }
}

// ── ★ 매 프레임 볼링 세계 움직이기 (main의 게임 루프가 부름. dt = 실제 흐른 시간) ──
export function updateBowling(dt) {
  if (ball) {                                    // 공이 굴러가는 중이면
    ball.t += dt / ball.dur;                     // 시간에 맞춰 앞으로(0→1)
    ball.rot += ball.spin * dt;                  // ★7단계: 굴러가는 만큼 공도 빙글 돎(손가락 구멍이 같이 돌아 "구르는" 게 보여요)
    if (!ball.hit && ball.t >= 0.88) {           // 핀 무리에 닿는 지점을 지나면(딱 한 번)
      ball.hit = true;                           // 쳤다고 표시하고
      doKnock(ball.lv);                          // 세기만큼 핀 쓰러뜨리기!
    }
    if (ball.t >= 1.10) ball = null;             // 핀 뒤 구멍(피트)으로 사라짐
  }

  // ★7단계(튕겨 날아가기): 맞은 핀들이 날아가고, 떨어지고, 바닥에 통통 튀는 움직임
  for (const p of pins) {                        // 핀을 하나씩 보며
    if (!p.knocked || p.fallT >= FALL_SEC) continue; // 서 있는 핀·이미 사라진 핀은 건너뛰기
    const was = p.fallT;                         // 움직이기 전 시계(제 차례가 왔는지 보려고 기억)
    p.fallT += dt;                               // 시계 흘리기(음수면 아직 도미노 차례를 기다리는 중)
    if (p.fallT <= 0) continue;                  // 아직 차례가 안 왔으면 여기서 끝(가만히 서 있음)
    const step = was < 0 ? p.fallT : dt;         // 이번에 실제로 움직일 시간(막 차례가 온 프레임은 0을 넘긴 만큼만)
    p.ot += p.vt * step;                         // 안쪽(피트) 쪽으로 날아가기
    p.ou += p.vu * step;                         // 옆으로 날아가기
    p.rot += p.vr * step;                        // 빙글 돌기
    p.vz -= PIN_GRAV * step;                     // 중력이 위로 가던 힘을 깎음 → 곧 아래로 떨어짐
    p.z += p.vz * step;                          // 높이 갱신
    if (p.z <= 0) {                              // 바닥(데크)에 닿았으면
      p.z = 0;                                   // 바닥에 딱 붙이고
      if (p.bounces < PIN_BOUNCE_MAX && p.vz < -0.4) { // 아직 튈 힘이 남았으면(너무 약하면 안 튐)
        p.vz = -p.vz * PIN_BOUNCE;               // 통! 하고 다시 튀어오르기(힘은 줄어든 채로)
        p.vu *= 0.7;                             // 옆으로 가던 속도는 바닥 마찰로 줄고
        p.vr *= 0.7;                             // 도는 속도도 조금 느려짐
        p.bounces += 1;                          // 튄 횟수 세기
      } else {                                   // 다 튀었거나 힘이 약하면
        p.vz = 0;                                // 더는 안 튀고 바닥을 미끄러지며 피트로 들어감
      }
    }
  }

  if (strikeT > 0) strikeT -= dt;                // 문구 남은 시간 줄이기
  if (praiseT > 0) praiseT -= dt;
  if (strikeGlowT > 0) strikeGlowT -= dt;        // ★7단계: 스트라이크 금색 빛도 서서히 사라짐
  if (rackDoneT > 0) {                           // 프레임을 끝내고 문구를 보여주는 중이면
    rackDoneT -= dt;                             // 남은 시간 줄이고
    if (rackDoneT <= 0) {                        // 문구 시간이 끝났으면 — ★스펙 6단계: 프레임 규칙
      pendingLv = 0;                             // 그 사이 예약된 기침은 버림(이제 쉬거나 끝날 차례 — 쉬라는 안내가 우선, 스펙 §5)
      if (frame >= FRAMES_TOTAL) {               // 마지막(3번째) 프레임이었다면
        mode = "victory";                        // ★ 클리어! 축하(폭죽) 시작
        victoryT = 0;                            // 축하 시간 0부터
      } else {                                   // 아직 다음 프레임이 남았다면
        frame += 1;                              // 다음 프레임으로
        resetPins();                             // 새 핀 10개 세우고
        mode = "rest";                           // ★ 쉬는 시간부터(연속 기침은 어지러움·피로를 부를 수 있어요 — 임상 안전, 스펙 §5)
        restT = 0;                               // 쉰 시간 0부터
      }
    }
  }

  if (mode === "rest") {                         // ── 프레임 사이 쉬는 시간(3초) ──
    restT += dt;                                 // 쉰 시간 누적
    if (restT >= REST_MIN_SEC) mode = "ready";   // 다 쉬었으면 "준비되면 콜록!" 대기로(사용자 확정 — 자기 페이스 재개)
  }

  if (mode === "victory") {                      // ── 클리어 축하(폭죽 3초 — 다른 스테이지들과 같은 흐름) ──
    victoryT += dt;                              // 축하 시간 누적
    fwTimer -= dt;                               // 다음 폭죽까지 시간 줄이기
    if (victoryT < VICTORY_SEC && fwTimer <= 0) { // 축하 3초 동안은
      fwTimer = 0.45;                            // 0.45초마다 한 발씩
      spawnFirework();                           // 폭죽 쏘기!
    }
  }
  for (let i = fireworks.length - 1; i >= 0; i--) { // 폭죽 조각들 움직이기(완료 카드 뒤에서도 계속 — 다른 스테이지와 같게)
    const f = fireworks[i];                      // 조각 하나
    f.life -= dt;                                // 수명 줄이기
    if (f.life <= 0) { fireworks.splice(i, 1); continue; } // 다 살았으면 지우기
    f.rx += f.vx * dt;                           // 옆으로 퍼지기(화면 비율 단위)
    f.ry += f.vy * dt;                           // 위아래로도
    f.vy += 0.25 * dt;                           // 중력에 서서히 떨어짐
  }

  // ★7단계: 스트라이크 금색 반짝이 흩날리기(위로 올라갔다가 서서히 내려앉으며 사라짐)
  for (let i = sparkles.length - 1; i >= 0; i--) { // 뒤에서부터 보면 지우면서 훑어도 안전해요
    const s = sparkles[i];                       // 반짝이 하나
    s.life -= dt;                                // 수명 줄이기
    if (s.life <= 0) { sparkles.splice(i, 1); continue; } // 다 살았으면 지우기
    s.rx += s.vx * dt;                           // 옆으로 퍼지기(화면 비율 단위)
    s.ry += s.vy * dt;                           // 위아래로 움직이기
    s.vy += 0.18 * dt;                           // 중력에 서서히 내려앉음(폭죽보다 가볍게 = 반짝이 느낌)
  }

  // ★ 예약된 굴림 처리 — 플레이 중이고 공·핀·문구가 전부 끝났고 예약이 있으면 바로 굴리기(기침을 버리지 않기)
  if (mode === "play" && pendingLv > 0 && ball === null && !anyFalling() && rackDoneT <= 0) {
    const lv = pendingLv;                        // 예약해 둔 세기
    pendingLv = 0;                               // 예약 지우고
    startRoll(lv);                               // 굴리기 시작!
  }
}

// ── 폭죽 한 발: 조각 24개를 사방으로 퍼뜨리기(좌표는 화면 비율 — 창 크기가 바뀌어도 안전, 러너의 교훈) ──
function spawnFirework() {
  const cx = 0.2 + Math.random() * 0.6;          // 터지는 자리(가로 20~80%)
  const cy = 0.15 + Math.random() * 0.25;        // 터지는 높이(뒷벽 위쪽 하늘)
  const colors = ["#ffd54f", "#ff8787", "#74c0fc", "#8ce99a", "#f6f7f9"]; // 금·빨강·파랑·초록·흰색
  const color = colors[Math.floor(Math.random() * colors.length)]; // 이 발의 색 하나 고르기
  for (let i = 0; i < 24; i++) {                 // 조각 24개를
    const a = (Math.PI * 2 * i) / 24 + Math.random() * 0.2; // 사방 각도로(살짝 랜덤)
    const sp = 0.10 + Math.random() * 0.16;      // 퍼지는 속도(비율/초)
    fireworks.push({
      rx: cx, ry: cy,                            // 시작 자리
      vx: Math.cos(a) * sp,                      // 가로 속도
      vy: Math.sin(a) * sp,                      // 세로 속도
      life: 0.9 + Math.random() * 0.6,           // 수명(초)
      color: color,                              // 색
    });
  }
}

// ── ★7단계: 스트라이크 반짝이 한 무더기 — 핀이 서 있던 자리에서 금빛 조각이 위로 흩날립니다 ──
//   (좌표는 화면 비율이라 창 크기가 바뀌어도 엉뚱한 자리로 안 갑니다 — 러너의 교훈 §18)
function spawnSparkles() {
  const colors = ["#ffd54f", "#ffe9a8", "#fff3c4", "#f6f7f9"]; // 금색 계열 + 흰빛(반짝이는 느낌)
  for (let i = 0; i < 22; i++) {                 // 조각 22개를
    sparkles.push({
      rx: 0.30 + Math.random() * 0.40,           // 시작 자리(가로 30~70% = 핀이 있던 가운데 부근)
      ry: 0.20 + Math.random() * 0.12,           // 시작 높이(핀 데크 언저리)
      vx: (Math.random() - 0.5) * 0.26,          // 좌우로 살짝 퍼지기
      vy: -(0.10 + Math.random() * 0.20),        // 위로 솟구치기(−면 위쪽)
      life: 0.9 + Math.random() * 0.6,           // 수명(초)
      size: 2.2 + Math.random() * 2.2,           // 조각 크기
      color: colors[Math.floor(Math.random() * colors.length)], // 색 하나 고르기
    });
  }
}

// ── 화면 표시용 정보(main이 "남은 핀 N개" 등을 그릴 때 씀) ──
export function getBowlingInfo() {
  return {
    standing: standingCount(),                   // 지금 서 있는 핀 개수
    busy: ball !== null || anyFalling() || rackDoneT > 0, // 공·핀이 움직이는 중인가
    celebrating: strikeT > 0 || praiseT > 0,     // "스트라이크!"·"다 쓰러뜨렸어요!" 문구가 떠 있는가(main이 겹치는 글자를 잠시 양보)
    frame: frame,                                // 지금 몇 번째 프레임인가(1~3 — 화면 "프레임 N / 3" 표시용)
    resting: mode === "rest",                    // 쉬는 시간인가(이때의 기침에는 main이 "쉬는 시간" 안내를 띄움)
    victory: mode === "victory",                 // 클리어 축하 중인가(이때의 기침은 조용히 넘어감 — 게임 끝)
  };
}

// ── 3프레임을 다 마쳤고 축하(폭죽 3초)도 끝났는가? — main이 완료 카드를 열 때를 아는 용도 ──
export function isBowlingWon() {
  return mode === "victory" && victoryT >= VICTORY_SEC; // 축하까지 끝난 순간부터 참
}

// ── 3프레임을 다 마쳤는가(축하가 진행 중이어도 참) — 축하 중 나가기(finishIfWon)에서 기록을 지키는 용도 ──
export function isBowlingDone() {
  return mode === "victory";                     // 클리어 상태면 참
}

// ── 이번 판 기록 꺼내 가기(완료 카드·저장용) ──
export function getBowlingRecord() {
  return { strikes: strikes };                   // 스트라이크 횟수(기침 횟수·세기별 횟수는 main의 coughLvN이 가지고 있음)
}

// ── 핀 하나 그리기 (x = 화면 가로, baseY = 핀 바닥, s = 핀 높이, rot = 돌아간 각도, alpha = 진하기) ──
//   ★7단계: 예전엔 "옆으로 기울기(q)"만 받았는데, 이제 빙글빙글 도니까 각도를 통째로 받습니다
function drawPin(ctx, x, baseY, s, rot, alpha) {
  ctx.save();                                    // (붓 상태 저장 — 회전·투명도를 이 핀에만)
  ctx.translate(x, baseY);                       // 핀 바닥을 기준점으로
  if (rot !== 0) ctx.rotate(rot);                // 튕겨 날아가며 돌아간 만큼 돌리기
  if (alpha < 1) ctx.globalAlpha = alpha;        // 피트로 사라질 때 서서히 투명하게
  ctx.fillStyle = "#f6f7f9";                     // 핀 몸통: 흰색(사용자 확정 테마)
  ctx.strokeStyle = "#9aa3ad";                   // 옅은 회색 테두리(밝은 데크 위에서도 형태가 보이게)
  ctx.lineWidth = Math.max(1, s * 0.045);
  ctx.beginPath();
  ctx.ellipse(0, -s * 0.30, s * 0.21, s * 0.31, 0, 0, Math.PI * 2); // 아래 불룩한 몸통
  ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, -s * 0.62, s * 0.115, s * 0.15, 0, 0, Math.PI * 2); // 잘록한 목
  ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -s * 0.80, s * 0.13, 0, Math.PI * 2); // 둥근 머리
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#c0392b";                     // 목의 빨간 띠 두 줄(볼링핀의 상징)
  ctx.fillRect(-s * 0.115, -s * 0.60, s * 0.23, s * 0.045);
  ctx.fillRect(-s * 0.115, -s * 0.52, s * 0.23, s * 0.045);
  ctx.restore();                                 // (붓 상태 복구)
}

// ── ★ 볼링장 장면 전체 그리기 (main의 drawGame이 호출 — 배경 + 핀 + 공 + 문구) ──
export function drawBowlingScene(ctx, w, h) {
  drawBowlingBg(ctx, w, h);                      // 먼저 배경(뒷벽·레인·홈통·데크)

  const g = laneGeom(w, h);                      // 이 화면 크기의 레인 자리
  // 핀과 공을 "먼 것부터" 그리기 — 가까운 것이 위에 겹쳐야 원근이 자연스러움
  const items = [];                              // 그릴 것들을 한 줄로 모아서
  for (const p of pins) {                        // 핀마다
    const q = p.knocked ? Math.max(0, Math.min(1, p.fallT / FALL_SEC)) : 0; // 쓰러짐 진행(대기 중이면 0)
    if (p.knocked && q >= 1) continue;           // 다 넘어간 핀은 안 그림(피트로 떨어졌음)
    items.push({ t: p.t + p.ot, kind: "pin", p: p, q: q }); // 그릴 목록에 추가(★7단계: 튕겨 날아간 만큼 더한 "지금 깊이")
  }
  if (ball) items.push({ t: Math.min(ball.t, 1), kind: "ball" }); // 공도 지금 위치의 깊이로 목록에
  items.sort((a, b) => b.t - a.t);               // 깊이가 큰 것(먼 것)부터 그리게 정렬

  for (const it of items) {                      // 하나씩 그리기
    if (it.kind === "pin") {                     // ── 핀 ──
      const pos = laneAt(g, it.t);               // 그 깊이의 화면 자리·폭(★7단계: 날아간 자리 기준 — 멀어질수록 저절로 작아져요)
      const x = g.cx + (it.p.u + it.p.ou) * pos.half * 0.92; // 좌우 비율 → 화면 가로(★7단계: 옆으로 날아간 만큼 더함. 0.92 = 데크 밖으로 안 나가게 여유)
      const s = Math.max(22, pos.half * 0.42);   // 핀 높이(멀수록 작게 = 원근. ★0.30→0.42 상향 — 사용자 피드백 "핀을 좀 더 크게"(2026-08-06). 뒷열 핀 사이 간격(0.515·half)보다 몸통 폭(0.42·s≈0.18·half)이 좁아 안 겹침)
      const alpha = it.q < 0.75 ? 1 : Math.max(0, (1 - it.q) / 0.25); // ★7단계: 마지막 25% 동안 서서히 투명(피트로 쏙 사라지는 느낌)
      if (it.q === 0) {                          // 서 있는 핀은 바닥 그림자부터
        ctx.fillStyle = "rgba(0,0,0,0.16)";
        ctx.beginPath();
        ctx.ellipse(x, pos.y, s * 0.22, s * 0.06, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (it.p.z > 0.02) {                // ★7단계: 공중에 떠 있는 핀은 바닥에 작은 그림자 — 높이 뜰수록 작고 옅어져 "통 떴다"가 보여요
        const k = Math.max(0, 1 - it.p.z * 0.9); // 높을수록 0에 가까워지는 값
        ctx.save();
        ctx.globalAlpha = alpha * 0.45 * k;      // 높이 뜬 만큼 옅게(핀이 사라지는 중이면 그림자도 같이 옅게)
        ctx.fillStyle = "#000000";
        ctx.beginPath();
        ctx.ellipse(x, pos.y, s * 0.20 * (0.5 + 0.5 * k), s * 0.05 * (0.5 + 0.5 * k), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      // ★7단계: 떠오른 높이 — 단, 화면 위로 잘리지 않게 상한을 둠(검증 지적)
      //   가로로 아주 납작한 창(창 가로가 세로의 3배쯤)에서는 레인이 짧아져, 세게 기침에 높이 뜬 핀의 머리가 화면 밖으로 잘렸습니다
      const lift = Math.min(it.p.z * s, Math.max(0, pos.y - s * 0.95 - 6)); // 핀 머리(바닥에서 약 0.95칸)가 화면 위 6px 안쪽에 머물게
      drawPin(ctx, x, pos.y - lift, s, it.p.rot, alpha); // 핀 본체(떠오른 높이만큼 위로 + 돌아간 만큼 회전)
    } else {                                     // ── 공 ──
      const pos = laneAt(g, Math.min(ball.t, 1)); // 공이 있는 깊이의 화면 자리
      const r = Math.max(7, pos.half * 0.16);    // 공 크기(멀수록 작게)
      const fade = ball.t > 1 ? Math.max(0, (1.10 - ball.t) / 0.10) : 1; // 피트로 사라질 때 서서히 투명
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.fillStyle = "rgba(0,0,0,0.20)";        // 공 밑 그림자
      ctx.beginPath();
      ctx.ellipse(g.cx, pos.y, r * 1.05, r * 0.30, 0, 0, Math.PI * 2);
      ctx.fill();
      const cy = pos.y - r * 0.85;               // 공 한가운데 높이(구멍 자리를 여기 기준으로 잡아요)
      ctx.fillStyle = "#23272e";                 // 공 본체: 검은 공(사용자 확정 테마)
      ctx.beginPath();
      ctx.arc(g.cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.35)";  // 조명 하이라이트(반들반들한 느낌)
      ctx.beginPath();
      ctx.arc(g.cx - r * 0.35, cy - r * 0.30, r * 0.32, 0, Math.PI * 2);
      ctx.fill();
      // ★7단계(사용자 확정): 손가락 구멍 3개 — 공이 구르는 만큼 같이 돌아서 "굴러간다"는 게 눈에 보입니다
      for (const hd of BALL_HOLES) {             // 구멍 하나씩
        const a = ball.rot + hd.ph;              // 이 구멍이 지금 돌아가 있는 각도
        const front = Math.cos(a);               // +1에 가까울수록 우리 쪽 면(잘 보임), 0 이하면 공 뒤로 넘어감
        if (front <= 0.12) continue;             // 뒤로 넘어간 구멍은 안 그림(공에 가려서 안 보이니까)
        const hx = g.cx + hd.lx * r;             // 좌우 자리(구멍끼리 벌어진 간격 — 굴러도 안 변해요)
        const hy = cy + Math.sin(a) * r * 0.46;  // 위아래 자리 — 멀어지며 구르니 구멍은 위에서 아래로 흘러내려요
        const rr = r * 0.155 * (0.55 + 0.45 * front); // 앞쪽에 있을수록 크게(둥근 공에 뚫린 느낌)
        ctx.fillStyle = "#0c0e12";               // 구멍 속: 공보다 더 어두운 색
        ctx.beginPath();
        ctx.ellipse(hx, hy, rr, rr * (0.45 + 0.55 * front), 0, 0, Math.PI * 2); // 비스듬히 보이면 납작한 타원
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // ── ★7단계: 스트라이크 금색 빛 (사용자 확정 — "화면 번쩍"이 아니라 은은하게 퍼지는 빛) ──
  //   핀이 서 있던 자리에서 금빛이 둥글게 퍼져 나갔다가 0.4초 만에 사라집니다
  if (strikeGlowT > 0) {
    const k = Math.max(0, strikeGlowT / STRIKE_GLOW_SEC); // 1에서 0으로 줄어드는 값(빛의 세기)
    const deck = laneAt(g, 0.94);                // 핀들이 서 있던 자리(빛이 여기서 시작해요)
    const rad = Math.max(w, h) * (0.15 + (1 - k) * 0.75); // 시간이 갈수록 점점 넓게 퍼짐
    const glow = ctx.createRadialGradient(g.cx, deck.y, 0, g.cx, deck.y, rad); // 가운데는 밝고 가장자리는 투명한 원형 그러데이션
    glow.addColorStop(0, "rgba(255, 213, 79, " + (0.42 * k).toFixed(3) + ")"); // 한가운데: 금색(가장 밝게)
    glow.addColorStop(0.55, "rgba(255, 213, 79, " + (0.15 * k).toFixed(3) + ")"); // 중간: 옅은 금색
    glow.addColorStop(1, "rgba(255, 213, 79, 0)"); // 바깥: 완전 투명(경계선이 안 보이게)
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);                    // 화면에 부드럽게 덮기
  }

  // ── ★7단계: 스트라이크 금색 반짝이 (위로 흩날렸다 사라짐) ──
  for (const s of sparkles) {
    const k = Math.max(0, Math.min(1, s.life / 0.5)); // 수명이 다해 가면 서서히 투명
    ctx.globalAlpha = k * (0.6 + 0.4 * Math.sin(s.life * 18)); // 깜빡깜빡(반짝이는 느낌 — 0.2~1 사이를 오감)
    ctx.fillStyle = s.color;                     // 조각 색(금색 계열)
    ctx.beginPath();
    ctx.arc(s.rx * w, s.ry * h, s.size, 0, Math.PI * 2); // 비율 좌표 → 화면 좌표
    ctx.fill();
  }
  ctx.globalAlpha = 1;                           // 투명도 되돌리기(다음 그림에 영향 안 가게)

  // ── 문구: 스트라이크! / 다 쓰러뜨렸어요! ──
  ctx.textAlign = "center";                      // 가로 가운데 기준
  if (strikeT > 0) {                             // 스트라이크!
    // ★7단계(사용자 확정): 글자가 작게→크게 "통!" 하고 튀어나옵니다(살짝 넘쳤다가 제자리로)
    const el = STRIKE_SEC - strikeT;             // 스트라이크가 뜬 뒤 흐른 시간(초)
    let sc;                                      // 글자 크기 배율
    if (el < 0.3) {                              // 처음 0.3초 = 튀어나오는 구간
      const f = el / 0.3 - 1;                    // 1에서 0으로 다가가는 값(되돌아오는 계산용)
      const back = 1 + f * f * (2.70158 * f + 1.70158); // 0 → 1로 가되 중간에 1을 살짝 넘쳤다 돌아옴(통! 튀는 느낌)
      sc = 0.35 + 0.65 * back;                   // 0.35배에서 시작해 1배로(중간에 1.1배까지 부풀었다 돌아옴)
    } else {                                     // 그 뒤로는
      sc = 1 + 0.05 * Math.sin((el - 0.3) * 12); // 두근두근 아주 살짝만
    }
    ctx.font = "bold " + Math.round(46 * sc) + "px 'Malgun Gothic', sans-serif";
    ctx.strokeStyle = "rgba(20, 26, 44, 0.95)";  // 어두운 남색 테두리(밝은 금색 글자가 또렷하게)
    ctx.lineWidth = Math.max(5, 8 * sc);         // 글자가 커지면 테두리도 같이(작을 때 뭉개지지 않게)
    ctx.strokeText("스트라이크!", w / 2, h * 0.42);
    ctx.fillStyle = "#ffd54f";                   // 금색(최고 보상의 상징색)
    ctx.fillText("스트라이크!", w / 2, h * 0.42);
  } else if (praiseT > 0) {                      // 스트라이크는 아니지만 다 쓰러뜨렸을 때
    ctx.font = "bold 32px 'Malgun Gothic', sans-serif";
    ctx.strokeStyle = "rgba(20, 26, 44, 0.95)";
    ctx.lineWidth = 7;
    ctx.strokeText("와! 다 쓰러뜨렸어요!", w / 2, h * 0.42);
    ctx.fillStyle = "#ffd54f";
    ctx.fillText("와! 다 쓰러뜨렸어요!", w / 2, h * 0.42);
  } else if (mode === "rest") {                  // ── 프레임 사이 쉬는 시간(스펙 §5 임상 안전 — 사용자 확정: 3초 쉬고 기침으로 재개) ──
    const remain = Math.max(1, Math.ceil(REST_MIN_SEC - restT)); // 남은 초(1 밑으로는 안 내려가게)
    ctx.font = "bold 30px 'Malgun Gothic', sans-serif";
    ctx.strokeStyle = "rgba(20, 26, 44, 0.95)";  // 어두운 테두리(뒷벽 위에서도 또렷하게)
    ctx.lineWidth = 7;
    ctx.strokeText("참 잘했어요! 잠깐 쉬어요 🍵 " + remain, w / 2, h * 0.58); // ★0.42→0.58 — 낮은 창에서 위 안내 자리(msgY)와 포개졌음(검증 확정. 쉬는 중엔 공이 없어 레인이 비어 있음)
    ctx.fillStyle = "#a5d8ff";                   // 시원한 하늘색(쉬어 가는 느낌)
    ctx.fillText("참 잘했어요! 잠깐 쉬어요 🍵 " + remain, w / 2, h * 0.58);
  } else if (mode === "ready") {                 // ── 쉬고 난 뒤 — 준비되면 본인이 시작(타이밍 압박 없음 원칙) ──
    ctx.font = "bold 28px 'Malgun Gothic', sans-serif";
    ctx.strokeStyle = "rgba(20, 26, 44, 0.95)";
    ctx.lineWidth = 7;
    ctx.strokeText("준비되면 콜록! — " + frame + "번째 프레임 시작!", w / 2, h * 0.58); // ★같은 이유로 0.58(거절 안내와 안 겹치는 자리)
    ctx.fillStyle = "#8ce99a";                   // 연둣빛(이제 시작해도 좋다는 신호)
    ctx.fillText("준비되면 콜록! — " + frame + "번째 프레임 시작!", w / 2, h * 0.58);
  }

  // ── 클리어 축하: 폭죽 + 문구(3프레임 완료 — 완료 카드는 main이 축하 3초 뒤에 엶, 폭죽은 카드 뒤에서도 계속) ──
  for (const f of fireworks) {                   // 폭죽 조각들
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life / 0.6)); // 수명이 다해 가면 서서히 투명
    ctx.fillStyle = f.color;                     // 조각 색
    ctx.beginPath();
    ctx.arc(f.rx * w, f.ry * h, 3.2, 0, Math.PI * 2); // 비율 좌표 → 화면 좌표(창 크기가 바뀌어도 안전)
    ctx.fill();
  }
  ctx.globalAlpha = 1;                           // 투명도 되돌리기
  if (mode === "victory") {                      // 축하 문구
    ctx.font = "bold 40px 'Malgun Gothic', sans-serif";
    ctx.strokeStyle = "rgba(20, 26, 44, 0.95)";  // 어두운 테두리
    ctx.lineWidth = 8;
    ctx.strokeText("🎉 3프레임 클리어!", w / 2, h * 0.58); // ★0.40→0.58 — 낮은 창에서 위 안내와 포개졌음(검증 확정. 폭죽은 위 하늘, 문구는 레인 가운데)
    ctx.fillStyle = "#ffd54f";                   // 금색(최고 보상)
    ctx.fillText("🎉 3프레임 클리어!", w / 2, h * 0.58);
  }
}
