// ═══════════════════════════════════════════════
// stairs.js — 무한계단 미니게임의 "세계"를 담당하는 파일
// (하늘·구름·풀숲·계단·토끼를 그리고, 부드럽게 움직이게 함)
// main.js가 "한 칸 올라!"(stepUp)를 알려주면 여기서 움직여서 그립니다.
// ═══════════════════════════════════════════════

// ── 게임 세계의 크기 기준(튜닝 포인트) ──
const STEP_H = 90;      // 계단 한 칸의 세로 간격(픽셀). 크면 성큼성큼 오르는 느낌
const STEP_W = 170;     // 계단 한 칸의 가로 폭
const STEP_T = 26;      // 계단 한 칸의 두께
const HOP_TIME = 0.35;  // 깡총 한 번 뛰는 데 걸리는 시간(초)
export const MOON_STEP = 20; // ★ 목표: 20칸 위에 달이 있음(도착 = 스테이지 완료)
const MOON_R = 78;      // 달의 반지름(픽셀)

// ── 게임 상태(지금 상황을 기억하는 변수들) ──
let steps = 0;          // 지금까지 오른 칸 수
let camY = 0;           // 카메라가 보고 있는 높이(토끼를 느긋하게 따라감)
let charYVis = 0;       // 토끼의 "화면상 실제" 높이(목표를 향해 부드럽게 이동 중인 값)
let hopT = 1;           // 깡총 뛰기 진행도(0=방금 시작, 1=끝). 1이면 안 뛰는 중
let clouds = [];        // 구름 목록(각각 위치·크기·속도를 가짐)
let pops = [];          // 떠오르는 칭찬 글자 효과 목록(예: "크게 벌렸다! +2칸")
let fwQueue = [];       // 터지기를 기다리는 폭죽 예약 목록(시간이 되면 팡!)
let fwParts = [];       // 이미 터져서 흩어지는 중인 불꽃 조각들

// 폭죽 불꽃 색깔 후보(터질 때마다 무작위로 골라 씀)
const FW_COLORS = ["#ff6b6b", "#ffd93d", "#6bcb77", "#4d96ff", "#ff9f43", "#f368e0"];

// ── 배경 변화: 높이에 따라 하늘 색이 바뀜 (낮 → 노을 → 밤) ──
// 색은 [빨강, 초록, 파랑] 숫자 3개로 적음(0~255). 두 단계 사이를 부드럽게 섞기 위해서.
const SKY_PHASES = [
  { top: [93, 178, 232], bot: [216, 239, 253] },  // 0칸 근처: 푸른 낮 하늘
  { top: [122, 110, 197], bot: [255, 195, 150] }, // 중간(10칸 근처): 보랏빛 노을
  { top: [22, 32, 74],   bot: [64, 78, 140] },    // 꼭대기(20칸): 깊은 밤하늘
];

// 두 색(RGB 배열) 사이를 k(0~1)만큼 섞어서 "rgb(...)" 글자로 돌려줌
function mixColor(a, b, k) {
  const r = Math.round(a[0] + (b[0] - a[0]) * k); // 빨강 성분 섞기
  const g = Math.round(a[1] + (b[1] - a[1]) * k); // 초록 성분 섞기
  const bl = Math.round(a[2] + (b[2] - a[2]) * k); // 파랑 성분 섞기
  return "rgb(" + r + "," + g + "," + bl + ")";   // 캔버스가 알아듣는 색 표기로
}

// 진행도 t(0=바닥, 1=꼭대기)에 맞는 색 고르기: 앞 절반은 낮→노을, 뒤 절반은 노을→밤
function skyColor(which, t) {                      // which = "top"(하늘 위쪽) 또는 "bot"(아래쪽)
  if (t < 0.5) return mixColor(SKY_PHASES[0][which], SKY_PHASES[1][which], t * 2);       // 낮 → 노을
  return mixColor(SKY_PHASES[1][which], SKY_PHASES[2][which], (t - 0.5) * 2);            // 노을 → 밤
}

// ── 별: 밤이 가까워지면 나타나서 반짝임 ──
let stars = [];         // 별 목록(위치·크기·반짝임 박자)
let elapsed = 0;        // 게임이 시작된 뒤 흐른 시간(별 반짝임 계산용)
for (let i = 0; i < 42; i++) {                     // 별 42개를 미리 만들어 둠
  stars.push({
    x: Math.random(),                              // 가로 위치(0~1 비율)
    y: Math.random() * 0.75,                       // 세로 위치(화면 위쪽 3/4 안)
    r: 1 + Math.random() * 1.7,                    // 별 크기(1~2.7픽셀, 제각각)
    ph: Math.random() * Math.PI * 2,               // 반짝임 박자(제각각 어긋나게)
  });
}

// ── 구름 준비: 하늘 여기저기에 구름을 흩어 놓기 ──
function makeClouds() {
  clouds = [];                                     // 목록 비우기
  for (let i = 0; i < 14; i++) {                   // 구름 14개 만들기
    clouds.push({
      x: Math.random(),                            // 가로 위치(0~1 비율, 나중에 화면 폭을 곱함)
      y: i * STEP_H * 2.0 + Math.random() * 150,   // 세로 위치(높이 올라가도 계속 나오게 골고루)
      s: 0.6 + Math.random() * 0.9,                // 크기 배율(0.6~1.5배, 제각각)
      v: 6 + Math.random() * 12,                   // 옆으로 흘러가는 속도(초당 픽셀)
    });
  }
}
makeClouds();                                      // 파일이 처음 읽힐 때 한 번 실행

// ── 한 칸 오르기! (main.js가 입 벌리기 1회 완성 시 호출) ──
export function stepUp(n = 1) {                    // n = 오를 칸 수(1칸 = 보통 / 2칸 = 크게 벌림 보상)
  steps = Math.min(steps + n, MOON_STEP);          // 오른 칸 수 늘리기(달보다 위로는 못 감 — 19칸에서 +2여도 20에 멈춤)
  hopT = 0;                                        // 깡총 뛰기 애니메이션 처음부터 시작!
  if (n >= 2 && steps < MOON_STEP) {               // 2칸 점프(크게 벌림)라면 — 단 도착 순간엔 달 연출에 양보
    pops.push({ text: "크게 벌렸다! +2칸", t: 0 }); // 칭찬 글자를 띄우기 목록에 추가(t=진행도 0부터)
  }
}

// ── 처음부터 다시(다시 하기 버튼용): 세계를 시작 상태로 되돌림 ──
export function resetStairs() {
  steps = 0;                                       // 오른 칸 수 0으로
  camY = 0;                                        // 카메라도 맨 아래로
  charYVis = 0;                                    // 토끼 위치도 맨 아래로
  hopT = 1;                                        // 점프 중 아님
  pops = [];                                       // 칭찬 글자 효과 비우기
  fwQueue = [];                                    // 대기 중 폭죽 비우기
  fwParts = [];                                    // 흩어지던 불꽃 비우기
}

// ── 폭죽 쏘기! (달 도착 축하 — main.js가 호출. w/h = 캔버스 크기) ──
export function startFireworks(w, h) {
  for (let i = 0; i < 7; i++) {                    // 폭죽 7발을
    fwQueue.push({
      delay: i * 0.45,                             // 0.45초 간격으로 차례차례 터지게 예약
      x: (0.2 + Math.random() * 0.6) * w,          // 터질 가로 위치(화면 가운데 60% 안 무작위)
      y: (0.12 + Math.random() * 0.35) * h,        // 터질 세로 위치(화면 위쪽 무작위)
    });
  }
}

// ── 지금까지 오른 칸 수 알려주기(화면 표시·기록용) ──
export function getSteps() {
  return steps;                                    // 현재 칸 수를 돌려줌
}

// ── 매 프레임 움직임 갱신 (dt = 지난 프레임 이후 흐른 시간, 초) ──
export function updateStairs(dt) {
  elapsed += dt;                                   // 흐른 시간 누적(별 반짝임에 씀)
  const targetY = steps * STEP_H;                  // 토끼가 도착해야 할 높이 = 칸 수 × 칸 간격
  charYVis += (targetY - charYVis) * Math.min(1, dt * 10); // 목표를 향해 부드럽게 이동(가까울수록 천천히)
  camY += (charYVis - camY) * Math.min(1, dt * 6);         // 카메라는 토끼보다 한 박자 늦게 따라감(자연스러움)
  if (hopT < 1) hopT = Math.min(1, hopT + dt / HOP_TIME);  // 깡총 뛰기 진행도 올리기(최대 1)
  for (const c of clouds) {                        // 모든 구름을 하나씩
    c.x += (c.v * dt) / 2000;                      // 아주 조금씩 오른쪽으로 흘려보냄
    if (c.x > 1.2) c.x = -0.2;                     // 화면 밖으로 다 나가면 왼쪽 밖에서 다시 등장
  }
  for (const p of pops) p.t += dt / 1.1;           // 칭찬 글자 효과 진행(1.1초 동안 떠오름)
  pops = pops.filter((p) => p.t < 1);              // 다 떠오른(진행도 1 이상) 글자는 목록에서 제거

  // 폭죽: 예약 시간이 된 것을 "팡" 터뜨리기
  for (const q of fwQueue) {                       // 대기 중인 폭죽을 하나씩
    q.delay -= dt;                                 // 남은 대기 시간 줄이기
    if (q.delay <= 0) {                            // 시간이 됐으면 터뜨리기!
      const color = FW_COLORS[Math.floor(Math.random() * FW_COLORS.length)]; // 색 하나 무작위 선택
      for (let k = 0; k < 36; k++) {               // 불꽃 조각 36개를
        const ang = (Math.PI * 2 * k) / 36 + Math.random() * 0.2; // 사방(360도)으로 고르게 + 약간 흔들림
        const spd = 130 + Math.random() * 150;     // 퍼지는 속도(제각각)
        fwParts.push({
          x: q.x, y: q.y,                          // 터진 자리에서 시작
          vx: Math.cos(ang) * spd,                 // 가로 속도(각도 방향)
          vy: Math.sin(ang) * spd,                 // 세로 속도(각도 방향)
          color,                                   // 이 폭죽의 색
          t: 0,                                    // 지난 시간 0부터
          life: 1.1 + Math.random() * 0.5,         // 수명(1.1~1.6초, 제각각 사라짐)
        });
      }
    }
  }
  fwQueue = fwQueue.filter((q) => q.delay > 0);    // 이미 터진 예약은 목록에서 제거

  // 폭죽: 흩어지는 불꽃 조각들 움직이기
  for (const p of fwParts) {
    p.x += p.vx * dt;                              // 가로로 이동
    p.y += p.vy * dt;                              // 세로로 이동
    p.vy += 230 * dt;                              // 중력: 점점 아래로 처지며 떨어짐
    p.t += dt;                                     // 나이 먹기
  }
  fwParts = fwParts.filter((p) => p.t < p.life);   // 수명이 다한 조각은 제거
}

// ── 세계 좌표(높이) → 화면 좌표(y픽셀) 변환 ──
// 세계에서는 "위로 갈수록 값이 큼", 화면에서는 "위로 갈수록 y가 작음"이라 뒤집어 줌
function toScreenY(worldY, h) {
  const horizon = h * 0.62;                        // 토끼가 서 있는 기준 화면 높이(위에서 62% 지점)
  return horizon + (camY - worldY);                // 카메라가 본 상대 위치로 바꿔서 돌려줌
}

// ── 구름 한 덩이 그리기(흰 원 3개를 겹쳐서) ──
function drawCloud(ctx, x, y, s, alpha) {          // alpha = 구름의 진하기(밤에는 옅어짐)
  ctx.fillStyle = "rgba(255,255,255," + alpha + ")"; // 진하기를 반영한 흰색
  ctx.beginPath();                                 // 그리기 시작
  ctx.arc(x,          y,      26 * s, 0, Math.PI * 2); // 가운데 원
  ctx.arc(x - 30 * s, y + 8*s, 18 * s, 0, Math.PI * 2); // 왼쪽 작은 원
  ctx.arc(x + 30 * s, y + 8*s, 20 * s, 0, Math.PI * 2); // 오른쪽 작은 원
  ctx.fill();                                      // 칠하기
}

// ── 토끼 그리기 (x = 가로 중심, footY = 발이 닿는 화면 높이) ──
function drawRabbit(ctx, x, footY) {
  ctx.save();                                      // 지금까지의 그리기 설정 저장(끝나고 되돌리려고)

  // 귀 2개 (몸보다 먼저 그려서 뒤에 깔리게)
  ctx.fillStyle = "#ffffff";                       // 귀 바깥: 흰색
  ctx.beginPath(); ctx.ellipse(x - 12, footY - 78, 8, 24, -0.12, 0, Math.PI * 2); ctx.fill(); // 왼쪽 귀
  ctx.beginPath(); ctx.ellipse(x + 12, footY - 78, 8, 24,  0.12, 0, Math.PI * 2); ctx.fill(); // 오른쪽 귀
  ctx.fillStyle = "#ffc9d4";                       // 귀 안쪽: 분홍색
  ctx.beginPath(); ctx.ellipse(x - 12, footY - 76, 4, 16, -0.12, 0, Math.PI * 2); ctx.fill(); // 왼쪽 귀 속
  ctx.beginPath(); ctx.ellipse(x + 12, footY - 76, 4, 16,  0.12, 0, Math.PI * 2); ctx.fill(); // 오른쪽 귀 속

  // 몸통(아래)과 머리(위)
  ctx.fillStyle = "#ffffff";                       // 몸: 흰색
  ctx.beginPath(); ctx.ellipse(x, footY - 20, 22, 20, 0, 0, Math.PI * 2); ctx.fill(); // 둥근 몸통
  ctx.beginPath(); ctx.arc(x, footY - 48, 19, 0, Math.PI * 2); ctx.fill();            // 둥근 머리

  // 얼굴(눈·볼·코·입)
  ctx.fillStyle = "#3a3a3a";                       // 눈: 진회색
  ctx.beginPath(); ctx.arc(x - 7, footY - 51, 2.6, 0, Math.PI * 2); ctx.fill();       // 왼쪽 눈
  ctx.beginPath(); ctx.arc(x + 7, footY - 51, 2.6, 0, Math.PI * 2); ctx.fill();       // 오른쪽 눈
  ctx.fillStyle = "#ffb3c2";                       // 볼: 분홍
  ctx.beginPath(); ctx.arc(x - 12, footY - 45, 3.5, 0, Math.PI * 2); ctx.fill();      // 왼쪽 볼
  ctx.beginPath(); ctx.arc(x + 12, footY - 45, 3.5, 0, Math.PI * 2); ctx.fill();      // 오른쪽 볼
  ctx.fillStyle = "#ff8fa3";                       // 코: 진한 분홍
  ctx.beginPath(); ctx.arc(x, footY - 46, 2.2, 0, Math.PI * 2); ctx.fill();           // 코
  ctx.strokeStyle = "#3a3a3a"; ctx.lineWidth = 1.4; // 입: 가는 선
  ctx.beginPath(); ctx.arc(x, footY - 42, 4, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); // 방긋 입

  // 발 2개
  ctx.fillStyle = "#ffffff";                       // 발: 흰색
  ctx.beginPath(); ctx.ellipse(x - 10, footY - 4, 9, 5, 0, 0, Math.PI * 2); ctx.fill(); // 왼발
  ctx.beginPath(); ctx.ellipse(x + 10, footY - 4, 9, 5, 0, 0, Math.PI * 2); ctx.fill(); // 오른발

  ctx.restore();                                   // 그리기 설정 원래대로 되돌리기
}

// ── 세계 전체 그리기 (매 프레임 호출, w/h = 캔버스 크기) ──
export function drawStairs(ctx, w, h) {
  // ⓪ 배경 진행도: 카메라 높이 ÷ 꼭대기 높이 = 0(바닥, 낮) ~ 1(달, 밤)
  const prog = Math.min(1, Math.max(0, camY / (MOON_STEP * STEP_H)));

  // ① 하늘: 높이에 맞는 색으로 그라데이션 (낮 → 노을 → 밤)
  const sky = ctx.createLinearGradient(0, 0, 0, h); // 위→아래로 색이 변하는 붓 만들기
  sky.addColorStop(0, skyColor("top", prog));      // 맨 위 색(진행도에 맞게)
  sky.addColorStop(1, skyColor("bot", prog));      // 맨 아래 색(진행도에 맞게)
  ctx.fillStyle = sky;                             // 그 붓으로
  ctx.fillRect(0, 0, w, h);                        // 화면 전체 칠하기

  // ①-2 별: 노을이 끝나갈 때(진행도 0.55~)부터 나타나 반짝임
  const starAlpha = Math.min(1, Math.max(0, (prog - 0.55) / 0.45)); // 밤이 깊을수록 진해짐
  if (starAlpha > 0) {                             // 별이 보일 시간대라면
    for (const s of stars) {                       // 별을 하나씩
      const tw = 0.55 + 0.45 * Math.sin(elapsed * 2 + s.ph); // 반짝임(0.1~1 사이를 천천히 오감)
      ctx.fillStyle = "rgba(255,255,240," + (starAlpha * tw).toFixed(3) + ")"; // 별빛 색
      ctx.beginPath(); ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2); ctx.fill(); // 작은 점
    }
  }

  // ② 구름 (카메라의 40% 속도로만 움직여서 "멀리 있는" 느낌 = 시차 효과. 밤에는 옅어짐)
  const cloudAlpha = 0.92 * (1 - 0.55 * prog);     // 밤이 될수록 구름이 흐릿해짐
  for (const c of clouds) {                        // 구름을 하나씩
    const cy = h * 0.62 + (camY * 0.4 - c.y);      // 이 구름의 화면 세로 위치 계산
    if (cy < -80 || cy > h + 80) continue;         // 화면 밖이면 안 그림(그릴 필요 없음)
    drawCloud(ctx, c.x * w, cy, c.s, cloudAlpha);  // 구름 그리기
  }

  // ③ 풀숲 땅(시작 지점 아래쪽. 올라가면 화면 밖으로 사라짐. 밤에는 어두워짐)
  const groundY = toScreenY(-STEP_H * 0.5, h);     // 땅 윗면이 화면 어디쯤인지
  if (groundY < h + 40) {                          // 화면에 보일 때만
    ctx.fillStyle = mixColor([124, 194, 79], [63, 107, 58], prog);  // 풀색(낮 연두 → 밤 어두운 초록)
    ctx.fillRect(0, groundY, w, h - groundY + 40); // 땅 전체 칠하기
    ctx.fillStyle = mixColor([104, 171, 63], [51, 88, 48], prog);   // 땅 윗면 띠(같이 어두워짐)
    ctx.fillRect(0, groundY, w, 10);               // 띠 그리기(입체감)
  }

  // ④ 계단들 (아래에서부터 차곡차곡. 화면에 보이는 것만. 밤에는 달빛에 물든 색으로)
  const stepTopColor = mixColor([232, 201, 143], [178, 160, 128], prog); // 윗면(낮 모래색 → 밤 은은한 색)
  const stepBotColor = mixColor([201, 168, 106], [140, 122, 90], prog);  // 아랫면 그림자(같이 어두워짐)
  for (let i = 0; i <= MOON_STEP && i <= steps + 12; i++) { // 0번 칸부터 20번 칸(꼭대기)까지
    const sy = toScreenY(i * STEP_H, h);           // i번째 칸의 화면 세로 위치
    if (sy < -40 || sy > h + 40) continue;         // 화면 밖이면 건너뜀
    ctx.fillStyle = stepTopColor;                  // 계단 윗면 색
    ctx.beginPath();                               // 그리기 시작
    ctx.roundRect(w / 2 - STEP_W / 2, sy, STEP_W, STEP_T, 8); // 둥근 네모(가운데 정렬)
    ctx.fill();                                    // 칠하기
    ctx.fillStyle = stepBotColor;                  // 계단 아랫면 그림자 색
    ctx.beginPath();
    ctx.roundRect(w / 2 - STEP_W / 2, sy + STEP_T - 8, STEP_W, 8, 4); // 아래쪽 얇은 띠
    ctx.fill();
  }

  // ④-2 달 (20번째 계단 "위 하늘"에 떠 있는 목표! 가까워지면 보이기 시작함)
  const moonCenterWorldY = MOON_STEP * STEP_H + 210; // 달 중심 높이 = 꼭대기 계단보다 210px 위(계단을 가리지 않게)
  const moonY = toScreenY(moonCenterWorldY, h);    // 달 중심의 화면 세로 위치
  if (moonY > -MOON_R * 2 && moonY < h + MOON_R * 2) { // 화면 근처에 있을 때만 그림
    const glow = ctx.createRadialGradient(w / 2, moonY, MOON_R * 0.6, w / 2, moonY, MOON_R * 2.2); // 달무리(빛무리) 붓
    glow.addColorStop(0, "rgba(255,244,200,0.55)"); // 안쪽: 은은한 노란 빛
    glow.addColorStop(1, "rgba(255,244,200,0)");    // 바깥: 투명하게 사라짐
    ctx.fillStyle = glow;                          // 달무리 붓으로
    ctx.beginPath(); ctx.arc(w / 2, moonY, MOON_R * 2.2, 0, Math.PI * 2); ctx.fill(); // 크게 한 번 칠하기

    ctx.fillStyle = "#fff3b0";                     // 달 본체: 연한 노란색
    ctx.beginPath(); ctx.arc(w / 2, moonY, MOON_R, 0, Math.PI * 2); ctx.fill(); // 둥근 달

    ctx.fillStyle = "#efdf8d";                     // 크레이터(분화구): 조금 진한 노랑
    ctx.beginPath(); ctx.arc(w / 2 - 28, moonY - 14, 13, 0, Math.PI * 2); ctx.fill(); // 분화구 1
    ctx.beginPath(); ctx.arc(w / 2 + 22, moonY + 20, 9, 0, Math.PI * 2); ctx.fill();  // 분화구 2
    ctx.beginPath(); ctx.arc(w / 2 + 34, moonY - 26, 7, 0, Math.PI * 2); ctx.fill();  // 분화구 3
  }

  // ⑤ 토끼 (깡총 뛰는 중이면 포물선처럼 위로 살짝 떠오름)
  const hopUp = hopT < 1 ? Math.sin(Math.PI * hopT) * 30 : 0; // 뛰기 진행도에 따라 0→30→0 곡선
  const footY = toScreenY(charYVis, h) - hopUp;    // 토끼 발 위치 = 현재 높이 - 점프 높이

  // 토끼 발밑 그림자(떠 있을 때는 작아짐 — 뛰는 느낌)
  ctx.fillStyle = "rgba(0,0,0,0.15)";              // 옅은 검정
  const shadowW = 20 - (hopUp / 30) * 8;           // 높이 떠 있을수록 그림자를 작게
  ctx.beginPath(); ctx.ellipse(w / 2, toScreenY(charYVis, h) + 6, shadowW, 5, 0, 0, Math.PI * 2); ctx.fill();

  drawRabbit(ctx, w / 2, footY);                   // 토끼 본체 그리기

  // ⑥ 칭찬 글자 효과("크게 벌렸다! +2칸") — 토끼 머리 위에서 떠오르며 사라짐
  for (const p of pops) {                          // 진행 중인 효과를 하나씩
    ctx.save();                                    // 그리기 설정 저장
    ctx.globalAlpha = 1 - p.t;                     // 진행될수록 투명해짐(스르륵 사라지는 느낌)
    ctx.textAlign = "center";                      // 가로 가운데 기준
    ctx.font = "bold 30px 'Malgun Gothic', sans-serif"; // 굵고 큰 글자
    ctx.strokeStyle = "rgba(255,255,255,0.9)";     // 흰 테두리(배경 어디서든 잘 보이게)
    ctx.lineWidth = 5;                             // 테두리 두께
    const py = footY - 110 - p.t * 55;             // 세로 위치: 토끼 머리 위에서 점점 더 위로
    ctx.strokeText(p.text, w / 2, py);             // 테두리 먼저
    ctx.fillStyle = "#f59f00";                     // 금색 글자(2칸 보상의 상징색)
    ctx.fillText(p.text, w / 2, py);               // 본 글자
    ctx.restore();                                 // 그리기 설정 되돌리기
  }

  // ⑦ 폭죽 불꽃 조각들 (달 도착 축하 — 맨 위에 그려서 어디서든 보이게)
  for (const p of fwParts) {                       // 흩어지는 조각을 하나씩
    ctx.save();                                    // 그리기 설정 저장
    ctx.globalAlpha = Math.max(0, 1 - p.t / p.life); // 수명이 다해갈수록 투명하게
    ctx.fillStyle = p.color;                       // 이 조각의 색
    ctx.beginPath(); ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2); ctx.fill(); // 작은 동그라미 불꽃
    ctx.restore();                                 // 설정 되돌리기
  }
}
