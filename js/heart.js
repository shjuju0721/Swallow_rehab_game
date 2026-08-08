// ═══════════════════════════════════════════════
// heart.js — 스테이지 3: 뽀뽀 하트 (하트 가이드라인 + 따라 그리기 채움 + 세트·완성 판정)
// 카메라 전체 화면 위에 겹쳐 그릴 하트 윤곽선을 만들고, 입술이 지나간 부분을 채우는 파일
// 지금 단계(7단계 다듬기까지): 80% 채우면 완성(두근+반짝·축하) → 새 하트 자동(3세트) → 폭죽 → 완료 카드
// ═══════════════════════════════════════════════

// ── 하트 모양 상수 ──
const HEART_SEGS = 120;      // 하트 선을 몇 개의 짧은 조각(점)으로 나눌지 (많을수록 매끈. "어디를 채웠나" 판정 단위이기도 함)
const HEART_SIZE = 0.40;     // 하트 높이 = 화면 높이의 40% (50% → 45% → 40%, "조금만 줄여줘" 사용자 요청으로 두 번 줄임 — 2026-07-24)
const PAINT_TOL  = 0.05;     // 채움 허용 오차 = 화면 높이의 5% (선에서 이만큼 벗어나도 인정 — 스펙 §5 "관대하게")
const PAINT_TOL_UP = 1.5;    // ★ 하트 "위쪽 절반"은 오차를 이 배율(1.5배)로 더 넉넉하게 — 고개를 들어야 해서 어렵다는 피드백 반영(2026-07-24 사용자 확정)

// ── 세트·완성 규칙 수치 (6단계 — 사용자 확정 2026-07-24) ──
const HEART_DONE_RATIO = 0.80;  // 하트 선의 80%를 채우면 "완성" (100% 강요 금지 — 스펙 §6 80~90% 중 가장 관대한 쪽)
const TOTAL_HEARTS     = 3;     // 총 세트 수 (하트 3개 완성 = 스테이지 완료)
const SETDONE_SHOW_SEC = 3;     // 하트 완성 축하(=쉬는 시간)를 보여주는 시간(초) — 끝나면 새 하트가 자동으로 나옴(줄다리기와 같은 방식)
const VICTORY_CLEAR_SEC = 3.0;  // 마지막 축하(폭죽)가 시작된 뒤 완료 카드가 나오기까지(초)
const PULSE_SEC = 0.6;          // 하트 완성 순간 "두근" 효과가 지속되는 시간(초) — 7단계 다듬기(사용자 확정 2026-07-24)
const PULSE_MAX = 0.10;         // 두근 때 하트가 커지는 최대 비율(+10%)

// 폭죽 불꽃 색깔 후보(스테이지1·2 폭죽과 같은 톤 — 터질 때마다 무작위로 골라 씀)
const FW_COLORS = ["#ff6b6b", "#ffd93d", "#6bcb77", "#4d96ff", "#ff9f43", "#f368e0"];

// ── 계산해 둔 하트 점들 (화면 좌표) ──
let pts = [];                // 하트 윤곽선 위의 점들 [{x, y}, ...] — 화면 크기에 맞게 계산됨
let calcW = 0;               // 어떤 화면 가로 크기 기준으로 계산했는지 기억
let calcH = 0;               // 어떤 화면 세로 크기 기준으로 계산했는지 기억 (크기가 바뀌면 다시 계산)
let heartMidY = 0;           // 하트의 세로 중간(화면 좌표) — 이보다 위(y가 작음)면 "하트 위쪽 절반"

// ── 채움 상태 (한 판 동안 유지) ──
let filled = new Array(HEART_SEGS).fill(false); // 점마다 "입술이 지나갔나?" 기록 (true = 채워짐)
let filledCount = 0;         // 채워진 점의 개수 (진행률 계산용 — 매번 세지 않고 채울 때마다 +1)

// ── 세트 상태 (게임 한 판 동안의 기억 — 줄다리기 tug.js와 같은 구조) ──
let heartSet  = 0;           // 지금 몇 번째 하트인가(0부터 셈: 0=1세트, 1=2세트, 2=3세트)
let mode      = "draw";      // 장면: "draw"(따라 그리는 중) / "setDone"(하트 완성 축하) / "victory"(3개 모두 완성 — 폭죽)
let modeTime  = 0;           // 지금 장면이 시작된 뒤 흐른 시간(초) — 축하 시간·반짝임 박자에 씀
let totalTime = 0;           // 기록용: 그리는 장면에서 흐른 시간의 합(초) — 완료 카드에 표시(재활량 데이터)
let fwQueue   = [];          // 터지기를 기다리는 폭죽 예약 목록(시간이 되면 팡!)
let fwParts   = [];          // 이미 터져서 흩어지는 중인 불꽃 조각들
let lastW     = 640;         // 최근 캔버스 가로 크기(완성 순간 폭죽 위치 계산용 — drawHeartGuide가 매 프레임 갱신)
let lastH     = 480;         // 최근 캔버스 세로 크기

// ── 하트 곡선의 점들을 화면 크기에 맞게 계산 ──
// 수학에서 유명한 "하트 곡선" 공식을 씀: t를 0→2π(한 바퀴)로 돌리면 하트가 그려짐
//   x = 16·sin³(t)                              (가로: 양쪽 볼록한 모양)
//   y = 13·cos(t) − 5·cos(2t) − 2·cos(3t) − cos(4t)  (세로: 위 두 봉우리 + 아래 뾰족한 끝)
function computePoints(w, h) {
  const raw = [];                                 // 공식 그대로의 점들(아직 화면 크기와 무관)
  for (let i = 0; i < HEART_SEGS; i++) {          // 한 바퀴를 HEART_SEGS개로 잘게 나눠서
    const t = (i / HEART_SEGS) * Math.PI * 2;     // 이번 점의 각도(0 ~ 2π)
    const x = 16 * Math.pow(Math.sin(t), 3);      // 공식의 x 값
    const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t); // 공식의 y 값
    raw.push({ x: x, y: y });                     // 점 하나 저장
  }

  // 공식 값의 범위(대략 x −16~16, y −17~12)를 실측해서 화면에 꼭 맞게 늘이거나 줄임
  let minX = Infinity, maxX = -Infinity;          // x의 최소·최대 찾기 준비
  let minY = Infinity, maxY = -Infinity;          // y의 최소·최대 찾기 준비
  for (const p of raw) {                          // 모든 점을 훑으며
    minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); // x 범위 갱신
    minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y); // y 범위 갱신
  }
  const scale = (h * HEART_SIZE) / (maxY - minY); // 하트 높이가 "화면 높이의 40%"가 되는 배율
  const cx = w / 2;                               // 하트 중심 = 화면 가로 가운데
  const cy = h / 2;                               // 하트 중심 = 화면 세로 가운데
  const midX = (minX + maxX) / 2;                 // 공식 좌표에서 하트의 가로 중심
  const midY = (minY + maxY) / 2;                 // 공식 좌표에서 하트의 세로 중심

  pts = raw.map((p) => ({                         // 모든 점을 화면 좌표로 변환해 저장
    x: cx + (p.x - midX) * scale,                 // 가로: 중심 기준으로 배율만큼 벌림
    y: cy - (p.y - midY) * scale,                 // 세로: 화면은 아래로 갈수록 y가 커져서 부호를 뒤집음(공식은 위가 +)
  }));
  calcW = w;                                      // 이 크기 기준으로 계산했다고 기억
  calcH = h;                                      // (다음 프레임부터는 재계산 안 함)
  heartMidY = cy;                                 // 하트 세로 중간 기억(위쪽 절반 판별용 — 하트 중심 = 화면 세로 가운데)
  // ★ 채움 기록(filled)은 점의 "번호" 기준이라 화면 크기가 바뀌어도 그대로 유효함(다시 그릴 필요 없음)
}

// ── 채운 부분만 지우기(새 하트 준비 — 세트 사이에도 씀) ──
function clearFill() {
  filled.fill(false);                             // 모든 점을 "아직 안 지나감"으로
  filledCount = 0;                                // 채운 개수도 0부터
}

// ── 남은 조각까지 몽땅 채우기 — 하트 "완성" 순간에 호출(80%만 채워도 완성된 하트 모습을 선물로 보여줌) ──
function fillAll() {
  filled.fill(true);                              // 모든 점을 "지나갔다"로
  filledCount = HEART_SEGS;                       // 채운 개수 = 전체(진행률 100%)
}

// ── 한 판 초기화(게임 시작 때 main.js의 startRun이 호출) — 하트·세트·기록 전부 처음으로 ──
export function resetHeart() {
  clearFill();                                    // 채운 부분 몽땅 지우기(새 판은 빈 하트부터)
  heartSet = 0;                                   // 1세트부터
  mode = "draw";                                  // 그리기 장면부터
  modeTime = 0;                                   // 장면 시간 0부터
  totalTime = 0;                                  // 그린 시간 기록도 0부터
  fwQueue = [];                                   // 대기 중 폭죽 비우기
  fwParts = [];                                   // 흩어지던 불꽃 비우기
}

// ── 지금 어느 장면인지 알려주기("draw"일 때만 main.js가 채움 판정을 함 — 축하 중엔 쉬는 시간) ──
export function getHeartMode() {
  return mode;                                    // "draw" / "setDone" / "victory"
}

// ── 마지막 축하(폭죽)가 끝났는가?(완료 카드를 보여줄 때가 됐는가 — main.js가 매 프레임 확인) ──
export function isHeartWon() {
  return mode === "victory" && modeTime >= VICTORY_CLEAR_SEC; // 승리 상태로 3초가 지났으면 참
}

// ── 이번 판 기록 알려주기(완료 카드에 쓸 재활량 데이터) ──
// ★ 예전에는 hearts에 항상 3(TOTAL_HEARTS)을 넣었습니다. 완주했을 때만 부르니 결과는 같았지만,
//   이제 "도중에 나갈 때"도 이걸 읽어 가므로(main.js savePartialRun) 지금까지 실제로 완성한 개수를 셉니다.
//   heartSet은 축하(3초)가 끝나야 +1 되므로, 축하·폭죽 중이면 아직 안 더해진 1개를 여기서 보태 줍니다.
export function getHeartRecord() {
  const done = heartSet + (mode === "draw" ? 0 : 1); // 완성한 하트 수(그리는 중 = 아직 이번 것 미완성)
  return { hearts: done, totalTime: totalTime };  // 완성한 하트 수 + 총 그린 시간(초)
}

// ── 매 프레임 세트·완성 판정 갱신 (dt = 지난 프레임 이후 "실제" 시간(초) — main.js가 게임·완료 화면에서 호출) ──
export function updateHeart(dt) {
  if (mode === "setDone") {                       // ── 하트 완성 축하(=쉬는 시간) 장면이라면 ──
    modeTime += dt;                               // 축하를 보여준 시간 누적
    if (modeTime >= SETDONE_SHOW_SEC) {           // 축하(3초)가 끝나면
      heartSet += 1;                              // 다음 세트로!
      clearFill();                                // 새 하트는 빈 하트부터(자동 진행 — 사용자 확정)
      mode = "draw";                              // 다시 그리기 장면으로
      modeTime = 0;                               // 장면 시간 0부터
    }
    return;                                       // 축하 중에는 완성 판정을 하지 않음(쉬는 시간)
  }
  if (mode === "victory") {                       // ── 3개 모두 완성! 장면이라면(폭죽이 터짐) ──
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
    return;                                       // 승리 중에는 완성 판정을 하지 않음
  }

  // ── 여기부터는 mode === "draw": 따라 그리는 중 ──
  totalTime += dt;                                // 그린 시간 누적(기록용 — 축하·쉬는 시간은 안 셈)
  if (getHeartProgress() >= HEART_DONE_RATIO) {   // 80%를 다 채웠다면 = 이번 하트 완성!
    fillAll();                                    // 남은 빈틈도 마저 채워 "완성된 하트" 모습으로
    modeTime = 0;                                 // 다음 장면 시간 0부터
    if (heartSet >= TOTAL_HEARTS - 1) {           // 마지막(3번째) 하트였다면
      mode = "victory";                           // 완성! (반짝임에 이어 폭죽)
      for (let i = 0; i < 7; i++) {               // 폭죽 7발을(스테이지1·2와 같은 톤)
        fwQueue.push({
          delay: 0.4 + i * 0.45,                  // 반짝임을 잠깐 보여준 뒤 0.45초 간격으로 예약
          x: (0.2 + Math.random() * 0.6) * lastW,   // 터질 가로 위치(화면 가운데 60% 안 무작위)
          y: (0.12 + Math.random() * 0.35) * lastH, // 터질 세로 위치(화면 위쪽 무작위)
        });
      }
    } else {                                      // 아직 다음 하트가 남았다면
      mode = "setDone";                           // 하트 완성 축하(=쉬는 시간) → 3초 뒤 새 하트
    }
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

// ── 입술이 (x, y)에 있을 때 근처의 하트 점들을 채움 — "오므린 상태"일 때만 main이 불러줌 ──
export function paintHeartAt(x, y, w, h) {
  if (w !== calcW || h !== calcH) computePoints(w, h); // 필요하면 점들을 먼저 계산
  const tol = Math.max(28, h * PAINT_TOL);        // 허용 오차(px): 화면 높이의 5%, 작은 화면에서도 최소 28px은 보장(관대하게)
  const tolUp = tol * PAINT_TOL_UP;               // 위쪽 절반용 넉넉한 오차(1.5배) — 고개 들고 그리는 부분은 더 봐줌
  for (let i = 0; i < pts.length; i++) {          // 하트의 모든 점을 보며
    if (filled[i]) continue;                      // 이미 채운 점은 건너뜀
    const dx = pts[i].x - x;                      // 점과 입술의 가로 거리
    const dy = pts[i].y - y;                      // 점과 입술의 세로 거리
    const t = pts[i].y < heartMidY ? tolUp : tol; // 이 점이 하트 위쪽 절반이면 넉넉한 오차, 아래쪽이면 기본 오차
    if (dx * dx + dy * dy <= t * t) {             // 거리가 허용 오차 안이면 (제곱 비교 = 루트 계산 생략)
      filled[i] = true;                           // 이 점을 "지나갔다"로 채움!
      filledCount = filledCount + 1;              // 채운 개수 +1
    }
  }
}

// ── 지금까지 하트를 얼마나 채웠나 (0 ~ 1) — 진행률 표시·완성 판정용 ──
export function getHeartProgress() {
  return filledCount / HEART_SEGS;                // 채운 점 ÷ 전체 점
}

// ── 완성 순간 "두근" 배율(1 = 평소 크기) — 축하 장면의 첫 0.6초 동안 하트가 잠깐 커졌다 돌아옴 ──
function pulseScale() {
  if (mode === "draw" || modeTime >= PULSE_SEC) return 1; // 그리는 중이거나 두근이 끝났으면 원래 크기
  return 1 + PULSE_MAX * Math.sin(Math.PI * (modeTime / PULSE_SEC)); // 0→최대(+10%)→0으로 부드럽게 한 번 두근!
}

// ── 하트 그리기: 가이드라인(연분홍) + 채운 부분(진분홍) ──
export function drawHeartGuide(ctx, w, h) {
  if (w !== calcW || h !== calcH) computePoints(w, h); // 화면 크기가 바뀌었으면(창 조절 등) 점들을 다시 계산
  lastW = w;                                      // 최근 캔버스 크기 기억(완성 순간 폭죽 위치 계산에 씀)
  lastH = h;                                      // (매 프레임 갱신되므로 항상 최신)

  const k = pulseScale();                         // 완성 순간이면 1보다 커짐(두근 효과)
  ctx.save();                                     // 그리기 설정 저장(아래 확대가 다른 그림에 번지지 않게)
  if (k !== 1) {                                  // 두근 중이라면
    ctx.translate(w / 2, h / 2);                  // 하트 중심을 기준점으로 옮기고
    ctx.scale(k, k);                              // 잠깐 확대했다가
    ctx.translate(-w / 2, -h / 2);                // 기준점을 되돌림(하트가 중심에서 커지는 효과)
  }

  // ── 1. 가이드라인(아직 안 그린 부분의 밑그림) — 하트 전체를 연하게 ──
  ctx.beginPath();                                // 하트 외곽선 경로 시작
  ctx.moveTo(pts[0].x, pts[0].y);                 // 첫 점으로 이동
  for (let i = 1; i < pts.length; i++) {          // 나머지 점들을
    ctx.lineTo(pts[i].x, pts[i].y);               // 차례로 이어서
  }
  ctx.closePath();                                // 마지막 점 → 첫 점을 이어 닫음(한 바퀴 완성)
  ctx.lineJoin = "round";                         // 꺾이는 곳을 둥글게(아래 뾰족한 끝이 삐죽 튀어나오지 않게)
  ctx.lineCap = "round";                          // 선 끝도 둥글게

  ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";  // 1겹: 연한 흰 테두리(밝든 어둡든 어떤 배경에서도 선이 보이게 하는 받침)
  ctx.lineWidth = 20;                             // 받침 선은 조금 더 굵게
  ctx.stroke();                                   // 받침 선 긋기

  ctx.strokeStyle = "rgba(255, 150, 180, 0.55)";  // 2겹: 반투명 연분홍 본선(사용자 확정 스타일)
  ctx.lineWidth = 14;                             // 본선 두께(따라 그리기 좋게 넉넉히)
  ctx.stroke();                                   // 본선 긋기

  // ── 2. 채운 부분(입술이 지나간 곳) — 진분홍으로 진하게 덮어 그림 ──
  ctx.strokeStyle = "#ff2d6f";                    // 진분홍(가이드보다 진하고 불투명 — "여기는 그렸다!"가 한눈에)
  ctx.fillStyle = "#ff2d6f";                      // 점 하나짜리 조각을 칠할 색도 같게
  ctx.lineWidth = 14;                             // 본선과 같은 두께
  for (let i = 0; i < pts.length; i++) {          // 모든 점을 보며
    if (!filled[i]) continue;                     // 안 채운 점은 넘어감
    const next = (i + 1) % pts.length;            // 다음 점 번호(마지막 점의 다음 = 첫 점, 하트는 닫힌 고리라서)
    if (filled[next]) {                           // 다음 점도 채워져 있으면
      ctx.beginPath();                            // 두 점을 잇는 짧은 선을
      ctx.moveTo(pts[i].x, pts[i].y);             // 이번 점에서
      ctx.lineTo(pts[next].x, pts[next].y);       // 다음 점까지
      ctx.stroke();                               // 진하게 긋기(이런 조각이 이어지며 선이 자라남)
    } else {                                      // 다음 점이 아직 비어 있으면(조각의 끝)
      ctx.beginPath();                            // 뚝 끊겨 보이지 않게
      ctx.arc(pts[i].x, pts[i].y, 7, 0, Math.PI * 2); // 점 자리에 동그란 마감
      ctx.fill();                                 // 칠하기
    }
  }
  ctx.restore();                                  // 저장해 둔 그리기 설정 복원(두근 확대 해제)
}

// ── 축하 효과 그리기: 완성된 하트의 반짝임 + 폭죽 (게임 중·완료 카드 뒤에서 매 프레임 호출) ──
export function drawHeartFx(ctx, w, h) {
  if (w !== calcW || h !== calcH) computePoints(w, h); // 혹시 점 계산 전이면 먼저 계산(안전장치)

  if (mode !== "draw") {                          // 축하·승리 장면이라면 — 완성된 하트가 반짝반짝(스펙 §3 "하트가 반짝이며")
    const k = pulseScale();                       // 두근 중이면 반짝임도 하트를 따라 같이 커지게(어긋나 보이지 않게)
    ctx.save();                                   // 그리기 설정 저장(확대가 폭죽에 번지지 않게)
    if (k !== 1) {                                // 두근 중이라면
      ctx.translate(w / 2, h / 2);                // 하트 중심 기준으로
      ctx.scale(k, k);                            // 잠깐 확대
      ctx.translate(-w / 2, -h / 2);              // 기준점 원위치
    }
    for (let i = 0; i < pts.length; i += 5) {     // 하트 선 위 24곳쯤에(5점 간격)
      const tw = 0.5 + 0.5 * Math.sin(modeTime * 6 + i * 1.3); // 자리마다 다른 박자로 깜빡이는 밝기(0~1)
      ctx.save();                                 // 그리기 설정 저장
      ctx.globalAlpha = tw;                       // 밝기를 투명도로 표현(어두울수록 투명)
      ctx.fillStyle = i % 2 === 0 ? "#ffd54a" : "#ffffff"; // 금색·흰색을 번갈아(반짝이 가루 느낌)
      ctx.beginPath();                            // 그리기 시작
      ctx.arc(pts[i].x, pts[i].y, 3 + tw * 2.5, 0, Math.PI * 2); // 밝을수록 조금 커지는 작은 동그라미
      ctx.fill();                                 // 칠하기
      ctx.restore();                              // 설정 되돌리기
    }
    ctx.restore();                                // 확대 해제(아래 폭죽은 원래 좌표로)
  }

  // 폭죽 불꽃 조각들(3개 완성 축하 — 맨 위에 그려서 어디서든 보이게. 스테이지1·2와 같은 톤)
  for (const p of fwParts) {                      // 흩어지는 조각을 하나씩
    ctx.save();                                   // 그리기 설정 저장
    ctx.globalAlpha = Math.max(0, 1 - p.t / p.life); // 수명이 다해갈수록 투명하게
    ctx.fillStyle = p.color;                      // 이 조각의 색
    ctx.beginPath(); ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2); ctx.fill(); // 작은 동그라미 불꽃
    ctx.restore();                                // 설정 되돌리기
  }
}

// ── 가운데 정렬 글자를 "화면 폭에 맞는 크기로" 그려주는 도우미(좁은 화면에서 잘리지 않게 — tug.js와 같은 방식) ──
function drawFitText(ctx, text, y, px, color, w, bold) { // y=세로 위치, px=기본 글자 크기, color=글자색, w=화면 폭, bold=굵게 여부
  let size = px;                                  // 기본 글자 크기에서 시작
  ctx.font = (bold ? "bold " : "") + size + "px 'Malgun Gothic', sans-serif"; // 일단 기본 크기로 설정
  const tw = ctx.measureText(text).width;         // 이 글자의 실제 폭 재기
  if (tw > w - 24) {                              // 화면 폭(여유 24px 제외)보다 넓으면
    size = Math.floor(size * (w - 24) / tw);      // 폭에 딱 맞게 글자 크기 줄이기
    ctx.font = (bold ? "bold " : "") + size + "px 'Malgun Gothic', sans-serif"; // 줄인 크기로 다시 설정
  }
  ctx.strokeText(text, w / 2, y);                 // 흰 테두리 먼저
  ctx.fillStyle = color;                          // 글자색 정하기
  ctx.fillText(text, w / 2, y);                   // 본 글자
}

// ── 게임 중 화면 표시(세트·진행률 글자 + 세트 동그라미 + 축하 문구) — main.js가 "게임" 화면일 때만 호출 ──
export function drawHeartHud(ctx, w, h) {
  ctx.textAlign = "center";                       // 글자는 가로 가운데 기준
  ctx.strokeStyle = "rgba(255,255,255,0.85)";     // 글자 뒤 흰 테두리(카메라 영상 위에서도 잘 보이게)
  ctx.lineWidth = 6;                              // 테두리 두께

  // ① 위쪽: "1세트 · 하트 채우기: 45%" 큰 글자(지금 몇 세트인지 함께 표시)
  const pct = Math.round(getHeartProgress() * 100); // 하트를 몇 % 채웠나(스펙 §3 — 진행률 표시)
  drawFitText(ctx, (heartSet + 1) + "세트 · 하트 채우기: " + pct + "%", 64, 38, "#c2185b", w, true); // 진분홍 큰 글자(스테이지 테마색)

  // ② 그 아래: 세트 동그라미 ●○○ (완성한 하트만큼 연두색으로 채워짐 — 줄다리기·연습 카드와 같은 방식)
  let doneSets = heartSet + (mode !== "draw" ? 1 : 0); // 완성한 하트 수(축하·완료 중이면 지금 하트도 완성한 것)
  if (doneSets > TOTAL_HEARTS) doneSets = TOTAL_HEARTS; // 3을 넘지 않게 안전장치
  for (let i = 0; i < TOTAL_HEARTS; i++) {        // 동그라미 3개를 하나씩
    ctx.beginPath();                              // 그리기 시작
    ctx.arc(w / 2 + (i - 1) * 26, 92, 8, 0, Math.PI * 2); // 제목 아래 가운데에 나란히
    ctx.fillStyle = i < doneSets ? "#7cb342" : "rgba(255,255,255,0.85)"; // 완성한 세트=연두 / 남은 세트=흰색
    ctx.fill();                                   // 칠하기
    ctx.strokeStyle = "rgba(194,24,91,0.5)";      // 동그라미 테두리(연한 진분홍 — 스테이지 테마색)
    ctx.lineWidth = 2;                            // 가는 테두리
    ctx.stroke();                                 // 테두리 긋기
  }

  ctx.strokeStyle = "rgba(255,255,255,0.85)";     // 글자용 테두리 설정을 원래대로(흰색, 굵게)
  ctx.lineWidth = 6;                              // 테두리 두께도 원래대로

  // 축하 문구를 놓는 세로 위치 — 위 제목·동그라미와 하트 꼭대기(대략 화면의 30%) 사이의 빈 자리
  const msgY = Math.max(132, Math.min(Math.max(h * 0.24, 150), h * 0.28 - 60)); // 축하 두 줄이 하트 꼭대기보다 위·세트 동그라미 아래에 들어가게 제한(0.28h = 두근으로 +10% 커진 순간의 꼭대기 기준. 아주 낮은 창에선 몇 px 겹칠 수 있지만 흰 테두리로 읽힘)

  // ③ 하트 완성 축하 문구(3초 동안 = 쉬는 시간)
  if (mode === "setDone") {                       // 하트 완성 축하 중이라면
    drawFitText(ctx, (heartSet + 1) + "세트 성공! 💗", msgY, 42, "#e91e63", w, true); // 아주 큰 축하(밝은 분홍)
    drawFitText(ctx, "잠깐 쉬세요~ 곧 새 하트가 나와요", msgY + 38, 24, "#c2185b", w, false); // 쉬는 시간 안내
  }

  // ④ 3개 모두 완성! 축하 문구(반짝임·폭죽이 터지는 동안)
  if (mode === "victory") {                       // 승리 상태라면
    drawFitText(ctx, "💗 하트 " + TOTAL_HEARTS + "개 완성!", msgY, 44, "#e91e63", w, true); // 아주 큰 축하(밝은 분홍)
    drawFitText(ctx, "참 잘했어요! 👏", msgY + 40, 26, "#c2185b", w, false); // 보조 문구
  }

  // ⑤ 맨 아래: 하는 방법 안내 (그리는 중에만 — 축하 때는 쉬는 시간이라 숨김)
  if (mode === "draw") {                          // 그리기 장면일 때만
    drawFitText(ctx, "입술을 쪽 오므린 채 하트 선을 따라가면 채워져요", h - 84, 24, "#c2185b", w, false); // 진분홍 안내("얼굴이 잘 보여요" 알약 위쪽 — 겹치지 않게)
  }
}
