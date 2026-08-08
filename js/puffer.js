// ═══════════════════════════════════════════════
// puffer.js — 스테이지 4: 복어 로켓 (볼 부풀리기)의 "바닷속"을 담당하는 파일
// 지금 단계(스펙 1~6단계 완성): 모으기(유지 시간) → 풀면 발사(거리 = 유지 시간 비례) → 스크롤 코스를 지나 보물상자 골인
//   → ★상자 옆 모래로 스르르 내려앉아 폴짝폴짝 + 폭죽 축하(다듬기 B, 2026-08-08)
// ═══════════════════════════════════════════════

// ── 시합 규칙 수치 (테스트 후 조정 가능) ──
const HOLD_CAP_SEC = 3.5;       // 모으기(유지) 상한(초) — 이 이상 참아도 거리는 같음(스펙 §6 "3~4초" — 무한정 참게 하지 않기, 안전)
const LAUNCH_MIN = 0.14;        // 최소 발사 거리(코스 전체의 비율) — 살짝만 모아도 이만큼은 감(실패 없음 원칙)
const LAUNCH_BONUS = 0.11;      // 꽉 채워(3.5초) 모으면 더해지는 보너스 거리 — 최대 0.25 = 잘하면 4번에 골인(스펙 §6)
const LAUNCH_SEC = 1.1;         // 쓩~ 하고 미끄러져 가는 데 걸리는 시간(초) — 코스가 길어져 나는 맛이 나게 살짝 늘림(0.9→1.1)
const COURSE_SCREENS = 3.2;     // ★ 코스 전체 길이 = 화면 가로의 3.2배(사용자 요청: 더 멀리 나는 느낌 + 보물상자는 코스 약 80%부터 화면에 등장)
const FISH_R = 40;              // 복어 몸통 반지름(px) — 34에서 "조금만 더 키워달라" 사용자 요청으로 상향(2026-07-25)
const DEBOUNCE_SEC = 0.5;       // 발사 직후 다시 모으기를 막는 시간(초) — 연속 오발사 방지(스펙 §6)
const VICTORY_CLEAR_SEC = 3.0;  // 골인 축하(폭죽)가 시작된 뒤 완료 카드가 나오기까지(초) — 다른 스테이지와 같은 톤
const LAND_SEC = 0.9;           // ★골인한 복어가 보물상자 옆 모래로 스르르 내려앉는 데 걸리는 시간(초) — 다듬기 B(2026-08-08)

// 폭죽 불꽃 색깔 후보(스테이지1~3 폭죽과 같은 톤 — 터질 때마다 무작위로 골라 씀)
const FW_COLORS = ["#ff6b6b", "#ffd93d", "#6bcb77", "#4d96ff", "#ff9f43", "#f368e0"];

// ── 바닷속·시합 상태(한 판 동안의 기억) ──
let elapsed = 0;                // 게임 시작 뒤 흐른 전체 시간(초) — 물거품·복어 잔동작용
let fishX = 0;                  // 복어의 코스 위치(0 = 출발, 1 = 코스 끝) — 화면 왼쪽→오른쪽
let fishFrom = 0;               // 이번 발사의 출발 위치(부드러운 이동용)
let fishTo = 0;                 // 이번 발사의 도착 위치
let glideT = -1;                // 발사 이동이 시작된 뒤 흐른 시간(-1 = 이동 중 아님)
let holdTime = 0;               // 지금 모으고 있는(부풀린 채 버틴) 시간(초)
let debounce = 0;               // 발사 후 남은 "다시 모으기 금지" 시간(초)
let puffing = false;            // 이번 프레임에 부풀리는 중인가(복어를 빵빵하게 그릴 때 참고)
let launches = 0;               // 발사 횟수(기록용 — 재활 반복량)
let totalHold = 0;              // 모은 시간의 합계(초, 기록용)
let launchMsgT = 0;             // "쓩~!" 문구가 남아 있는 시간(초)
let mode = "swim";              // 장면: "swim"(모으고 발사하며 전진) / "victory"(골인! — 상자 열림+폭죽)
let modeTime = 0;               // 지금 장면이 시작된 뒤 흐른 시간(초)
let fwQueue = [];               // 터지기를 기다리는 폭죽 예약 목록(시간이 되면 팡!)
let fwParts = [];               // 이미 터져서 흩어지는 중인 불꽃 조각들
let lastW = 640;                // 최근 캔버스 가로 크기(골인 순간 폭죽 위치 계산용 — drawPufferBg가 매 프레임 갱신)
let lastH = 480;                // 최근 캔버스 세로 크기

// ── 한 판 초기화(게임 시작 때 main.js가 호출) ──
export function resetPuffer() {
  elapsed = 0;                  // 시간 0부터
  fishX = 0; fishFrom = 0; fishTo = 0; // 복어는 출발점부터
  glideT = -1;                  // 이동 중 아님
  holdTime = 0;                 // 모은 시간 0부터
  debounce = 0;                 // 금지 시간도 없음
  puffing = false;              // 부풀리는 중 아님
  launches = 0;                 // 발사 횟수 0부터
  totalHold = 0;                // 모은 시간 기록도 0부터
  launchMsgT = 0;               // "쓩~!" 문구 없음
  mode = "swim";                // 헤엄치는 장면부터
  modeTime = 0;                 // 장면 시간 0부터
  fwQueue = [];                 // 대기 중 폭죽 비우기
  fwParts = [];                 // 흩어지던 불꽃 비우기
}

// ── 매 프레임 갱신: 배경용 (dt = 지난 프레임 이후 시간(초)) ──
export function updatePuffer(dt) {
  elapsed += dt;                // 전체 시간 누적(물거품·복어 흔들림에 씀)
}

// ── 매 프레임 갱신: 시합용 (dt = "실제" 시간(초), isPuffing = 지금 부풀리는 중인가) — 게임 화면에서만 호출됨 ──
export function updatePufferGame(dt, isPuffing) {
  puffing = isPuffing;                          // 그림 그릴 때 쓰도록 기억해 둠
  if (launchMsgT > 0) launchMsgT -= dt;         // "쓩~!" 문구 시간 줄이기
  if (debounce > 0) debounce -= dt;             // 발사 직후 금지 시간 줄이기

  if (mode === "victory") {                     // ── 골인! 장면이라면(상자 열림 + 폭죽) ──
    modeTime += dt;                             // 연출 시간 누적
    for (const q of fwQueue) {                  // 대기 중인 폭죽을 하나씩
      q.delay -= dt;                            // 남은 대기 시간 줄이기
      if (q.delay <= 0) burstFirework(q.x, q.y); // 시간이 됐으면 팡!
    }
    fwQueue = fwQueue.filter((q) => q.delay > 0); // 이미 터진 예약은 목록에서 제거
    for (const p of fwParts) {                  // 흩어지는 불꽃 조각들 움직이기
      p.x += p.vx * dt;                         // 가로로 이동
      p.y += p.vy * dt;                         // 세로로 이동
      p.vy += 230 * dt;                         // 중력: 점점 아래로 처지며 떨어짐
      p.t += dt;                                // 나이 먹기
    }
    fwParts = fwParts.filter((p) => p.t < p.life); // 수명이 다한 조각은 제거
    return;                                     // 골인 뒤에는 모으기·발사 없음
  }

  if (glideT >= 0) {                            // ── 쓩~ 미끄러져 가는 중이라면 ──
    glideT += dt;                               // 이동 시간 누적
    const p = Math.min(1, glideT / LAUNCH_SEC); // 이동 진행률(0~1)
    const ease = p * p * (3 - 2 * p);           // 부드러운 곡선(천천히 출발해 스르르 멈춤)
    fishX = fishFrom + (fishTo - fishFrom) * ease; // 출발→도착 사이를 곡선으로 이동
    if (p >= 1) {                               // 도착했으면
      glideT = -1;                              // 이동 끝
      if (fishX >= 0.999) {                     // 코스 끝(보물상자 앞)에 닿았다면 = 골인!
        mode = "victory";                       // 골인 장면으로!
        modeTime = 0;                           // 연출 시간 0부터
        for (let i = 0; i < 7; i++) {           // 폭죽 7발 예약(스테이지1~3과 같은 톤)
          fwQueue.push({
            delay: 0.3 + i * 0.45,              // 0.45초 간격으로
            x: (0.2 + Math.random() * 0.6) * lastW,   // 터질 가로 위치(화면 가운데 60% 안 무작위)
            y: (0.12 + Math.random() * 0.35) * lastH, // 터질 세로 위치(화면 위쪽 무작위)
          });
        }
      }
    }
    return;                                     // 이동하는 짧은 동안엔 모으기 판정 안 함
  }

  if (isPuffing && debounce <= 0) {             // ── 부풀린 채 버티는 중이라면 ──
    holdTime = Math.min(HOLD_CAP_SEC, holdTime + dt); // 모으는 시간 누적(상한 3.5초 — 안전)
  } else if (holdTime > 0.1 && !isPuffing) {    // ── 모았다가 풀었다 = 발사! (0.1초 미만은 떨림으로 보고 무시) ──
    const ratio = holdTime / HOLD_CAP_SEC;      // 얼마나 채워서 모았나(0~1)
    const dist = LAUNCH_MIN + LAUNCH_BONUS * ratio; // 발사 거리 = 기본 + 모은 만큼 보너스(오래 모을수록 멀리!)
    totalHold += holdTime;                      // 기록용: 모은 시간 합산
    launches += 1;                              // 기록용: 발사 횟수 +1
    fishFrom = fishX;                           // 여기서 출발해서
    fishTo = Math.min(1, fishX + dist);         // 거리만큼 앞으로(코스 끝을 넘진 않게)
    glideT = 0;                                 // 쓩~ 이동 시작!
    launchMsgT = 1.0;                           // "쓩~!" 문구 1초 표시
    holdTime = 0;                               // 모은 시간 비우기(다시 모아야 함)
    debounce = DEBOUNCE_SEC;                    // 잠깐 재모으기 금지(오발사 방지)
  }
}

// ── 지금 코스를 얼마나 왔나(0~1) — 필요하면 밖(main.js)에서 읽어갈 수 있게 열어둠(지금은 파일 안에서 fishX를 바로 씀) ──
export function getPufferProgress() {
  return fishX;                                 // 복어의 현재 위치
}

// ── 이번 판 기록 알려주기(완료 카드에 쓸 재활량 데이터) ──
export function getPufferRecord() {
  return { launches: launches, totalHold: totalHold }; // 발사 횟수 + 총 모은 시간(초)
}

// ── 골인 연출(폭죽)이 끝났는가?(완료 카드를 보여줄 때가 됐는가 — main.js가 매 프레임 확인) ──
export function isPufferWon() {
  return mode === "victory" && modeTime >= VICTORY_CLEAR_SEC; // 골인 상태로 3초가 지났으면 참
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

// ── 세계(코스) 좌표 도우미 — 코스는 화면 3.2배 길이, 카메라가 복어를 따라가며 배경이 뒤로 흐름 ──
function worldW(w) {
  return w * COURSE_SCREENS;                        // 코스 전체 길이(px)
}
function chestWorldX(w) {
  return worldW(w) - w * 0.12;                      // 보물상자의 세계 위치(코스 끝 근처)
}
function fishWorldX(w) {
  return w * 0.2 + fishX * (chestWorldX(w) - 60 - w * 0.2); // 복어의 세계 위치: 출발 지점(화면 20%) → 상자 바로 옆까지
}
function cameraX(w) {
  return Math.min(Math.max(fishWorldX(w) - w * 0.38, 0), worldW(w) - w); // 카메라: 복어가 화면 38% 지점에 오게 따라감(코스 양 끝은 안 벗어남)
}

// ── 바닷속 배경 그리기 (매 프레임 호출, w/h = 캔버스 크기) ──
export function drawPufferBg(ctx, w, h) {
  lastW = w;                                        // 최근 캔버스 크기 기억(골인 순간 폭죽 위치 계산에 씀)
  lastH = h;                                        // (매 프레임 갱신되므로 항상 최신)
  const camX = cameraX(w);                          // 지금 카메라 위치(복어가 날면 커짐 → 배경이 뒤로 흐름)

  // ① 바닷물: 위는 밝은 물빛 → 아래로 갈수록 깊은 바다색 그라데이션
  const sea = ctx.createLinearGradient(0, 0, 0, h); // 위→아래로 색이 변하는 붓
  sea.addColorStop(0, "#9adcff");                   // 수면 근처: 밝은 하늘빛 물
  sea.addColorStop(0.55, "#3f8fd9");                // 중간: 파란 바다
  sea.addColorStop(1, "#215f9e");                   // 바닥 근처: 깊은 바다
  ctx.fillStyle = sea;                              // 그 붓으로
  ctx.fillRect(0, 0, w, h);                         // 화면 전체 칠하기

  // ② 모래 바닥(화면 아래쪽 12%)
  const sandY = h * 0.88;                           // 모래가 시작되는 높이
  ctx.fillStyle = "#e8d9a0";                        // 모래색
  ctx.fillRect(0, sandY, w, h - sandY);             // 바닥 칠하기
  ctx.fillStyle = "#d6c488";                        // 조금 진한 모래색
  ctx.fillRect(0, sandY, w, 8);                     // 경계 띠(입체감)

  // ③ 바닥 장식(해초·산호·돌) — 세계 좌표에 심어둬서 복어가 날 때 뒤로 흘러감(나는 느낌 — 사용자 요청)
  const decorCount = Math.ceil(COURSE_SCREENS / 0.28); // 코스 전체에 일정 간격으로 몇 개 심을지
  for (let i = 0; i <= decorCount; i++) {           // 장식을 하나씩
    const wx = i * 0.28 * w + Math.sin(i * 7.3) * w * 0.06; // 세계 위치(일정 간격 + 살짝 들쭉날쭉)
    const sx = wx - camX;                           // 화면 위치 = 세계 위치 − 카메라
    if (sx < -60 || sx > w + 60) continue;          // 화면 밖이면 안 그림(가볍게)
    drawDecor(ctx, i % 3, sx, sandY);               // 종류(0=해초, 1=산호, 2=돌)를 돌아가며 그리기
  }

  // ④ 물거품: 8개가 천천히 떠오르며 살랑살랑 — 카메라의 절반 속도로 뒤로 흘러 깊이감(멀리 있는 물처럼)
  ctx.save();                                       // 그리기 설정 저장
  ctx.strokeStyle = "#ffffff";                      // 거품 테두리는 흰색
  ctx.lineWidth = 2;                                // 가는 테두리
  for (let i = 0; i < 8; i++) {                     // 거품 8개를 하나씩
    const raw = ((i + 0.5) / 8) * w + Math.sin(elapsed * 0.8 + i * 2.1) * 10 - camX * 0.5; // 제자리+살랑살랑, 카메라 절반 속도로 흐름
    const bx = ((raw % w) + w) % w;                 // 화면 밖으로 나가면 반대쪽에서 다시(끊김 없이 순환)
    const by = h - ((elapsed * 24 + i * 137) % (h + 40)) + 20; // 세로: 아래에서 위로 천천히
    ctx.globalAlpha = 0.35;                         // 반투명(배경을 방해하지 않게)
    ctx.beginPath();                                // 그리기 시작
    ctx.arc(bx, by, 5 + (i % 3) * 3, 0, Math.PI * 2); // 크기가 세 가지인 동그란 거품
    ctx.stroke();                                   // 테두리만 긋기(속이 빈 거품)
  }
  ctx.restore();                                    // 설정 되돌리기
}

// ── 바닥 장식 하나 그리기 (kind: 0=해초, 1=산호, 2=돌 / x = 화면 가로, groundY = 모래 시작 높이) ──
function drawDecor(ctx, kind, x, groundY) {
  ctx.save();                                       // 그리기 설정 저장
  if (kind === 0) {                                 // ── 해초: 초록 줄기 3가닥이 하늘하늘 ──
    ctx.strokeStyle = "#3f9e6e";                    // 해초 초록색
    ctx.lineWidth = 5;                              // 줄기 두께
    ctx.lineCap = "round";                          // 끝을 둥글게
    for (let k = -1; k <= 1; k++) {                 // 줄기 3가닥(-1, 0, 1)
      const sway = Math.sin(elapsed * 1.4 + x * 0.05 + k) * 6; // 물결 따라 흔들리는 정도
      ctx.beginPath();                              // 그리기 시작
      ctx.moveTo(x + k * 8, groundY + 4);           // 모래에 박힌 밑동에서
      ctx.quadraticCurveTo(x + k * 8 + sway, groundY - 26, x + k * 10 + sway * 1.6, groundY - 48); // 위로 휘어 올라감
      ctx.stroke();                                 // 줄기 긋기
    }
  } else if (kind === 1) {                          // ── 산호: 분홍 가지 ──
    ctx.strokeStyle = "#e8837f";                    // 산호 분홍색
    ctx.lineWidth = 7;                              // 가지 두께
    ctx.lineCap = "round";                          // 끝을 둥글게
    ctx.beginPath(); ctx.moveTo(x, groundY + 4); ctx.lineTo(x, groundY - 22); ctx.stroke();       // 가운데 기둥
    ctx.beginPath(); ctx.moveTo(x, groundY - 10); ctx.lineTo(x - 12, groundY - 26); ctx.stroke(); // 왼쪽 가지
    ctx.beginPath(); ctx.moveTo(x, groundY - 14); ctx.lineTo(x + 12, groundY - 30); ctx.stroke(); // 오른쪽 가지
  } else {                                          // ── 돌: 회색 둥근 바위 ──
    ctx.fillStyle = "#9aa7b0";                      // 바위 회색
    ctx.beginPath();                                // 그리기 시작
    ctx.ellipse(x, groundY + 2, 18, 10, 0, 0, Math.PI * 2); // 납작한 타원 바위
    ctx.fill();                                     // 칠하기
  }
  ctx.restore();                                    // 설정 되돌리기
}

// ── 시합 장면 그리기: 보물상자 + 복어 + 폭죽 + HUD (hudOn = 글자·게이지도 그릴지 — 완료 카드 뒤에서는 끔) ──
export function drawPufferGame(ctx, w, h, hudOn) {
  const camX = cameraX(w);                          // 카메라 위치(복어를 따라감 — 배경·상자가 뒤로 흐름)
  const groundY = h * 0.88;                         // 모래 바닥 높이 — 보물상자도 복어도 이 선 위에 놓입니다(한 곳에서 정해야 둘이 어긋나지 않음)

  // ① 보물상자(골인 지점, 사용자 확정) — 세계 좌표 코스 끝에 있어서 약 80%를 지나야 화면에 나타남(사용자 요청)
  const chestSx = chestWorldX(w) - camX;            // 상자의 화면 위치
  if (chestSx < w + 80) {                           // 화면(오른쪽 조금 밖 포함)에 들어왔을 때만 그림
    drawChest(ctx, chestSx, groundY, mode === "victory"); // 골인하면 뚜껑이 열리고 금빛이 뿜어짐
  }

  // ② 복어 위치·크기 계산
  const fx = fishWorldX(w) - camX;                  // 복어의 화면 위치(세계 위치 − 카메라. 처음엔 왼쪽, 날면 화면 38% 지점에 고정된 채 배경이 흐름)
  const fill = holdTime / HOLD_CAP_SEC;             // 모은 정도(0~1)
  const scale = 1 + 0.55 * fill;                    // 모을수록 복어가 커짐(최대 1.55배 — "모으는 중" 연출)
  const fr = FISH_R * scale;                        // 지금 그릴 복어의 반지름(내려앉을 높이 계산에도 씀)
  let fy = h * 0.52 + Math.sin(elapsed * 1.6) * 6;  // 세로는 가운데쯤에서 둥실둥실
  if (mode === "victory") {                         // ── ★골인 마무리: 허공에 뜬 채로 끝나지 않고 보물상자 옆 모래로 내려앉음(다듬기 B — 2026-08-08) ──
    const landY = groundY - fr * 0.75;              // 내려앉을 자리 = 몸 아래쪽이 모래에 살짝 묻히는 높이(상자와 나란히 앉은 모습)
    const t = Math.min(1, modeTime / LAND_SEC);     // 내려앉는 진행률(0 = 골인한 순간, 1 = 다 내려앉음)
    const ease = 1 - (1 - t) * (1 - t) * (1 - t);   // 스르르 멈추는 곡선 — 바닥에 쿵 부딪히듯 보이지 않게(도착 순간 속도가 0)
    fy = fy + (landY - fy) * ease;                  // 둥실둥실 떠 있던 자리 → 모래 위로 부드럽게
    if (t >= 1) {                                   // 다 내려앉은 뒤에는
      fy -= Math.abs(Math.sin((modeTime - LAND_SEC) * 5)) * 12; // 그 자리에서 폴짝폴짝 기뻐하기(허공에서 뛰던 18보다 작게 — 바닥을 딛는 느낌)
    }
  }
  drawFish(ctx, fx, fy, fr, fill);                  // 복어 그리기(모은 정도에 따라 가시도 서고 볼도 발개짐)

  // ③ 쓩~ 이동 중이면 뒤로 물거품 꼬리
  if (glideT >= 0) {                                // 발사 이동 중이라면
    ctx.save();                                     // 그리기 설정 저장
    ctx.strokeStyle = "#ffffff";                    // 흰 거품
    for (let i = 1; i <= 5; i++) {                  // 꼬리 거품 5개
      ctx.globalAlpha = 0.5 - i * 0.08;             // 뒤로 갈수록 옅게
      ctx.beginPath();                              // 그리기 시작
      ctx.arc(fx - fr - i * 16, fy + Math.sin(elapsed * 9 + i) * 5, 7 - i, 0, Math.PI * 2); // 복어 뒤에 줄줄이
      ctx.stroke();                                 // 테두리만 긋기
    }
    ctx.restore();                                  // 설정 되돌리기
  }

  // ④ 폭죽 불꽃 조각들(골인 축하 — 완료 카드 뒤에서도 계속 보이게. 스테이지1~3과 같은 톤)
  for (const p of fwParts) {                        // 흩어지는 조각을 하나씩
    ctx.save();                                     // 그리기 설정 저장
    ctx.globalAlpha = Math.max(0, 1 - p.t / p.life); // 수명이 다해갈수록 투명하게
    ctx.fillStyle = p.color;                        // 이 조각의 색
    ctx.beginPath(); ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2); ctx.fill(); // 작은 동그라미 불꽃
    ctx.restore();                                  // 설정 되돌리기
  }

  if (!hudOn) return;                               // 완료 카드 화면에서는 글자·게이지 없이(복어·상자·폭죽만 계속)

  ctx.textAlign = "center";                         // 글자는 가로 가운데 기준
  ctx.strokeStyle = "rgba(255,255,255,0.85)";       // 글자 뒤 흰 테두리(바다 위에서도 잘 보이게)
  ctx.lineWidth = 6;                                // 테두리 두께

  // ⑤ 골인 축하 문구(폭죽이 터지는 동안 — 게이지·안내는 다 끝났으니 숨김)
  if (mode === "victory") {                         // 골인 상태라면
    const msgY = Math.max(h * 0.3, 200);            // 축하 문구 세로 위치(최소 200 = 발사 문구와 같은 기준으로 통일)
    drawFitText(ctx, "🎉 골인! 보물을 찾았어요!", msgY, 44, "#e67e22", w, true);  // 아주 큰 축하(밝은 주황)
    drawFitText(ctx, "참 잘했어요! 👏", msgY + 40, 26, "#1f5e8a", w, true);       // 보조 문구
    return;                                         // 아래 게이지·안내는 그리지 않음
  }

  // ⑥ 위쪽 HUD: 모으기 게이지(유지 시간 = 곧 거리라는 걸 보이게 — 스펙 §3)
  const full = holdTime >= HOLD_CAP_SEC;            // 상한(3.5초)까지 가득 모았는가
  const timeText = full ? "가득 찼어요! 푸~ 하고 풀어 보세요!" // 가득 = 더 참지 말고 풀라는 신호(상한의 목적 = 안전 — 검증 확정)
    : (puffing ? "모으는 중… " + holdTime.toFixed(1) + "초" : "모은 숨: " + holdTime.toFixed(1) + "초"); // 그 외엔 상태에 맞는 문구
  drawFitText(ctx, timeText, 64, 38, full ? "#2e7d32" : "#1f5e8a", w, true); // 가득=진한 연두 / 평소=진한 바다색
  const barW = w * 0.6;                             // 게이지 너비 = 화면의 60%
  const barX = (w - barW) / 2;                      // 가운데 정렬 시작점
  const barY = 84;                                  // 글자 바로 아래
  ctx.fillStyle = "#eaf6ff";                        // 빈 틀: 밝은 물빛(불투명)
  ctx.beginPath(); ctx.roundRect(barX, barY, barW, 26, 13); ctx.fill(); // 둥근 네모 틀
  ctx.strokeStyle = "rgba(30,80,130,0.5)";          // 틀 테두리(연한 바다색)
  ctx.lineWidth = 2; ctx.stroke();                  // 테두리 긋기
  if (fill > 0) {                                   // 조금이라도 모았다면
    ctx.fillStyle = full ? "#7cb342" : (puffing ? "#ffb347" : "#f2d5a8"); // 가득=연두("이제 풀 때!") / 모으는 중=주황 / 잠시 풀림=옅은 색
    ctx.beginPath(); ctx.roundRect(barX, barY, barW * fill, 26, 13); ctx.fill(); // 모은 만큼 채우기
  }
  ctx.strokeStyle = "rgba(255,255,255,0.85)";       // 글자용 테두리 원래대로
  ctx.lineWidth = 6;                                // 두께도 원래대로

  // ⑥-2 게이지 아래: 골인까지 남은 거리(노인 친화 — "얼마 남았나" 명확히, 스펙 §3)
  drawFitText(ctx, "🎁 골인까지 " + Math.ceil((1 - fishX) * 100) + "% 남았어요", 138, 22, "#1f5e8a", w, false); // 올림 사용 — 반올림이면 골인 직전에 "0% 남았어요"로 보일 수 있어서(검증 확정)

  // ⑦ "쓩~!" 발사 문구(발사 직후 1초)
  if (launchMsgT > 0) {                             // 발사 문구가 남아 있으면
    drawFitText(ctx, "쓩~! 💨", Math.max(h * 0.3, 200), 46, "#e67e22", w, true); // 큰 주황 글자(최소 200 = 낮은 창에서도 위 HUD·남은 거리 줄 아래로 — 검증 확정)
  }

  // ⑧ 맨 아래: 하는 방법 안내
  drawFitText(ctx, "볼을 빵빵 부풀렸다가 풀면 복어가 쓩~ 날아가요", h - 28, 24, "#1f5e8a", w, false); // 진한 바다색(밝은 모래 위라 어두운 글자 + 흰 테두리 — 검증 확정)
}

// ── 보물상자 그리기 (cx = 가운데, groundY = 모래 바닥 높이, open = 골인해서 열렸는가) ──
function drawChest(ctx, cx, groundY, open) {
  ctx.save();                                       // 그리기 설정 저장
  const bw = 64, bh = 40;                           // 상자 몸통 크기
  const bx = cx - bw / 2, by = groundY - bh;        // 상자 몸통의 왼쪽 위(모래 위에 놓이게)

  if (open) {                                       // 골인! 열린 상자에서 금빛이 뿜어져 나옴
    const glow = ctx.createRadialGradient(cx, by, 4, cx, by, 80); // 가운데는 진하고 밖은 옅은 빛
    glow.addColorStop(0, "rgba(255,230,120,0.85)"); // 안쪽: 진한 금빛
    glow.addColorStop(1, "rgba(255,230,120,0)");    // 바깥: 서서히 사라짐
    ctx.fillStyle = glow;                           // 그 빛으로
    ctx.beginPath(); ctx.arc(cx, by, 80, 0, Math.PI * 2); ctx.fill(); // 둥근 빛무리
  }

  ctx.fillStyle = "#8a5a2b";                        // 상자 몸통(갈색 나무)
  ctx.fillRect(bx, by, bw, bh);                     // 네모 몸통
  ctx.fillStyle = "#6f4620";                        // 뚜껑(진한 갈색)
  if (open) {                                       // 열린 뚜껑: 뒤로 젖혀진 납작한 모습
    ctx.fillRect(bx - 4, by - 26, bw + 8, 12);      // 젖혀진 뚜껑 판
    ctx.fillStyle = "#ffd54a";                      // 금화 무더기
    ctx.beginPath(); ctx.ellipse(cx, by, bw * 0.4, 9, 0, 0, Math.PI * 2); ctx.fill(); // 상자 위로 봉긋한 금화
  } else {                                          // 닫힌 뚜껑: 몸통 위 둥근 지붕
    ctx.beginPath();                                // 그리기 시작
    ctx.moveTo(bx - 2, by);                         // 왼쪽 끝에서
    ctx.quadraticCurveTo(cx, by - 24, bx + bw + 2, by); // 가운데가 봉긋한 곡선으로 오른쪽 끝까지
    ctx.closePath(); ctx.fill();                    // 닫아서 칠하기
  }
  ctx.fillStyle = "#ffd54a";                        // 금색 장식
  ctx.fillRect(cx - 4, by, 8, bh);                  // 세로 금띠
  ctx.fillRect(cx - 6, by + 10, 12, 12);            // 자물쇠 판
  ctx.restore();                                    // 설정 되돌리기
}

// ── 복어 한 마리 그리기 (x·y = 몸통 중심, r = 몸통 반지름, fill = 모은 정도 0~1) ──
function drawFish(ctx, x, y, r, fill) {
  ctx.save();                                       // 그리기 설정 저장

  // 가시: 모을수록 밖으로 쭉 서는 뾰족뾰족(복어답게!)
  if (fill > 0.04) {                                // 조금이라도 모았으면
    ctx.fillStyle = "#e8933a";                      // 진한 주황 가시
    for (let i = 0; i < 12; i++) {                  // 가시 12개를 몸 둘레에
      const ang = (Math.PI * 2 * i) / 12 + 0.26;    // 고르게 돌아가며(꼬리 쪽 살짝 비켜)
      const len = r * 0.28 * fill;                  // 모을수록 길어지는 가시
      const bx = x + Math.cos(ang) * r, by = y + Math.sin(ang) * r;             // 가시 밑동(몸 표면)
      const tx = x + Math.cos(ang) * (r + len), ty = y + Math.sin(ang) * (r + len); // 가시 끝
      ctx.beginPath();                              // 삼각형 가시 하나
      ctx.moveTo(bx + Math.sin(ang) * 4, by - Math.cos(ang) * 4); // 밑동 한쪽
      ctx.lineTo(bx - Math.sin(ang) * 4, by + Math.cos(ang) * 4); // 밑동 반대쪽
      ctx.lineTo(tx, ty);                           // 뾰족한 끝
      ctx.closePath(); ctx.fill();                  // 칠하기
    }
  }

  // 꼬리: 왼쪽(뒤)에 붙은 삼각형 — 헤엄치듯 살랑살랑
  const wag = Math.sin(elapsed * 6) * r * 0.16;     // 꼬리 흔들림
  ctx.fillStyle = "#ffb347";                        // 몸통과 같은 주황
  ctx.beginPath();                                  // 꼬리 삼각형
  ctx.moveTo(x - r * 0.9, y);                       // 몸통 뒤쪽에서 시작
  ctx.lineTo(x - r * 1.5, y - r * 0.5 + wag);       // 꼬리 위 끝(흔들림)
  ctx.lineTo(x - r * 1.5, y + r * 0.5 + wag);       // 꼬리 아래 끝
  ctx.closePath(); ctx.fill();                      // 칠하기

  // 몸통: 큰 주황 원 + 아래쪽 흰 배
  ctx.fillStyle = "#ffb347";                        // 복어 몸통색(주황)
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); // 동그란 몸
  ctx.fillStyle = "#fff4dd";                        // 배 색(크림색)
  ctx.beginPath(); ctx.arc(x, y + r * 0.35, r * 0.72, 0, Math.PI); ctx.fill(); // 아래 반원 배

  // 등지느러미: 위쪽 작은 삼각형
  ctx.fillStyle = "#e8933a";                        // 진한 주황
  ctx.beginPath();                                  // 지느러미 삼각형
  ctx.moveTo(x - r * 0.1, y - r * 0.95);            // 등에서 시작
  ctx.lineTo(x + r * 0.25, y - r * 1.35);           // 위로 뾰족
  ctx.lineTo(x + r * 0.45, y - r * 0.85);           // 등으로 복귀
  ctx.closePath(); ctx.fill();                      // 칠하기

  // 눈: 오른쪽(가는 방향)에 크고 또렷하게
  ctx.fillStyle = "#fff";                           // 흰자
  ctx.beginPath(); ctx.arc(x + r * 0.45, y - r * 0.25, r * 0.22, 0, Math.PI * 2); ctx.fill(); // 흰 동그라미
  ctx.fillStyle = "#333";                           // 눈동자
  ctx.beginPath(); ctx.arc(x + r * 0.5, y - r * 0.25, r * 0.11, 0, Math.PI * 2); ctx.fill(); // 까만 점

  // 입: 오른쪽 끝에 뽀뽀하듯 내민 작은 입(볼 부풀리기 동작과 연결되는 모양)
  ctx.fillStyle = "#e07a5f";                        // 입술색
  ctx.beginPath(); ctx.arc(x + r * 0.95, y + r * 0.08, r * 0.14, 0, Math.PI * 2); ctx.fill(); // 동그란 입

  // 볼터치: 모을수록 발개지는 볼(내 볼과 동기화되는 느낌)
  ctx.save();                                       // 투명도 설정 저장
  ctx.globalAlpha = 0.35 + 0.45 * fill;             // 모을수록 진하게
  ctx.fillStyle = "#ff8a80";                        // 분홍 볼
  ctx.beginPath(); ctx.arc(x + r * 0.35, y + r * 0.22, r * 0.2, 0, Math.PI * 2); ctx.fill(); // 볼 동그라미
  ctx.restore();                                    // 투명도 복원

  ctx.restore();                                    // 그리기 설정 복원
}

// ── 가운데 정렬 글자를 "화면 폭에 맞는 크기로" 그려주는 도우미(좁은 화면에서 잘리지 않게 — tug.js와 같은 방식) ──
function drawFitText(ctx, text, y, px, color, w, bold) { // y=세로 위치, px=기본 글자 크기, color=글자색, w=화면 폭, bold=굵게 여부
  let size = px;                                    // 기본 글자 크기에서 시작
  ctx.font = (bold ? "bold " : "") + size + "px 'Malgun Gothic', sans-serif"; // 일단 기본 크기로 설정
  const tw = ctx.measureText(text).width;           // 이 글자의 실제 폭 재기
  if (tw > w - 24) {                                // 화면 폭(여유 24px 제외)보다 넓으면
    size = Math.floor(size * (w - 24) / tw);        // 폭에 딱 맞게 글자 크기 줄이기
    ctx.font = (bold ? "bold " : "") + size + "px 'Malgun Gothic', sans-serif"; // 줄인 크기로 다시 설정
  }
  ctx.strokeText(text, w / 2, y);                   // 흰 테두리 먼저
  ctx.fillStyle = color;                            // 글자색 정하기
  ctx.fillText(text, w / 2, y);                     // 본 글자
}
