// ═══════════════════════════════════════════════
// icecream.js — 6번 게임 "아이스크림 핥기"의 아이스크림 그림과 위치 판정
//   · 딸기·바닐라·민트 3색 소프트콘 (사용자 확정)
//   · 화면 가운데에 고정 — 얼굴을 따라 움직이지 않음(스펙 §1)
//   · 입을 아이스크림 근처에 가져가면 반짝반짝 빛남 (사용자 확정)
// 그림은 전부 코드로 그립니다(이미지 파일 없음) — 1~5번 게임과 같은 방식
// ═══════════════════════════════════════════════

// ── 수치(테스트하며 조정 가능) ──
export const TOTAL_BITES = 8;   // 아이스크림 하나를 몇 입에 다 먹나 (사용자 확정: 8입)
export const TOTAL_CONES = 2;   // 아이스크림을 몇 개 먹어야 스테이지 완료인가 (사용자 확정: 2개 = 총 16입)
const CONEDONE_SHOW_SEC = 3;    // 아이스크림 하나를 다 먹었을 때 축하(=쉬는 시간)를 보여주는 시간(초) — 다른 게임들과 같은 3초
const VICTORY_CLEAR_SEC = 3.0;  // 마지막 축하(폭죽)가 시작된 뒤 완료 카드가 나오기까지(초)
const NEWCONE_POP_SEC = 0.5;    // 새 아이스크림이 통통 튀며 나타나는 시간(초)

// 폭죽 불꽃 색깔 후보(1~5번 게임의 폭죽과 같은 톤 — 터질 때마다 무작위로 골라 씀)
const FW_COLORS = ["#ff6b6b", "#ffd93d", "#6bcb77", "#4d96ff", "#ff9f43", "#f368e0"];
export const NEAR_RADIUS = 0.20; // 입이 이만큼 가까우면 "닿았다" — 화면 높이의 20%
                                 // ★ 넉넉하게 잡았습니다: 목을 많이 못 움직이는 분도 부담 없이 닿게(스펙 §5)
const NOM_SEC = 0.9;             // 한 입 먹었을 때 "냠!" 글자가 떠 있는 시간(초)

// ── 녹는 느낌 = 땀처럼 송글송글 맺히는 물방울 (사용자 확정) ──
// 시간이 지나면 아이스크림이 줄어드는 방식 대신, 표면에 물방울이 하나둘 맺히고
// 또르르 흘러내리게 했어요. 시간 압박 없이 "녹고 있구나" 느낌만 줍니다(스펙 §5의 "압박용이 아니라 진행감").
const DROP_MAX = 10;             // 물방울은 최대 10개까지
const DROP_EVERY = 8;            // 몇 초마다 물방울이 하나씩 늘어나나(천천히 많아지게)
const DROP_GROW_SEC = 0.6;       // 물방울이 다 맺히기까지 걸리는 시간(작게 시작해 커짐)

// ── 색깔 (위에서부터: 딸기 → 바닐라 → 민트) ──
const CREAM_COLORS = [
  { top: "#ffa6c1", bottom: "#f4739a" }, // ① 딸기 — 밝은 분홍 → 진한 분홍
  { top: "#fff6e0", bottom: "#f0dfb4" }, // ② 바닐라 — 크림색 → 살짝 진한 크림
  { top: "#b6ecd4", bottom: "#8ed4b3" }, // ③ 민트 — 연한 민트 → 진한 민트
];
const CONE_LIGHT = "#e2a862";   // 콘 밝은 부분
const CONE_DARK  = "#b9762f";   // 콘 어두운 부분(격자무늬)

// ── 움직이는 상태 ──
let glow = 0;        // 지금 얼마나 빛나고 있나(0 = 안 빛남, 1 = 가장 밝음). 부드럽게 오가게 하려고 값으로 둠
let elapsed = 0;     // 게임이 시작되고 흐른 시간(초) — 반짝임을 일렁이게 하는 데 씀
let remain = 1;      // 아이스크림이 얼마나 남았나(1 = 가득, 0 = 없음)
let bites = 0;       // 지금까지 먹은 입 수(0 → TOTAL_BITES)
let nomTime = 0;     // "냠!" 글자가 남아 있는 시간(0이면 안 보임)
let nomParts = [];   // 먹을 때 튀는 반짝 조각들
let drops = [];      // 아이스크림 표면에 맺힌 물방울들(녹는 느낌)

// ── 아이스크림 개수(세트) 상태 — 줄다리기·뽀뽀 하트와 같은 구조 ──
let coneNo = 0;      // 지금 몇 번째 아이스크림인가(0 = 첫 번째, 1 = 두 번째)
let mode = "eat";    // 장면: "eat"(먹는 중) / "coneDone"(하나 다 먹은 축하) / "victory"(2개 다 먹음 — 폭죽)
let modeTime = 0;    // 지금 장면이 시작된 뒤 흐른 시간(초)
let popTime = 0;     // 새 아이스크림이 통통 튀며 나타나는 남은 시간(0이면 평소 크기)
let fwQueue = [];    // 터지기를 기다리는 폭죽 예약 목록(시간이 되면 팡!)
let fwParts = [];    // 이미 터져서 흩어지는 중인 불꽃 조각들
let lastW = 640;     // 최근 화면 가로 크기(폭죽 위치 계산용 — drawIcecream이 매 프레임 갱신)
let lastH = 480;     // 최근 화면 세로 크기

// ── 한 판 처음 상태로 되돌리기 ──
export function resetIcecream() {
  glow = 0;          // 빛남 없음
  elapsed = 0;       // 시간도 0부터
  remain = 1;        // 아이스크림 가득
  bites = 0;         // 먹은 입 수 0
  nomTime = 0;       // 냠 글자 없음
  nomParts = [];     // 반짝 조각도 비우기
  drops = [];        // 맺힌 물방울도 모두 지우기(새 아이스크림이니까)
  coneNo = 0;        // 첫 번째 아이스크림부터
  mode = "eat";      // 먹는 장면부터
  modeTime = 0;      // 장면 시간 0
  popTime = 0;       // 등장 연출 없음(첫 아이스크림은 처음부터 있음)
  fwQueue = [];      // 폭죽 예약 비우기
  fwParts = [];      // 터진 불꽃도 비우기
}

// ── 다른 파일에서 상태를 읽어 가는 창구 ──
export function getRemain() { return remain; }                    // 남은 양(0~1)
export function getBites() { return bites; }                      // 지금 아이스크림을 몇 입 먹었나
export function getConeNo() { return coneNo; }                    // 지금 몇 번째 아이스크림인가(0부터)
export function getMode() { return mode; }                        // 지금 장면("eat"/"coneDone"/"victory")
export function isAllEaten() { return bites >= TOTAL_BITES; }     // 지금 아이스크림을 다 먹었나
export function isIcecreamWon() { return mode === "victory" && modeTime >= VICTORY_CLEAR_SEC; } // 폭죽까지 끝나 완료 카드를 열 때인가
// ★ 예전에는 항상 "2개·16입"(정해진 수)을 넣었습니다. 완주했을 때만 부르니 결과는 같았지만,
//   이제 "도중에 나갈 때"도 이걸 읽어 가므로(main.js savePartialRun) 지금까지 실제로 먹은 만큼을 셉니다.
//   coneNo는 축하(3초)가 끝나야 +1 되므로, 축하·폭죽 중이면 아직 안 더해진 1개를 여기서 보태 줍니다.
export function getIceRecord() {
  return {
    cones: coneNo + (mode === "eat" ? 0 : 1),                 // 다 먹은 아이스크림 개수(먹는 중 = 지금 것은 아직 미완성)
    bites: coneNo * TOTAL_BITES + bites,                      // 총 먹은 입 수(지난 아이스크림 + 지금 것)
  };
}

// ── ★ 한 입 먹기 ──
// 남은 양을 "남은 입 수"로 나눠서 먹습니다. 이렇게 하면 조금 녹아 있어도
// 정해진 입 수(8입)를 채우면 정확히 다 먹게 돼요(녹았다고 손해 보지 않게).
export function eatBite(w, h) {
  if (mode !== "eat") return;                     // 축하·폭죽 장면에서는 먹지 않음(쉬는 시간)
  if (bites >= TOTAL_BITES) return;               // 이미 다 먹었으면 할 일 없음
  const left = TOTAL_BITES - bites;               // 앞으로 먹어야 할 입 수
  remain = Math.max(0, remain - remain / left);   // 남은 양의 1/left 만큼 줄이기(마지막 입에서 딱 0이 됨)
  bites++;                                        // 먹은 입 수 +1
  startNom(w, h);                                 // "냠!" 연출 시작

  if (bites >= TOTAL_BITES) {                     // ── 이 아이스크림을 다 먹었다면 ──
    modeTime = 0;                                 // 다음 장면 시간 0부터
    drops = [];                                   // 맺혀 있던 물방울도 정리
    if (coneNo >= TOTAL_CONES - 1) {              // 마지막(두 번째) 아이스크림이었다면
      mode = "victory";                           // 완료! 폭죽 장면으로
      for (let i = 0; i < 7; i++) {               // 폭죽 7발 예약(1~5번 게임과 같은 톤)
        fwQueue.push({
          delay: 0.4 + i * 0.45,                  // 잠깐 뒤부터 0.45초 간격으로
          x: (0.2 + Math.random() * 0.6) * lastW,   // 터질 가로 위치(화면 가운데 60% 안 무작위)
          y: (0.12 + Math.random() * 0.35) * lastH, // 터질 세로 위치(화면 위쪽 무작위)
        });
      }
    } else {                                      // 아직 다음 아이스크림이 남았다면
      mode = "coneDone";                          // 축하(=쉬는 시간) → 3초 뒤 새 아이스크림이 자동으로 나옴
    }
  }
}

// ── "냠!" 연출 준비 (글자 + 튀는 반짝 조각) ──
function startNom(w, h) {
  nomTime = NOM_SEC;                              // 글자를 띄울 시간 채우기
  const p = getLickPoint(w, h);                   // 먹은 자리(크림 꼭대기)
  nomParts = [];                                  // 지난 조각은 비우고
  for (let i = 0; i < 10; i++) {                  // 반짝 조각 10개 만들기
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2; // 위쪽으로 부챗살처럼 퍼지는 방향
    const sp = 70 + Math.random() * 100;          // 튀어나가는 속도(조금씩 다르게)
    nomParts.push({
      x: p.x, y: p.y,                             // 먹은 자리에서 출발
      vx: Math.cos(a) * sp,                       // 가로 속도
      vy: Math.sin(a) * sp,                       // 세로 속도(위로 튐)
      life: 0.5 + Math.random() * 0.4,            // 살아 있는 시간(초)
      t: 0,                                       // 지금까지 흐른 시간
      big: 3 + Math.random() * 3,                 // 조각 크기
    });
  }
}

// ── 아이스크림의 자리와 크기 계산 (화면 크기에 맞춰 매번 구함) ──
// 돌려주는 것: cx(가로 가운데) · top(크림 꼭대기) · creamH(크림 높이) · coneH(콘 높이) · rx(크림 반지름)
export function getConeLayout(w, h) {
  const bottom = h - 96;                          // 콘 바닥 = 화면 아래에서 96px 위(아래 안내 글자 자리 남기기)
  let top = Math.max(h * 0.50, 200);              // 크림 꼭대기 = 화면 절반 높이. 단 위 글자와 안 겹치게 최소 200
  // 창이 낮아서 아이스크림이 너무 납작해지면, 아래로 늘리는 대신 위로 올려서 자리를 만듦
  // (아래로 늘리면 화면 밑 안내 글자를 덮어버려요)
  if (bottom - top < 140) {                       // 남은 세로 공간이 140보다 좁으면
    top = Math.max(150, bottom - 140);            // 꼭대기를 위로 올림(단 위 글자 자리는 지키게 150까지만)
  }
  const total = Math.max(90, bottom - top);       // 아이스크림 전체 높이(아주 낮은 창에서도 최소한의 크기)
  const creamH = total * 0.56;                    // 그중 크림 부분
  const coneH = total * 0.44;                     // 나머지가 콘 부분
  const rx = Math.min(creamH * 0.46, w * 0.15);   // 크림의 좌우 반지름(좁은 창에서 넘치지 않게 제한)
  return { cx: w / 2, top: top, creamH: creamH, coneH: coneH, rx: rx };
}

// ── "여기를 핥으세요" 지점 = 크림 꼭대기 ──
// (입을 크림 위쪽에 가져가게 해서, 아이스크림이 입과 혀를 가리지 않게 했어요)
export function getLickPoint(w, h) {
  const L = getConeLayout(w, h);                  // 자리 계산해서
  return { x: L.cx, y: L.top };                   // 크림 꼭대기를 돌려줌
}

// ── 입이 아이스크림에 닿을 만큼 가까운가? (x, y = 화면 위의 입 위치) ──
export function isMouthNear(x, y, w, h) {
  const p = getLickPoint(w, h);                   // 핥는 지점
  const d = Math.hypot(x - p.x, y - p.y);         // 입에서 그 지점까지의 직선 거리
  return d <= h * NEAR_RADIUS;                    // 정해둔 반경 안이면 "닿았다"
}

// ── 매 프레임 상태 갱신 (dt = 흐른 시간, near = 지금 입이 가까운가) ──
export function updateIcecream(dt, near) {
  elapsed += dt;                                  // 시간 흘리기(반짝임 일렁임용)
  const want = near && mode === "eat" ? 1 : 0;    // 먹는 장면에서 입이 가까울 때만 빛나게
  glow += (want - glow) * Math.min(1, dt * 8);    // 목표값 쪽으로 부드럽게 이동(확 켜졌다 꺼지지 않게)
  if (popTime > 0) popTime = Math.max(0, popTime - dt); // 새 아이스크림 등장 연출 시간 줄이기

  if (mode === "coneDone") {                      // ── 아이스크림 하나를 다 먹은 축하 장면 ──
    modeTime += dt;                               // 축하를 보여준 시간 누적
    if (modeTime >= CONEDONE_SHOW_SEC) {          // 3초가 지나면
      coneNo++;                                   // 다음 아이스크림으로!
      bites = 0;                                  // 먹은 입 수 다시 0부터
      remain = 1;                                 // 새 아이스크림은 가득
      drops = [];                                 // 물방울도 새로 맺히게 비움
      elapsed = 0;                                // 물방울 맺히는 시계도 처음부터
      popTime = NEWCONE_POP_SEC;                  // 통통 튀며 등장하는 연출 시작
      mode = "eat";                               // 다시 먹는 장면으로(자동 진행 — 다른 게임들과 같은 방식)
      modeTime = 0;                               // 장면 시간 0부터
    }
  } else if (mode === "victory") {                // ── 2개 모두 먹음! 폭죽 장면 ──
    modeTime += dt;                               // 연출 시간 누적
    for (const q of fwQueue) {                    // 대기 중인 폭죽을 하나씩
      q.delay -= dt;                              // 남은 대기 시간 줄이기
      if (q.delay <= 0) burstFirework(q.x, q.y);  // 시간이 됐으면 팡!
    }
    fwQueue = fwQueue.filter((q) => q.delay > 0); // 이미 터진 예약은 목록에서 제거
    for (const p of fwParts) {                    // 흩어지는 불꽃 조각들 움직이기
      p.x += p.vx * dt;                           // 가로로 이동
      p.y += p.vy * dt;                           // 세로로 이동
      p.vy += 230 * dt;                           // 중력: 점점 아래로 처지며 떨어짐
      p.t += dt;                                  // 나이 먹기
    }
    fwParts = fwParts.filter((p) => p.t < p.life); // 수명이 다한 조각은 제거
  }

  // ── 녹는 느낌: 물방울이 하나둘 맺히고, 다 맺히면 또르르 흘러내림 ──
  const wantDrops = Math.min(DROP_MAX, Math.floor(elapsed / DROP_EVERY)); // 시간이 갈수록 몇 개까지 맺힐지
  if (drops.length < wantDrops && mode === "eat" && !isAllEaten()) { // 먹는 중이고 아이스크림이 남아 있을 때만
    const eatenPart = 1 - remain;                 // 먹어서 없어진 위쪽 부분(여기엔 안 맺히게)
    drops.push({                                  // 물방울 하나 새로 맺기
      u: (Math.random() - 0.5) * 1.7,             // 가로 위치(-0.85 ~ 0.85, 크림 반지름 기준)
      v: eatenPart + 0.08 + Math.random() * (remain * 0.85), // 세로 위치(남아 있는 크림 안에서)
      rmax: 3.5 + Math.random() * 3,              // 이 물방울이 자랄 최대 크기
      r: 0,                                       // 지금 크기(0에서 자라남)
      age: 0,                                     // 맺힌 뒤 흐른 시간
      hold: 2 + Math.random() * 4,                // 흘러내리기 전까지 머무는 시간(초)
      vy: 0,                                      // 흘러내리는 속도
    });
  }
  for (const d of drops) {                        // 물방울을 하나씩 보면서
    d.age += dt;                                  // 나이 먹기
    if (d.r < d.rmax) {                           // 아직 다 안 자랐으면
      d.r = Math.min(d.rmax, d.r + (d.rmax / DROP_GROW_SEC) * dt); // 조금씩 커짐
    }
    if (d.age > d.hold) {                         // 머무는 시간이 끝났으면
      d.vy += 0.22 * dt;                          // 점점 빨라지며(중력)
      d.v += d.vy * dt;                           // 아래로 또르르 흘러내림
    }
  }
  // 아이스크림 밖으로 흘러내렸거나, 먹어서 없어진 자리의 물방울은 목록에서 뺌
  drops = drops.filter((d) => d.v < 1.55 && d.v > 1 - remain - 0.02);

  // "냠!" 글자 시간 줄이기
  if (nomTime > 0) nomTime = Math.max(0, nomTime - dt);

  // 튀어나간 반짝 조각들 움직이기
  for (const p of nomParts) {                     // 조각을 하나씩 보면서
    p.t += dt;                                    // 살아온 시간 누적
    p.x += p.vx * dt;                             // 가로로 이동
    p.y += p.vy * dt;                             // 세로로 이동
    p.vy += 260 * dt;                             // 중력 — 점점 아래로 떨어지게
  }
  nomParts = nomParts.filter((p) => p.t < p.life); // 수명이 다한 조각은 목록에서 뺌
}

// ── 핥은 자국의 "윗선"만 그리기 (크림 윗면을 평평하게 자르지 않고 "쓱 파인" 물결로) ──
// cutY = 지금 크림이 잘린 높이. 닫힌 도형이 아니라 물결선 하나만 만듭니다.
// 먹은 직후에는 자국이 조금 더 깊었다가 부드럽게 돌아옵니다("쓱" 하는 느낌)
// 돌려주는 값 = 이 선의 왼쪽·오른쪽 끝 x (아래 lickPath가 이어서 도형을 닫는 데 씀)
function lickTopPath(ctx, L, cutY) {
  const x0 = L.cx - L.rx * 1.7;                   // 크림보다 넉넉히 왼쪽에서 시작
  const x1 = L.cx + L.rx * 1.7;                   // 넉넉히 오른쪽까지
  const n = 3;                                    // 파인 홈 3개
  const fresh = nomTime > 0 ? nomTime / NOM_SEC : 0; // 방금 먹었을수록 1에 가까움
  const dip = L.creamH * 0.05 * (1 + fresh * 0.6); // 홈 깊이(먹은 직후 조금 더 깊게)
  const wob = Math.sin(bites * 1.7) * L.rx * 0.12; // 먹을 때마다 홈 위치가 조금씩 달라지게(단조롭지 않게)
  const step = (x1 - x0) / n;                     // 홈 하나의 가로 폭
  ctx.beginPath();
  ctx.moveTo(x0, cutY);                           // 왼쪽 끝에서 출발
  for (let i = 0; i < n; i++) {                   // 홈을 하나씩 그리며 오른쪽으로
    const sx = x0 + step * i;                     // 이 홈의 시작 x
    ctx.quadraticCurveTo(sx + step * 0.5 + wob, cutY + dip * 2, sx + step, cutY); // 아래로 볼록 = 파인 자국
  }
  return { x0: x0, x1: x1 };                      // 양쪽 끝 x를 알려줌
}

// ── "남아 있는 크림" 영역을 닫힌 도형으로 만들기 (잘라내기(clip) 전용) ──
// 위 물결선 + 아래로 내려가 사각형처럼 닫음. ⚠ 이 경로는 clip에만 쓰고 stroke하면 안 됩니다
//   — 좌·우·아래 변까지 같이 그려져 아이스크림 옆에 흰 사각 띠가 생깁니다(실제로 그랬음)
function lickPath(ctx, L, cutY, bottomY) {
  const e = lickTopPath(ctx, L, cutY);            // 물결 모양 윗선 먼저
  ctx.lineTo(e.x1, bottomY + 4);                  // 오른쪽 아래로 내려가서
  ctx.lineTo(e.x0, bottomY + 4);                  // 왼쪽 아래로
  ctx.closePath();                                // 경로 닫기(이 안쪽이 "남아 있는 크림")
}

// ── 크림 한 층(i = 0 딸기 · 1 바닐라 · 2 민트)의 자리와 크기 ──
// 크림을 그릴 때와 "핥은 자국 선"을 크림 안쪽으로만 자를 때 같은 값을 써야 해서 함수로 빼 뒀어요
function creamLayer(L, i) {
  const layerTop = L.top + (L.creamH / 3) * i;    // 이 층의 위쪽 높이
  return {
    cy: layerTop + L.creamH * 0.22,               // 덩어리 중심의 높이
    rx: L.rx * (0.72 + i * 0.14),                 // 가로 반지름(아래층일수록 조금 더 넓게)
    ry: L.creamH * 0.26,                          // 세로 반지름
  };
}

// ── 크림 세 층 덩어리를 합친 모양을 경로로 만들기(칠하지는 않음 — 잘라내기용) ──
function creamShapePath(ctx, L) {
  ctx.beginPath();
  for (let i = 2; i >= 0; i--) {                  // 세 층을 한 경로에 모두 넣으면 합쳐진 모양이 됨
    const c = creamLayer(L, i);                   // 이 층의 자리와 크기
    ctx.moveTo(L.cx + c.rx, c.cy);                // ⚠ 이 줄이 없으면 앞 덩어리와 직선으로 이어져 엉뚱한 조각이 생겨요
    ctx.ellipse(L.cx, c.cy, c.rx, c.ry, 0, 0, Math.PI * 2); // 둥근 덩어리
  }
}

// ── 폭죽 한 발 터뜨리기(x·y = 터지는 자리) — 불꽃 조각 36개를 사방으로 ──
function burstFirework(x, y) {
  const color = FW_COLORS[Math.floor(Math.random() * FW_COLORS.length)]; // 색 하나 무작위 선택
  for (let k = 0; k < 36; k++) {                  // 불꽃 조각 36개를
    const ang = (Math.PI * 2 * k) / 36 + Math.random() * 0.2; // 사방(360도)으로 고르게 + 약간 흔들림
    const spd = 130 + Math.random() * 150;        // 퍼지는 속도(제각각)
    fwParts.push({
      x: x, y: y,                                 // 터진 자리에서 시작
      vx: Math.cos(ang) * spd,                    // 가로 속도(각도 방향)
      vy: Math.sin(ang) * spd,                    // 세로 속도(각도 방향)
      color: color,                               // 이 폭죽의 색
      t: 0,                                       // 지난 시간 0부터
      life: 1.1 + Math.random() * 0.5,            // 수명(1.1~1.6초, 제각각 사라짐)
    });
  }
}

// ── 아이스크림 그리기 (남은 양은 이 파일이 스스로 기억하고 있어요) ──
export function drawIcecream(ctx, w, h) {
  lastW = w;                                      // 폭죽 위치 계산에 쓰려고 화면 크기를 기억해 둠
  lastH = h;
  const L = getConeLayout(w, h);                  // 자리와 크기 구하기
  const creamBottom = L.top + L.creamH;           // 크림이 끝나고 콘이 시작되는 높이

  // 새 아이스크림이 나올 때 통통 튀는 효과 — 콘 아래쪽을 기준으로 잠깐 커졌다 돌아옴
  const pop = popTime > 0 ? 1 + Math.sin((popTime / NEWCONE_POP_SEC) * Math.PI) * 0.18 : 1;
  ctx.save();                                     // 붓 설정 저장(아래에서 크기를 바꿀 거라서)
  if (pop !== 1) {                                // 등장 연출 중이라면
    ctx.translate(L.cx, L.top + L.creamH + L.coneH); // 콘의 뾰족한 끝을 기준점으로 옮기고
    ctx.scale(pop, pop);                          // 그 자리를 중심으로 살짝 크게
    ctx.translate(-L.cx, -(L.top + L.creamH + L.coneH)); // 기준점을 원래대로 되돌림
  }

  // ① 입이 가까울 때의 빛무리(아이스크림 뒤에 깔아서 후광처럼)
  if (glow > 0.01) {                              // 조금이라도 빛나는 중이면
    const pulse = 1 + Math.sin(elapsed * 4) * 0.08; // 천천히 커졌다 작아지는 숨쉬기 효과
    const r = L.rx * 3.2 * pulse;                 // 빛무리 크기
    const g = ctx.createRadialGradient(L.cx, L.top, 0, L.cx, L.top, r); // 가운데가 밝고 밖으로 갈수록 투명해지는 색
    g.addColorStop(0, "rgba(255,240,150," + (0.55 * glow) + ")");  // 가운데: 따뜻한 노란빛
    g.addColorStop(0.5, "rgba(255,225,120," + (0.22 * glow) + ")"); // 중간
    g.addColorStop(1, "rgba(255,220,110,0)");     // 바깥: 완전히 투명
    ctx.fillStyle = g;                            // 이 색으로
    ctx.beginPath();
    ctx.arc(L.cx, L.top, r, 0, Math.PI * 2);      // 핥는 지점을 중심으로 둥글게
    ctx.fill();                                   // 칠하기
  }

  // ② 콘(과자) — 아래로 갈수록 좁아지는 삼각형
  const coneTopY = creamBottom - L.creamH * 0.06; // 크림에 살짝 파묻히게 위로 조금 올림
  const coneW = L.rx * 0.92;                      // 콘 위쪽 폭(크림보다 조금 좁게)
  ctx.beginPath();
  ctx.moveTo(L.cx - coneW, coneTopY);             // 콘 왼쪽 위
  ctx.lineTo(L.cx + coneW, coneTopY);             // 콘 오른쪽 위
  ctx.lineTo(L.cx, coneTopY + L.coneH);           // 콘 아래 뾰족한 끝
  ctx.closePath();                                // 삼각형 닫기
  ctx.fillStyle = CONE_LIGHT;                     // 밝은 갈색으로
  ctx.fill();                                     // 칠하기

  // 콘의 격자무늬(과자 느낌) — 삼각형 안에서만 그려지게 잘라내기
  ctx.save();                                     // 붓 설정 저장
  ctx.clip();                                     // 위에서 만든 삼각형 안쪽만 그려지게 제한
  ctx.strokeStyle = CONE_DARK;                    // 어두운 갈색 선
  ctx.lineWidth = Math.max(1.5, L.coneH * 0.022); // 콘 크기에 맞춘 선 두께
  const step = L.coneH * 0.22;                    // 격자 간격
  for (let i = -6; i <= 6; i++) {                 // 왼쪽 위 → 오른쪽 아래 방향 사선들
    ctx.beginPath();
    ctx.moveTo(L.cx - coneW * 2 + i * step, coneTopY);            // 위에서 시작해서
    ctx.lineTo(L.cx - coneW * 2 + i * step + L.coneH, coneTopY + L.coneH); // 대각선으로
    ctx.stroke();
  }
  for (let i = -6; i <= 6; i++) {                 // 반대 방향 사선들(교차시켜 격자로)
    ctx.beginPath();
    ctx.moveTo(L.cx + coneW * 2 + i * step, coneTopY);
    ctx.lineTo(L.cx + coneW * 2 + i * step - L.coneH, coneTopY + L.coneH);
    ctx.stroke();
  }
  ctx.restore();                                  // 잘라내기 해제

  // ③ 크림 — 먹은 만큼 위에서부터 사라짐
  const r = Math.max(0, Math.min(1, remain));     // 남은 양을 0~1 안으로 정리(잘못된 값 방지)
  if (r > 0.001) {                                // 조금이라도 남아 있으면
    const cutY = L.top + L.creamH * (1 - r);      // 먹은 만큼 잘려나간 윗선의 높이
    ctx.save();                                   // 붓 설정 저장
    lickPath(ctx, L, cutY, creamBottom);          // ★ 윗면을 "혀로 핥아 쓱 파인" 물결 모양으로(사용자 확정)
    ctx.clip();                                   // 그 영역 밖은 안 그려지게 제한

    // 크림 세 층을 아래에서부터 쌓아 그림(각 층 = 둥근 덩어리)
    for (let i = 2; i >= 0; i--) {                // 민트(2) → 바닐라(1) → 딸기(0) 순서로(뒤엣것부터)
      const c = creamLayer(L, i);                        // 이 층의 자리와 크기(핥은 자국 선도 같은 값을 씀)
      const g = ctx.createLinearGradient(0, c.cy - c.ry, 0, c.cy + c.ry); // 위가 밝고 아래가 진한 색
      g.addColorStop(0, CREAM_COLORS[i].top);            // 위쪽 색
      g.addColorStop(1, CREAM_COLORS[i].bottom);         // 아래쪽 색
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(L.cx, c.cy, c.rx, c.ry, 0, 0, Math.PI * 2); // 둥근 덩어리
      ctx.fill();
    }

    // 크림 위쪽 광택(반짝이는 느낌)
    ctx.fillStyle = "rgba(255,255,255,0.42)";     // 반투명 흰색
    ctx.beginPath();
    ctx.ellipse(L.cx - L.rx * 0.30, L.top + L.creamH * 0.16, L.rx * 0.22, L.creamH * 0.10, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();                                // 잘라내기 해제

    // 핥은 자리를 따라 밝은 선을 그어 "쓱 파인" 단면이 살아나게
    if (r < 0.999) {                              // 한 입이라도 먹었을 때만
      ctx.save();                                 // 붓 설정 저장
      creamShapePath(ctx, L);                     // 크림 덩어리 모양 안쪽에서만 그려지게
      ctx.clip();                                 // 잘라내기 — 크림 밖 허공으로 선이 뻗지 않게(사용자 지적: 옆에 흰 띠)
      lickTopPath(ctx, L, cutY);                  // ★ 물결 모양 "윗선만"(닫힌 도형을 그으면 사각 띠가 생김)
      ctx.strokeStyle = "rgba(255,255,255,0.7)";  // 밝은 흰 선으로
      ctx.lineWidth = Math.max(2, L.creamH * 0.03); // 크림 크기에 맞춘 두께
      ctx.stroke();                               // 파인 자국의 가장자리를 강조
      ctx.restore();                              // 잘라내기 해제
    }
  }

  // ④ 녹는 느낌 — 표면에 맺힌 물방울들(땀처럼 송글송글, 사용자 확정)
  for (const d of drops) {                        // 물방울을 하나씩
    // 콘 쪽으로 흘러내린 물방울은 콘이 좁아지는 만큼 안쪽으로 모아 줌(허공에 뜨지 않게)
    const shrink = d.v > 1 ? Math.max(0.05, 1 - (d.v - 1) * 1.8) : 1;
    const x = L.cx + d.u * L.rx * 0.85 * shrink;  // 화면에서의 가로 위치
    const y = L.top + d.v * L.creamH;             // 세로 위치(크림 위에서부터의 비율)
    const r = d.r;                                // 물방울 크기
    if (r < 0.5) continue;                        // 아직 너무 작으면 건너뜀

    ctx.fillStyle = "rgba(232,248,255,0.62)";     // 살짝 푸른 기가 도는 반투명 물방울
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 1.18, 0, 0, Math.PI * 2); // 세로로 조금 긴 물방울 모양
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.75)";   // 가장자리 흰 테두리(물방울의 빛 굴절 느낌)
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.95)";     // 반짝이는 하이라이트 점
    ctx.beginPath();
    ctx.arc(x - r * 0.32, y - r * 0.38, Math.max(0.6, r * 0.3), 0, Math.PI * 2);
    ctx.fill();
  }

  // ⑤ 입이 가까울 때 주변에 반짝이 ✦ (사용자 확정: 반짝반짝 빛남)
  if (glow > 0.05) {                              // 빛나는 중일 때만
    const n = 6;                                  // 반짝이 6개
    for (let i = 0; i < n; i++) {                 // 하나씩 돌면서
      const a = elapsed * 1.2 + (i * Math.PI * 2) / n; // 천천히 도는 각도(하나씩 어긋나게)
      const rr = L.rx * (1.7 + Math.sin(elapsed * 3 + i) * 0.18); // 중심에서의 거리(살짝 들썩이게)
      const sx = L.cx + Math.cos(a) * rr;         // 반짝이의 가로 위치
      const sy = L.top + Math.sin(a) * rr * 0.7;  // 세로 위치(가로로 살짝 납작한 원을 돌게)
      const tw = 0.55 + 0.45 * Math.sin(elapsed * 6 + i * 1.7); // 깜빡이는 밝기
      const s = L.rx * 0.13 * tw;                 // 반짝이 크기
      ctx.fillStyle = "rgba(255,240,140," + (glow * tw) + ")"; // 노란 반짝이(빛남 정도에 따라 진해짐)
      ctx.beginPath();                            // ✦ 모양(네 갈래 별)을 네 꼭짓점으로 그림
      ctx.moveTo(sx, sy - s);                     // 위
      ctx.quadraticCurveTo(sx, sy, sx + s, sy);   // 오른쪽으로 오목하게
      ctx.quadraticCurveTo(sx, sy, sx, sy + s);   // 아래로
      ctx.quadraticCurveTo(sx, sy, sx - s, sy);   // 왼쪽으로
      ctx.quadraticCurveTo(sx, sy, sx, sy - s);   // 다시 위로
      ctx.fill();                                 // 칠하기
    }
  }

  ctx.restore();                                  // 여기까지가 아이스크림 본체(등장 연출 크기 조절 끝)

  // ⑥ 먹었을 때 튀는 반짝 조각들
  for (const p of nomParts) {                     // 조각을 하나씩
    const k = 1 - p.t / p.life;                   // 남은 수명 비율(1 → 0). 점점 옅어지게 씀
    ctx.fillStyle = "rgba(255,214,90," + (0.9 * k) + ")"; // 노란 반짝(사라질수록 투명)
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.big * k, 0, Math.PI * 2); // 점점 작아지는 동그란 조각
    ctx.fill();
  }

  // ⑦ "냠!" 글자 — 먹은 자리에서 위로 둥 떠오르며 사라짐
  if (nomTime > 0) {                              // 글자가 살아 있는 동안
    const k = nomTime / NOM_SEC;                  // 남은 시간 비율(1 → 0)
    const rise = (1 - k) * 46;                    // 시간이 갈수록 위로 떠오른 거리
    const scale = 1 + (1 - k) * 0.25;             // 살짝 커지면서
    ctx.save();                                   // 붓 설정 저장
    ctx.globalAlpha = Math.min(1, k * 1.6);       // 끝에서 부드럽게 사라지게
    ctx.translate(L.cx, L.top - 26 - rise);       // 크림 꼭대기 위쪽으로 이동
    ctx.scale(scale, scale);                      // 커지는 효과
    ctx.textAlign = "center";                     // 가로 가운데 기준
    ctx.font = "bold 42px 'Malgun Gothic', sans-serif"; // 큼직한 글자
    ctx.strokeStyle = "rgba(255,255,255,0.95)";   // 흰 테두리(어떤 배경에서도 보이게)
    ctx.lineWidth = 7;                            // 테두리 두께
    ctx.strokeText("냠!", 0, 0);                  // 테두리 먼저
    ctx.fillStyle = "#e0407a";                    // 진한 딸기 분홍(테마색)
    ctx.fillText("냠!", 0, 0);                    // 본 글자
    ctx.restore();                                // 붓 설정 원래대로
  }

  // ⑧ 폭죽 — 두 개 다 먹었을 때 터짐(완료 카드 뒤에서도 계속 보이게 main이 계속 그려 줍니다)
  for (const p of fwParts) {                      // 흩어지는 불꽃 조각을 하나씩
    const k = 1 - p.t / p.life;                   // 남은 수명 비율(1 → 0)
    ctx.globalAlpha = Math.max(0, k);             // 사라질수록 투명하게
    ctx.fillStyle = p.color;                      // 이 폭죽의 색
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3.4 * k + 1, 0, Math.PI * 2); // 점점 작아지는 불꽃 알갱이
    ctx.fill();
  }
  ctx.globalAlpha = 1;                            // 투명도 원래대로(다음 그림에 영향 없게)
}
