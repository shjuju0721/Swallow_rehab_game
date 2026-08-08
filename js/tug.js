// ═══════════════════════════════════════════════
// tug.js — 줄다리기 미니게임(스테이지 2)의 "경기장"을 담당하는 파일
// 지금 단계(8단계 다듬기까지 완료): 배경 + 5초 버티기(관대형) + 세트 진행 + 밧줄·리본 + 씨름 선수
//                                   + 카메라 밧줄 + 승리 연출(끌려옴·폭죽) + 다듬기(2겹 밧줄·큰 매듭·좁은 화면 보정).
// ═══════════════════════════════════════════════

// 만국기 깃발 색깔(운동회 분위기)
const FLAG_COLORS = ["#ff6b6b", "#ffd93d", "#6bcb77", "#4d96ff", "#ff9f43"];

// ── 시합 규칙 수치 (테스트 후 조정 가능) ──
const HOLD_GOAL_SEC    = 5;  // 목표 유지 시간(초) — 이만큼 버티면 1세트 성공!
const PAUSE_NOTICE_SEC = 2;  // 힘이 풀린 채 이 시간이 지나면 "쉬는 중" 안내를 보여줌
const SETDONE_SHOW_SEC = 3;  // 세트 성공 축하(=쉬는 시간)를 보여주는 시간(초) — 끝나면 다음 세트 자동 시작
const TOTAL_SETS       = 3;  // 총 세트 수 (5초 버티기 × 3세트 = 스테이지 완료)
const DRAG_SEC         = 1.4; // 승리 때 씨름 선수들이 끌려오는 데 걸리는 시간(초)
const VICTORY_CLEAR_SEC = 3.0; // 승리 연출이 시작된 뒤 완료 카드가 나오기까지(초)

// 폭죽 불꽃 색깔 후보(스테이지1 달 도착 폭죽과 같은 톤 — 터질 때마다 무작위로 골라 씀)
const FW_COLORS = ["#ff6b6b", "#ffd93d", "#6bcb77", "#4d96ff", "#ff9f43", "#f368e0"];

// ── 시합 상태(게임 한 판 동안의 기억) ──
let tugSet      = 0;      // 지금 몇 번째 세트인가(0부터 셈: 0=1세트, 1=2세트, 2=3세트)
let mode        = "hold"; // 시합 장면: "hold"(버티는 중) / "setDone"(세트 성공 축하) / "victory"(3세트 모두 완료 — 선수들이 끌려오고 폭죽)
let modeTime    = 0;      // 지금 장면이 시작된 뒤 흐른 시간(초) — 축하 시간·새 선수 등장 연출에 씀
let holdTime    = 0;      // ★ 이번 세트에서 버틴 시간 누적(초). 힘이 풀려도 리셋하지 않음(관대형)!
let releaseTime = 0;      // 힘이 풀린 채 흐른 시간(초) — "쉬는 중" 안내를 띄울지 판단용
let pressing    = false;  // 이번 프레임에 버티는 중인가(진행 막대 색을 바꿀 때 참고)
let elapsed     = 0;      // 게임 시작 뒤 흐른 전체 시간(초) — 선수들이 숨쉬듯 들썩이는 잔동작용
let totalHold   = 0;      // 기록용: 세트마다 실제로 버틴 시간의 합(초) — 완료 카드에 표시
let fwQueue     = [];     // 터지기를 기다리는 폭죽 예약 목록(시간이 되면 팡!)
let fwParts     = [];     // 이미 터져서 흩어지는 중인 불꽃 조각들
let lastW       = 640;    // 최근 캔버스 가로 크기(승리 순간 폭죽 위치 계산용 — drawTug가 매 프레임 갱신)
let lastH       = 480;    // 최근 캔버스 세로 크기

// ── 지금 몇 세트인지 알려주기(main.js가 세트별 판정선을 계산할 때 씀) ──
export function getTugSet() {
  return tugSet;          // 0(1세트) ~ 2(3세트)
}

// ── 승리 연출이 끝났는가?(완료 카드를 보여줄 때가 됐는가 — main.js가 매 프레임 확인) ──
export function isTugWon() {
  return mode === "victory" && modeTime >= VICTORY_CLEAR_SEC; // 승리 상태로 3초가 지났으면 참
}

// ── 이번 판 기록 알려주기(완료 카드에 쓸 재활량 데이터) ──
// ★ 예전에는 sets에 항상 3(TOTAL_SETS)을 넣었습니다. 완주했을 때만 부르니 결과는 같았지만,
//   이제 "도중에 나갈 때"도 이걸 읽어 가므로(main.js savePartialRun) 지금까지 실제로 성공한 세트를 셉니다.
//   tugSet은 축하(3초)가 끝나야 +1 되므로, 축하·승리 연출 중이면 아직 안 더해진 1세트를 여기서 보태 줍니다.
export function getTugRecord() {
  const done = tugSet + (mode === "hold" ? 0 : 1); // 성공한 세트 수(버티는 중 = 아직 이번 세트 미완성)
  return { sets: done, totalHold: totalHold };  // 성공한 세트 수 + 총 버티기 시간(초)
}

// ── 한 판 초기화(게임 시작 때 main.js가 호출) ──
export function resetTug() {
  tugSet = 0;             // 1세트부터
  mode = "hold";          // 버티기 장면부터
  modeTime = 0;           // 장면 시간 0부터
  holdTime = 0;           // 버틴 시간 0부터
  releaseTime = 0;        // 풀린 시간도 0
  pressing = false;       // 버티는 중 아님
  elapsed = 0;            // 전체 시간도 0
  camSag = 46;            // 카메라 밧줄 처짐도 느슨한 상태부터
  totalHold = 0;          // 버티기 시간 기록도 0부터
  fwQueue = [];           // 대기 중 폭죽 비우기
  fwParts = [];           // 흩어지던 불꽃 비우기
}

// ── 매 프레임 갱신 (dt = 지난 프레임 이후 "실제" 시간(초), isPressing = 지금 판정선 이상으로 버티는 중인가) ──
export function updateTug(dt, isPressing) {
  pressing = isPressing;                       // 그림 그릴 때 쓰도록 기억해 둠
  elapsed += dt;                               // 전체 시간 누적(잔동작용)

  if (mode === "setDone") {                    // ── 세트 성공 축하(=쉬는 시간) 장면이라면 ──
    modeTime += dt;                            // 축하를 보여준 시간 누적
    if (modeTime >= SETDONE_SHOW_SEC) {        // 축하(3초)가 끝나면
      tugSet += 1;                             // 다음 세트로!
      holdTime = 0;                            // 버틴 시간 새로 시작
      releaseTime = 0;                         // 풀린 시간도 새로
      mode = "hold";                           // 다시 버티기 장면으로
      modeTime = 0;                            // 장면 시간 0부터
    }
    return;                                    // 축하 중에는 타이머를 돌리지 않음(쉬는 시간)
  }
  if (mode === "victory") {                    // ── 승리! 장면이라면(선수들이 끌려오고 폭죽이 터짐) ──
    modeTime += dt;                            // 연출 시간 누적
    for (const q of fwQueue) {                 // 대기 중인 폭죽을 하나씩
      q.delay -= dt;                           // 남은 대기 시간 줄이기
      if (q.delay <= 0) burstFirework(q.x, q.y); // 시간이 됐으면 팡!
    }
    fwQueue = fwQueue.filter((q) => q.delay > 0); // 이미 터진 예약은 목록에서 제거
    for (const p of fwParts) {                 // 흩어지는 불꽃 조각들 움직이기
      p.x += p.vx * dt;                        // 가로로 이동
      p.y += p.vy * dt;                        // 세로로 이동
      p.vy += 230 * dt;                        // 중력: 점점 아래로 처지며 떨어짐
      p.t += dt;                               // 나이 먹기
    }
    fwParts = fwParts.filter((p) => p.t < p.life); // 수명이 다한 조각은 제거
    return;                                    // 승리 중에는 타이머를 돌리지 않음
  }

  // ── 여기부터는 mode === "hold": 버티는 중 ──
  if (isPressing) {                            // 판정선 이상으로 꽉 다물고 버티는 중이라면
    holdTime += dt;                            // 버틴 시간 누적(끊겼어도 멈춘 곳에서 "이어서" 카운트됨)
    releaseTime = 0;                           // 풀린 시간은 0으로 되돌림
    if (holdTime >= HOLD_GOAL_SEC) {           // 5초를 다 채웠다면 = 이번 세트 성공!
      totalHold += holdTime;                   // 기록용: 실제로 버틴 시간을 합산(완료 카드에 표시)
      modeTime = 0;                            // 다음 장면 시간 0부터
      if (tugSet >= TOTAL_SETS - 1) {          // 마지막(3번째) 세트였다면
        mode = "victory";                      // 승리! (선수들이 끌려오고 폭죽)
        for (let i = 0; i < 7; i++) {          // 폭죽 7발을(스테이지1 달 도착과 같은 톤)
          fwQueue.push({
            delay: 1.3 + i * 0.45,             // 끌려오는 연출(약 1.4초)에 이어 0.45초 간격으로 예약
            x: (0.2 + Math.random() * 0.6) * lastW,   // 터질 가로 위치(화면 가운데 60% 안 무작위)
            y: (0.12 + Math.random() * 0.35) * lastH, // 터질 세로 위치(화면 위쪽 무작위)
          });
        }
      } else {                                 // 아직 다음 세트가 남았다면
        mode = "setDone";                      // 세트 성공 축하 + 새 씨름 선수 등장
      }
    }
  } else {                                     // 힘이 풀려 있다면
    releaseTime += dt;                         // 풀린 시간만 누적 — ★ holdTime은 그대로 둠(리셋 금지 = 관대형)
  }
}

// ── 폭죽 한 발 터뜨리기(x·y = 터지는 자리) — 불꽃 조각 36개를 사방으로 ──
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

// ── 경기장 전체 그리기 (매 프레임 호출, w/h = 캔버스 크기) ──
export function drawTug(ctx, w, h) {
  lastW = w;                                       // 최근 캔버스 크기 기억(승리 순간 폭죽 위치 계산에 씀)
  lastH = h;                                       // (매 프레임 갱신되므로 항상 최신)

  // ① 하늘: 위는 파랑 → 아래는 연한 파랑 그라데이션
  const sky = ctx.createLinearGradient(0, 0, 0, h); // 위→아래 색이 변하는 붓
  sky.addColorStop(0, "#5db2e8");                  // 맨 위: 파란 하늘
  sky.addColorStop(1, "#cdeafd");                  // 아래: 연한 하늘
  ctx.fillStyle = sky;                             // 그 붓으로
  ctx.fillRect(0, 0, w, h);                        // 화면 전체 칠하기

  // ② 모래 운동장(화면 아래쪽 40%)
  const groundY = h * 0.6;                         // 운동장이 시작되는 높이
  ctx.fillStyle = "#e8c98f";                       // 모래색
  ctx.fillRect(0, groundY, w, h - groundY);        // 운동장 칠하기
  ctx.fillStyle = "#d4b076";                       // 조금 진한 모래색
  ctx.fillRect(0, groundY, w, 10);                 // 경계 띠(입체감)

  // ③ 만국기: 화면 위쪽에 늘어진 깃발 줄 2개
  drawBunting(ctx, 0, 40, w, 90);                  // 첫 번째 깃발 줄(왼쪽 위 → 오른쪽)
  drawBunting(ctx, 0, 110, w, 60);                 // 두 번째 깃발 줄(조금 아래)
}

// ── 시합 요소(상대 씨름 선수들) 그리기 — main.js가 "게임" 화면일 때만 호출 ──
export function drawTugMatch(ctx, w, h) {
  // 지금 서 있어야 할 상대 수: 세트 중엔 "세트 번호+1"명, 축하 중엔 다음 세트 선수가 미리 합류
  let count = tugSet + 1;                          // 1세트=1명, 2세트=2명, 3세트=3명 (세트마다 강해짐!)
  if (mode === "setDone") count = tugSet + 2;      // 축하 중 = 새 선수가 한 명 더 등장하는 중
  if (count > TOTAL_SETS) count = TOTAL_SETS;      // 혹시라도 3명을 넘지 않게 안전장치

  const footY = h * 0.80;                          // 선수들이 서 있는 발바닥 높이(모래 위. 축하 문구와 겹치지 않게 아래쪽)
  const gap = Math.min(68, w * 0.12);              // 선수 사이 간격(좁은 화면에서는 좁혀서 잘리지 않게)
  let startX = Math.min(w * 0.64, w - 45 - gap * (count - 1)); // 첫 선수 자리(마지막 선수가 화면 밖으로 안 나가게 조정)

  let lean = 0.10;                                 // 평소 자세: 뒤로 살짝 기울여 버티는 중
  if (mode === "victory") {                        // ── 승리! 선수들이 우리 쪽으로 끌려온다 ──
    const p = Math.min(1, modeTime / DRAG_SEC);    // 끌려온 정도(0=제자리, 1=다 끌려옴)
    const ease = p * p * (3 - 2 * p);              // 부드러운 곡선(천천히 시작해 스르르 멈춤)
    startX -= w * 0.5 * ease;                      // 선수들 전체가 왼쪽(우리 쪽)으로 주르륵!
    lean = 0.10 - 0.5 * ease + Math.sin(modeTime * 12) * 0.05 * (1 - p); // 앞으로 쏠린 채 버둥버둥(점점 잠잠)
  }
  if (startX < 44) startX = 44;                    // 좁은 화면에서도 맨 앞 선수가 왼쪽 끝에 잘려 나가지 않게

  const lastHandX = startX + gap * (count - 1) - 34; // 맨 뒤 선수의 손 위치 = 밧줄의 오른쪽 끝
  drawRope(ctx, w, startX - 34, lastHandX, footY - 46); // 밧줄 + 리본을 먼저 그림(선수들 손이 밧줄 위에 겹치게. 끌려올 땐 같이 움직임)

  for (let j = 0; j < count; j++) {                // 선수를 한 명씩
    const x = startX + j * gap;                    // 차례대로 자리 잡기(늦게 온 선수일수록 더 오른쪽)
    let lift = 2 + Math.sin(elapsed * 2 + j * 1.7) * 2; // 숨쉬듯 살짝(0~4px) 들썩이는 잔동작
    if (mode === "setDone" && j === count - 1) {   // 축하 중의 맨 뒤 선수 = 방금 합류한 새 선수라면
      if (modeTime < 0.5) continue;                // 처음 0.5초는 아직 안 보임(뜸 들이기)
      const age = modeTime - 0.5;                  // 등장한 뒤 흐른 시간
      const calm = Math.max(0, 1 - age / 1.6);     // 시간이 지나며 잦아드는 정도(1→0)
      lift += Math.abs(Math.sin(age * 7)) * 26 * calm; // 통통 튀며 합류하는 느낌(점점 잔잔해짐)
    }
    drawWrestler(ctx, x, footY, lift, lean);       // 그 자리에 씨름 선수 그리기(lift = 뜬 높이, lean = 기울기)
  }

  // 폭죽 불꽃 조각들(승리 축하 — 맨 위에 그려서 어디서든 보이게. 스테이지1과 같은 톤)
  for (const p of fwParts) {                       // 흩어지는 조각을 하나씩
    ctx.save();                                    // 그리기 설정 저장
    ctx.globalAlpha = Math.max(0, 1 - p.t / p.life); // 수명이 다해갈수록 투명하게
    ctx.fillStyle = p.color;                       // 이 조각의 색
    ctx.beginPath(); ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2); ctx.fill(); // 작은 동그라미 불꽃
    ctx.restore();                                 // 설정 되돌리기
  }
}

// ── 밧줄 + 가운데 리본 그리기 (gripX = 맨 앞 선수 손, endX = 맨 뒤 선수 손, gripY = 손 높이. 버틴 만큼 리본이 우리 쪽=왼쪽으로) ──
function drawRope(ctx, w, gripX, endX, gripY) {
  ctx.lineCap = "round";                           // 끝을 둥글게
  ctx.beginPath();                                 // 그리기 시작
  ctx.moveTo(0, gripY + 6);                        // 왼쪽 화면 끝 = 우리 쪽(얼굴 화면의 밧줄과 이어지는 자리)
  ctx.quadraticCurveTo(w * 0.35, gripY + 16, endX, gripY); // 가운데가 살짝 처진 곡선으로 맨 뒤 선수 손까지
  ctx.strokeStyle = "#7a5230";                     // ① 먼저 진한 갈색을 두껍게(테두리 — 밝은 모래 위에서도 또렷하게)
  ctx.lineWidth = 10;                              // 테두리까지 포함한 두께
  ctx.stroke();                                    // 테두리 긋기
  ctx.strokeStyle = "#c99a5f";                     // ② 같은 곡선 위에 밝은 짚색을 가늘게(밧줄 속살 — 2겹이라 입체감도 생김)
  ctx.lineWidth = 5.5;                             // 속살 두께
  ctx.stroke();                                    // 속살 긋기(선수들보다 먼저 그려져 몸 뒤로 지나가 보임)

  const prog = Math.min(holdTime / HOLD_GOAL_SEC, 1); // 이번 세트에서 버틴 비율(0~1)
  let rx = w * 0.45 - (w * 0.45 - w * 0.16) * prog; // 리본 위치: 시작은 화면 45% 지점 → 5초 다 버티면 16% 지점(우리 쪽)
  if (rx > gripX - 12) rx = gripX - 12;            // 아주 좁은 화면에서도 리본이 맨 앞 선수 손을 넘어가지 않게
  const t = endX > 0 ? Math.max(0, Math.min(1, rx / endX)) : 0; // 밧줄 곡선 위 위치(0=왼쪽 끝, 1=오른쪽 끝. 범위 밖 금지)
  const ry = (1 - t) * (1 - t) * (gripY + 6) + 2 * (1 - t) * t * (gripY + 16) + t * t * gripY; // 곡선 위의 높이(베지어 공식)

  ctx.fillStyle = "#e04444";                       // 리본 색(빨강)
  ctx.fillRect(rx - 5, ry + 4, 10, 24);            // 밧줄 아래로 늘어진 리본 띠
  ctx.beginPath();                                 // 리본 왼쪽 날개
  ctx.moveTo(rx, ry); ctx.lineTo(rx - 15, ry - 9); ctx.lineTo(rx - 15, ry + 9); ctx.closePath(); // 삼각형
  ctx.fill();                                      // 칠하기
  ctx.beginPath();                                 // 리본 오른쪽 날개
  ctx.moveTo(rx, ry); ctx.lineTo(rx + 15, ry - 9); ctx.lineTo(rx + 15, ry + 9); ctx.closePath(); // 삼각형
  ctx.fill();                                      // 칠하기
  ctx.beginPath();                                 // 가운데 매듭
  ctx.arc(rx, ry, 6, 0, Math.PI * 2);              // 작은 원
  ctx.fillStyle = "#a82f2f";                       // 진한 빨강(매듭이 도드라지게)
  ctx.fill();                                      // 칠하기
}

let camSag = 46;         // 카메라 밧줄의 지금 처짐 정도 — 갑자기 안 바뀌고 부드럽게 따라가도록 기억해 둠

// ── 왼쪽 카메라 화면의 밧줄 그리기 — 오른쪽 경기장 밧줄과 이어져 보이게 (mouth = 화면 위 입 위치 {x,y} 또는 null) ──
export function drawCamRope(ctx, w, h, mouth, isPressing) {
  const startY = h * 0.80 - 40;                    // 오른쪽 경기장 밧줄이 화면 경계에 닿는 높이와 맞춤(이어져 보이게)
  const end = mouth || { x: w * 0.5, y: h * 0.55 }; // 입을 못 찾으면 화면 가운데쯤에 느슨하게 걸쳐둠
  const ex = end.x;                                // 밧줄 끝(입)의 가로 위치
  // 입이 화면 위쪽일 때 매듭이 게이지 상자에 가려지지 않게 아래로 제한 — 단, 입이 게이지의 가로 범위와 겹칠 때만(옆으로 벗어나 있으면 가릴 일이 없으니 입 위치 그대로)
  const gaugeHalf = Math.min(w * 0.7, 420) / 2 + 20; // 게이지 상자의 절반 폭(CSS: 폭 70%·최대 420px) + 여유 20px
  const inBand = Math.max(0, 1 - Math.max(0, Math.abs(ex - w / 2) - gaugeHalf) / 60); // 게이지 범위 안=1, 밖으로 60px에 걸쳐 서서히 0(매듭이 경계에서 툭 튀지 않게)
  const minY = Math.min(245, h - 24);              // 게이지에 안 가려지는 최소 높이
  const ey = end.y < minY ? end.y + (minY - end.y) * inBand : end.y; // 겹치는 만큼만 아래로 내림(안 겹치면 입 위치 그대로)
  const targetSag = isPressing ? 10 : 46;          // 목표 처짐: 꽉 물고 버티는 중이면 팽팽! 아니면 축 늘어짐
  camSag += (targetSag - camSag) * 0.15;           // 목표를 향해 매 프레임 15%씩만 이동(판정 경계에서 떨려도 밧줄이 출렁이지 않게)
  const edgeRoom = Math.max(0, Math.min(1, (w - ex) / (w * 0.25))); // 입이 오른쪽 끝에 가까울수록 0에 가까움(밧줄이 짧아 처질 틈이 없음)
  const sag = camSag * edgeRoom;                   // 오른쪽 끝에서는 처짐을 줄여 곡선이 갈고리처럼 꺾이지 않게
  ctx.lineCap = "round";                           // 끝을 둥글게
  ctx.beginPath();                                 // 그리기 시작
  ctx.moveTo(w, startY);                           // 오른쪽 화면 끝(경기장 쪽)에서 출발
  ctx.quadraticCurveTo((w + ex) / 2, Math.max(startY, ey) + sag, ex, ey); // 가운데가 처진 곡선으로 입까지
  ctx.strokeStyle = "#7a5230";                     // ① 진한 갈색 테두리(경기장 밧줄과 같은 2겹 — 영상 위에서도 또렷)
  ctx.lineWidth = 10;                              // 테두리까지 포함한 두께
  ctx.stroke();                                    // 테두리 긋기
  ctx.strokeStyle = "#c99a5f";                     // ② 같은 곡선 위에 밝은 짚색 속살
  ctx.lineWidth = 5.5;                             // 속살 두께
  ctx.stroke();                                    // 속살 긋기

  ctx.fillStyle = "#8a6437";                       // 밧줄 끝 매듭 색(진한 갈색)
  ctx.beginPath();                                 // 입에 문 밧줄 끝 매듭
  ctx.arc(ex, ey, 11, 0, Math.PI * 2);             // 입 위치에 큼직한 원(작아서 잘 안 보인다는 검토에 따라 키움)
  ctx.fill();                                      // 칠하기
  ctx.strokeStyle = "#7a5230";                     // 매듭에도 진한 테두리(밧줄과 같은 톤으로 또렷하게)
  ctx.lineWidth = 3;                               // 테두리 두께
  ctx.stroke();                                    // 테두리 긋기
}

// ── 씨름 선수 한 명 그리기 (x = 가운데, footY = 지면 높이, lift = 떠 있는 높이(px), lean = 몸 기울기(라디안)) ──
function drawWrestler(ctx, x, footY, lift, lean) {
  ctx.save();                                      // 지금까지의 그리기 설정을 잠시 저장
  ctx.translate(x, footY);                         // 기준점을 지면의 발자리로 옮김(이후 좌표는 이 기준)

  const shrink = Math.max(0.6, 1 - lift / 80);     // 떠 있을수록 그림자가 살짝 작아짐(스테이지1 깡총과 같은 방식)
  ctx.fillStyle = "rgba(0,0,0,0.15)";              // 발밑 그림자 색(반투명 검정)
  ctx.beginPath();                                 // 그리기 시작
  ctx.ellipse(0, 2, 30 * shrink, 7 * shrink, 0, 0, Math.PI * 2); // 그림자는 지면에 고정(선수가 떠도 바닥에 남음)
  ctx.fill();                                      // 칠하기

  ctx.translate(0, -lift);                         // 몸은 떠 있는 높이만큼 위로
  ctx.rotate(lean);                                // 몸 기울이기(평소 = 뒤로 살짝 버팀, 승리 땐 앞으로 쏠려 끌려옴)

  ctx.strokeStyle = "#e8b07d";                     // 팔다리 색(몸보다 살짝 진한 살구색)
  ctx.lineCap = "round";                           // 선 끝을 둥글게(통통한 느낌)
  ctx.lineWidth = 11;                              // 다리 두께
  ctx.beginPath();                                 // 두 다리: 버티느라 앞뒤로 벌림
  ctx.moveTo(-8, -34); ctx.lineTo(-16, 0);         // 앞다리(우리 쪽으로 뻗어 버팀)
  ctx.moveTo(8, -34);  ctx.lineTo(16, 0);          // 뒷다리(뒤쪽으로 뻗어 버팀)
  ctx.stroke();                                    // 다리 긋기

  ctx.fillStyle = "#f2c894";                       // 몸통 색(살구색)
  ctx.beginPath();                                 // 통통한 몸통
  ctx.ellipse(0, -52, 26, 30, 0, 0, Math.PI * 2);  // 세로로 큰 타원
  ctx.fill();                                      // 칠하기

  ctx.fillStyle = "#d64545";                       // 샅바 색(빨강)
  ctx.beginPath();                                 // 몸통 아래쪽에 두른 샅바
  ctx.ellipse(0, -36, 24, 11, 0, 0, Math.PI * 2);  // 납작한 타원 띠
  ctx.fill();                                      // 칠하기

  ctx.strokeStyle = "#e8b07d";                     // 팔 색(다리와 같음)
  ctx.lineWidth = 10;                              // 팔 두께(다리보다 살짝 얇게)
  ctx.beginPath();                                 // 두 팔: 우리 쪽(왼쪽)으로 뻗어 밧줄을 잡은 자세
  ctx.moveTo(-12, -62); ctx.lineTo(-34, -50);      // 위쪽 팔
  ctx.moveTo(-10, -50); ctx.lineTo(-33, -42);      // 아래쪽 팔
  ctx.stroke();                                    // 팔 긋기

  ctx.fillStyle = "#f2c894";                       // 얼굴 색(살구색)
  ctx.beginPath();                                 // 둥근 머리
  ctx.arc(-2, -92, 15, 0, Math.PI * 2);            // 몸통 위의 원
  ctx.fill();                                      // 칠하기

  ctx.fillStyle = "#3b2c20";                       // 머리카락 색(짙은 갈색)
  ctx.beginPath();                                 // 정수리 머리카락(머리 위쪽 절반)
  ctx.arc(-2, -96, 13, Math.PI, Math.PI * 2);      // 위쪽 반원
  ctx.fill();                                      // 칠하기
  ctx.beginPath();                                 // 상투(머리 꼭대기의 작은 방울 머리)
  ctx.arc(-2, -108, 5, 0, Math.PI * 2);            // 작은 원
  ctx.fill();                                      // 칠하기

  ctx.fillStyle = "#333";                          // 눈 색(짙은 회색)
  ctx.beginPath(); ctx.arc(-9, -92, 2, 0, Math.PI * 2); ctx.fill(); // 왼쪽 눈(우리 쪽을 노려봄)
  ctx.beginPath(); ctx.arc(-1, -92, 2, 0, Math.PI * 2); ctx.fill(); // 오른쪽 눈
  ctx.strokeStyle = "#333";                        // 입 색
  ctx.lineWidth = 2;                               // 가는 선
  ctx.beginPath();                                 // 앙다문 입(힘주는 표정)
  ctx.moveTo(-9, -85); ctx.lineTo(-2, -85);        // 짧은 一자 입
  ctx.stroke();                                    // 입 긋기

  ctx.restore();                                   // 저장해 둔 그리기 설정 복원
}

// ── 가운데 정렬 글자를 "화면 폭에 맞는 크기로" 그려주는 도우미(좁은 화면에서 잘리지 않게) ──
function drawFitText(ctx, text, y, px, color, w, bold) { // y=세로 위치, px=기본 글자 크기, color=글자색, w=화면 폭, bold=굵게 여부
  let size = px;                                   // 기본 글자 크기에서 시작
  ctx.font = (bold ? "bold " : "") + size + "px 'Malgun Gothic', sans-serif"; // 일단 기본 크기로 설정
  const tw = ctx.measureText(text).width;          // 이 글자의 실제 폭 재기
  if (tw > w - 24) {                               // 화면 폭(여유 24px 제외)보다 넓으면
    size = Math.floor(size * (w - 24) / tw);       // 폭에 딱 맞게 글자 크기 줄이기
    ctx.font = (bold ? "bold " : "") + size + "px 'Malgun Gothic', sans-serif"; // 줄인 크기로 다시 설정
  }
  ctx.strokeText(text, w / 2, y);                  // 흰 테두리 먼저
  ctx.fillStyle = color;                           // 글자색 정하기
  ctx.fillText(text, w / 2, y);                    // 본 글자
}

// ── 게임 중 화면 표시(버티기 타이머 글자 + 진행 막대) — main.js가 "게임" 화면일 때만 호출 ──
export function drawTugHud(ctx, w, h) {
  ctx.textAlign = "center";                        // 글자는 가로 가운데 기준
  ctx.strokeStyle = "rgba(255,255,255,0.85)";      // 글자 뒤 흰 테두리(하늘 위에서도 잘 보이게)
  ctx.lineWidth = 6;                               // 테두리 두께

  // ① 위쪽: "1세트 · 버티기 3.2초 / 5초" 큰 글자(지금 몇 세트인지 함께 표시)
  const timeText = (tugSet + 1) + "세트 · 버티기 " + Math.min(holdTime, HOLD_GOAL_SEC).toFixed(1) + "초 / " + HOLD_GOAL_SEC + "초"; // 표시 문구(5초를 넘지 않게)
  drawFitText(ctx, timeText, 64, 38, "#8a5a2b", w, true); // 흙 갈색 큰 글자(운동회 톤)

  // ② 그 아래: 버틴 만큼 채워지는 진행 막대
  const barW = w * 0.6;                            // 막대 너비 = 화면의 60%
  const barX = (w - barW) / 2;                     // 가운데 정렬이 되는 시작점
  const barY = 84;                                 // 글자 바로 아래 높이
  const barH = 26;                                 // 막대 두께(멀리서도 보이게 두껍게)
  ctx.fillStyle = "#f7efe2";                       // 빈 틀: 밝은 모래색(불투명 — 뒤의 만국기가 비쳐 보이지 않게)
  ctx.beginPath();                                 // 그리기 시작
  ctx.roundRect(barX, barY, barW, barH, 13);       // 모서리 둥근 네모(빈 틀)
  ctx.fill();                                      // 칠하기
  ctx.strokeStyle = "rgba(120,90,60,0.5)";         // 틀 테두리: 연한 갈색(모래색 틀이 하늘에서도 또렷하게)
  ctx.lineWidth = 2;                               // 테두리는 가늘게
  ctx.stroke();                                    // 테두리 긋기
  const ratio = Math.min(holdTime / HOLD_GOAL_SEC, 1); // 채울 비율(0~1. 5초면 꽉 참)
  if (ratio > 0) {                                 // 조금이라도 버텼다면
    ctx.fillStyle = pressing || mode !== "hold" ? "#ff8a65" : "#e2bda9"; // 버티는 중·축하 중=주황 / 잠시 풀림=옅은 색
    ctx.beginPath();                               // 그리기 시작
    ctx.roundRect(barX, barY, barW * ratio, barH, 13); // 버틴 만큼만 채우기
    ctx.fill();                                    // 칠하기
  }

  // ②-2 막대 오른쪽 옆: 세트 동그라미 ●○○ (성공한 세트만큼 연두색으로 채워짐 — 연습 카드와 같은 방식)
  let doneSets = tugSet + (mode !== "hold" ? 1 : 0); // 성공한 세트 수(축하·완료 중이면 지금 세트도 성공한 것)
  if (doneSets > TOTAL_SETS) doneSets = TOTAL_SETS;  // 3을 넘지 않게 안전장치
  const dotBaseX = Math.min(barX + barW + 22, w - 18 - (TOTAL_SETS - 1) * 24); // 첫 동그라미 자리(좁은 화면에선 안쪽으로 — 마지막 동그라미가 잘리지 않게)
  for (let i = 0; i < TOTAL_SETS; i++) {           // 동그라미 3개를 하나씩
    ctx.beginPath();                               // 그리기 시작
    ctx.arc(dotBaseX + i * 24, barY + barH / 2, 8, 0, Math.PI * 2); // 막대 옆에 나란히
    ctx.fillStyle = i < doneSets ? "#7cb342" : "rgba(255,255,255,0.85)"; // 성공한 세트=연두 / 남은 세트=흰색
    ctx.fill();                                    // 칠하기
    ctx.strokeStyle = "rgba(120,90,60,0.6)";       // 동그라미 테두리(연한 갈색)
    ctx.lineWidth = 2;                             // 가는 테두리
    ctx.stroke();                                  // 테두리 긋기
  }

  ctx.strokeStyle = "rgba(255,255,255,0.85)";      // 글자용 테두리 설정을 원래대로(흰색, 굵게)
  ctx.lineWidth = 6;                               // 테두리 두께도 원래대로

  // 축하·안내 문구를 놓는 세로 위치 — 위 게이지(110px 근처)와 아래 선수들(h×0.80) 사이의 빈 하늘
  const msgY = Math.max(h * 0.36, 200);            // 화면이 아주 낮아도 만국기(~156px) 아래로 내려오게

  // ③ 오래(2초 이상) 풀려 있으면 "쉬는 중" 안내 — 관대형: 타이머는 리셋 없이 그대로 기다려 줌
  if (mode === "hold" && holdTime > 0 && releaseTime >= PAUSE_NOTICE_SEC) { // 버티다가 힘이 풀린 지 2초가 넘었다면
    drawFitText(ctx, "⏸ 잠깐 쉬는 중", msgY, 32, "#b3541e", w, true);        // 큰 안내(주황 갈색)
    drawFitText(ctx, "다시 꽉 다물면 이어져요", msgY + 36, 24, "#b3541e", w, false); // 작은 보조 안내
  }

  // ④ 세트 성공 축하 문구(3초 동안 = 쉬는 시간)
  if (mode === "setDone") {                        // 세트 성공 축하 중이라면
    drawFitText(ctx, (tugSet + 1) + "세트 성공! 🎉", msgY, 42, "#e67e22", w, true); // 아주 큰 축하(밝은 주황)
    drawFitText(ctx, "잠깐 쉬세요~", msgY + 38, 26, "#8a5a2b", w, true);            // 쉬는 시간 안내
    drawFitText(ctx, "씨름 선수가 한 명 더 왔어요!", msgY + 68, 24, "#8a5a2b", w, false); // 새 선수 소개
  }

  // ⑤ 승리! 축하 문구(선수들이 끌려오고 폭죽이 터지는 동안)
  if (mode === "victory") {                        // 승리 상태라면
    drawFitText(ctx, "🎉 우리가 이겼어요!", msgY, 44, "#e67e22", w, true);      // 아주 큰 축하(밝은 주황)
    drawFitText(ctx, "씨름 선수들이 끌려와요~ 참 잘했어요! 👏", msgY + 40, 24, "#8a5a2b", w, false); // 보조 문구
  }

  // ⑥ 맨 아래: 하는 방법 안내 (버티는 중에만 — 축하·완료 때는 쉬는 시간이라 숨김)
  if (mode === "hold") {                           // 버티기 장면일 때만
    drawFitText(ctx, "입술을 꽉 다물고 5초 동안 버텨 보세요", h - 28, 24, "#7a6a4f", w, false); // 연한 갈색 안내
  }
}

// ── 만국기 한 줄 그리기: 줄(살짝 늘어짐) + 색색 삼각형 깃발 ──
function drawBunting(ctx, x0, y0, x1, sag) {       // x0~x1 사이, y0 높이, sag = 늘어지는 정도
  ctx.strokeStyle = "rgba(120,90,60,0.7)";         // 줄 색(갈색)
  ctx.lineWidth = 2;                               // 줄 두께
  ctx.beginPath();                                 // 그리기 시작
  ctx.moveTo(x0, y0);                              // 왼쪽 끝에서 출발
  ctx.quadraticCurveTo((x0 + x1) / 2, y0 + sag, x1, y0); // 가운데가 늘어진 곡선
  ctx.stroke();                                    // 줄 긋기

  for (let i = 0; i < 12; i++) {                   // 깃발 12개를
    const t = (i + 0.5) / 12;                      // 줄 위의 위치(0~1)
    // 곡선 위의 점 좌표 계산(2차 베지어 공식)
    const bx = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * ((x0 + x1) / 2) + t * t * x1; // 가로
    const by = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * (y0 + sag) + t * t * y0;      // 세로
    ctx.fillStyle = FLAG_COLORS[i % FLAG_COLORS.length]; // 색을 돌아가며 선택
    ctx.beginPath();                               // 삼각형 깃발 그리기
    ctx.moveTo(bx - 9, by);                        // 왼쪽 위
    ctx.lineTo(bx + 9, by);                        // 오른쪽 위
    ctx.lineTo(bx, by + 16);                       // 아래 꼭짓점
    ctx.closePath();                               // 삼각형 닫기
    ctx.fill();                                    // 칠하기
  }
}
