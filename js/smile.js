// ═══════════════════════════════════════════════
// smile.js — 스테이지5 "미소 사진관"(미소 짓기)의 게임 화면을 그리는 파일
// 지금 단계(스펙 4단계): 사진관 배경 + 찰칵 연출 + 웹캠 캡처 폴라로이드를 빨랫줄에 걸기
// ═══════════════════════════════════════════════

// ── 찰칵 연출 상태 ──
const FLASH_SEC = 0.45;    // 플래시가 번쩍했다가 사라지는 시간(초)
const SNAPMSG_SEC = 1.5;   // "찰칵!" 문구가 보이는 시간(초)
let flashTime = 0;         // 플래시 남은 시간(0이면 꺼짐)
let snapMsgTime = 0;       // "찰칵!" 문구 남은 시간(0이면 없음)

// ── 폴라로이드 사진 상태 ──
const MAX_PHOTOS = 5;      // 빨랫줄에 걸리는 사진 수(스펙: 총 5장이면 완성)
const DROP_SEC = 0.7;      // 새 사진이 위에서 떨어져 매달리는 시간(초)
const ROPE_Y = 150;        // 빨랫줄 양 끝의 높이(화면 위에서부터)
const ROPE_SAG = 20;       // 빨랫줄 가운데가 처지는 정도
const ROPE_TILTS = [-0.07, 0.05, -0.03, 0.07, -0.05]; // 빨랫줄에 걸린 5장의 기울기(라디안 — 자연스럽게 제각각. 앨범 이동의 출발 각도로도 씀)
let photos = [];           // 찍힌 사진들 — { img: 캡처 캔버스, t: 걸린 뒤 흐른 시간(초) }

// ── 감성 엔딩(스펙 6단계: "오늘의 미소" 앨범) 상태 ──
const ALBUM_MOVE_SEC = 1.1;  // 사진 한 장이 빨랫줄에서 앨범 자리로 옮겨가는 시간(초)
const ALBUM_STAGGER = 0.35;  // 사진들이 차례로 출발하는 간격(초) — 한 장씩 사뿐사뿐
const TITLE_FADE_AT = 2.4;   // "오늘의 미소" 제목이 떠오르기 시작하는 시각(초)
let albumOn = false;         // 앨범 엔딩이 켜져 있는가
let albumTime = 0;           // 앨범이 시작된 뒤 흐른 시간(초)
let specks = [];             // 은은한 빛가루들(폭죽 대신 잔잔한 축하 — 스펙 §1 "요란하지 않게, 뭉클하게")

// 앨범 엔딩 시작(5장 완성 마무리 인사 후 main.js가 호출)
export function startAlbum() {
  albumOn = true;            // 앨범 모드 켜기
  albumTime = 0;             // 시간 0부터
  specks = [];               // 빛가루 새로 뿌리기
  for (let i = 0; i < 16; i++) {                 // 16개를
    specks.push({
      x: Math.random(),                          // 가로 위치(0~1 비율)
      y: Math.random(),                          // 세로 위치(0~1 비율)
      sp: 0.015 + Math.random() * 0.02,          // 떠오르는 속도(느리게 제각각)
      r: 2 + Math.random() * 3,                  // 크기
      ph: Math.random() * 6.28,                  // 반짝임 위상(제각각 반짝이게)
    });
  }
}

// 앨범 엔딩이 켜져 있는가(main.js가 화면 분기에 씀)
export function isAlbumOn() {
  return albumOn;            // 켜짐 여부 돌려주기
}

// 앨범이 흐른 시간(main.js가 "감상 끝 → 완료 카드" 타이밍에 씀)
export function getAlbumTime() {
  return albumTime;          // 흐른 시간 돌려주기
}

// ── 사진사 안내(스펙 5단계: "자, 웃으세요~ 하나, 둘, 셋!") 상태 ──
// ★ 리듬을 주는 연출일 뿐 — 판정은 항상 열려 있고, "셋!" 안에 못 웃어도 실패 아님(스펙 §1: 계속 기다려줌)
const CUE_LOOP_SEC = 15.0; // 마지막 안내("천천히~")가 8초쯤 이어지면 리듬을 처음부터 다시 — 화면이 멈춘 것처럼 보이지 않게(재촉이 아니라 다시 초대. 검증 확정)
let cueTime = 0;           // 안내가 시작된 뒤 흐른 시간(초)

// 안내를 처음부터 다시 시작(게임 시작·찰칵 대기가 끝날 때 main.js가 호출)
export function restartCue() {
  cueTime = 0;             // 안내 시간 0부터 = "자~ 웃으세요"부터 다시
}

// 지금 시간에 맞는 사진사 안내 문구 고르기
function cueMsg() {
  if (cueTime < 1.4) return "자~ 웃으세요";        // 먼저 부드럽게 부르고
  if (cueTime < 2.1) return "하나!";               // 리듬 시작
  if (cueTime < 2.8) return "둘!";                 // 둘
  if (cueTime < 3.8) return "셋! 📸";              // 셋! (여기 못 웃어도 그냥 계속됨)
  if (cueTime < 7.0) return "활짝~ 웃어 보세요";   // 잠시 기다리며 응원
  return "천천히 웃어 보세요~ 기다릴게요";          // 그 뒤로는 무한정 기다림(재촉·압박 없음 — 스펙 §5)
}

// 찰칵 순간의 캡처 사진을 빨랫줄에 걸기(main.js가 찰칵 판정 때 호출)
export function addSnapPhoto(img) {
  if (!img) return;                    // 캡처에 실패했으면(영상 준비 전 등) 조용히 건너뜀
  if (photos.length >= MAX_PHOTOS) return; // 5장이 다 걸렸으면 더 안 걺(5장 완성은 다음 단계에서)
  photos.push({ img: img, t: 0 });     // 새 사진을 떨어지는 애니메이션 0초부터 시작
}

// 연출 상태를 처음으로 되돌리기(게임 새 판 시작 때 main.js가 호출)
export function resetSmile() {
  flashTime = 0;           // 플래시 끄기
  snapMsgTime = 0;         // 문구 지우기
  photos = [];             // 걸린 사진도 모두 내리기(새 판은 빈 빨랫줄부터)
  cueTime = 0;             // 사진사 안내도 처음부터("자~ 웃으세요")
  albumOn = false;         // 앨범 엔딩 끄기
  albumTime = 0;           // 앨범 시간도 0부터
}

// 찰칵! 연출 시작(판정이 성공한 순간 main.js가 호출)
export function snapEffect() {
  flashTime = FLASH_SEC;   // 플래시 켜기
  snapMsgTime = SNAPMSG_SEC; // "찰칵!" 문구 띄우기
}

// 연출 시간 흘리기 — 게임 루프에서 매 프레임 호출
export function updateSmile(dt) {
  flashTime = Math.max(0, flashTime - dt);     // 플래시 시간 줄이기(0 아래로는 안 내려가게)
  snapMsgTime = Math.max(0, snapMsgTime - dt); // 문구 시간 줄이기
  cueTime += dt;                               // 사진사 안내 시간 흘리기(문구가 차례로 바뀜)
  if (cueTime >= CUE_LOOP_SEC) cueTime = 0;    // 오래 기다렸으면 "자~ 웃으세요" 리듬부터 부드럽게 다시(무한정 같은 문구로 멈춰 보이지 않게)
  if (albumOn) albumTime += dt;                // 앨범 엔딩 중이면 앨범 시간도 흘리기(사진 이동·제목 떠오름)
  for (const p of photos) {                    // 걸린 사진들을 하나씩 보며
    p.t += dt;                                 // 떨어지는 애니메이션 시간 흘리기
  }
}

// 지금 플래시가 얼마나 밝은가(0~0.85) — 웹캠 화면 번쩍임에도 쓰라고 내보냄(main.js의 drawCamOverlay)
export function getFlashAlpha() {
  return flashTime > 0 ? 0.85 * (flashTime / FLASH_SEC) : 0; // 시간이 지날수록 옅어짐
}

// 사진관 배경 그리기 — 따뜻한 크림·살구빛(사용자 확정 테마)
export function drawSmileBg(ctx, w, h) {
  // 벽: 위(살구빛)에서 아래(크림색)로 부드럽게 색이 변하는 그라데이션
  const wall = ctx.createLinearGradient(0, 0, 0, h); // 위→아래 방향 그라데이션 만들기
  wall.addColorStop(0, "#ffe3bd");                   // 맨 위: 살구빛
  wall.addColorStop(0.65, "#fff6e6");                // 중간: 크림색
  wall.addColorStop(1, "#ffeeda");                   // 맨 아래: 연한 살구
  ctx.fillStyle = wall;                              // 그라데이션을 붓 색으로
  ctx.fillRect(0, 0, w, h);                          // 화면 전체에 칠하기

  // 은은한 조명(사진관 스포트라이트 느낌) — 가운데 위쪽이 살짝 밝게
  const light = ctx.createRadialGradient(            // 가운데서 바깥으로 퍼지는 원형 그라데이션
    w / 2, h * 0.35, 40,                             // 밝은 중심(작은 원)
    w / 2, h * 0.35, Math.max(w, h) * 0.55           // 바깥 경계(큰 원)
  );
  light.addColorStop(0, "rgba(255,255,255,0.35)");   // 중심: 반투명 흰빛
  light.addColorStop(1, "rgba(255,255,255,0)");      // 바깥: 투명(자연스럽게 사라짐)
  ctx.fillStyle = light;                             // 조명을 붓 색으로
  ctx.fillRect(0, 0, w, h);                          // 화면 전체에 겹쳐 칠하기

  // 바닥: 따뜻한 나무 마루 느낌 — 화면 아래 18%
  ctx.fillStyle = "#eab77f";                         // 나무 바닥색
  ctx.fillRect(0, h * 0.82, w, h * 0.18);            // 아래쪽 띠로 칠하기
  ctx.fillStyle = "#d9a069";                         // 조금 진한 나무색
  ctx.fillRect(0, h * 0.82, w, 6);                   // 벽과 바닥의 경계선(입체감)
}

// ── 사진관 카메라 그리기: 삼각대 위에서 렌즈가 나(화면)를 정면으로 향한 모습(사용자 요청 — 빨랫줄 아래 빈 공간 채우기) ──
// smiling = 웃음 유지 중(준비등이 금색으로 켜짐 — "지금 찍히는 중" 느낌)
function drawCamera(ctx, w, h, smiling) {
  const msgY = Math.max(h * 0.48, 330);              // 사진사 문구의 높이(카메라가 문구 위로 올라오지 않게 배율 계산에 씀)
  const s = Math.min(h / 800, w / 700, 1, (h * 0.87 - msgY - 8) / 226); // 배율 — 마지막 항: 카메라 위끝(전구)이 문구 아래에 있게(검증 확정: 낮은 창에서 문구가 준비등을 덮던 문제)
  if (s < 0.3) return;                               // 너무 작은 창에서는 카메라 생략(콩알만 하게 그리느니 깔끔하게 안 그림)
  const cx = w / 2;                                  // 카메라는 화면 가로 가운데(나를 정면으로)
  const fy = h * 0.87;                               // 삼각대 발이 닿는 높이(나무 마루 위)
  const hub = fy - 120 * s;                          // 삼각대 다리가 모이는 지점(카메라 받침)

  // ① 삼각대 다리 3개(양옆으로 벌리고 가운데 하나)
  ctx.strokeStyle = "#6b543f";                       // 따뜻한 나무·가죽색 다리
  ctx.lineWidth = 7 * s;                             // 다리 두께
  ctx.lineCap = "round";                             // 끝을 둥글게
  ctx.beginPath();                                   // 다리 그리기 시작
  ctx.moveTo(cx, hub); ctx.lineTo(cx - 62 * s, fy);  // 왼쪽 다리
  ctx.moveTo(cx, hub); ctx.lineTo(cx + 62 * s, fy);  // 오른쪽 다리
  ctx.moveTo(cx, hub); ctx.lineTo(cx, fy + 4 * s);   // 가운데 다리(살짝 앞으로 = 아래로 조금 더)
  ctx.stroke();                                      // 다리 긋기
  ctx.lineCap = "butt";                              // 끝 모양 원래대로(다른 그림에 영향 없게)

  // ② 카메라 몸통(옛날 사진관 카메라 느낌 — 짙은 가죽 몸통 + 크림색 윗판)
  const bw = 150 * s;                                // 몸통 폭
  const bh = 88 * s;                                 // 몸통 높이
  const bx = cx - bw / 2;                            // 몸통 왼쪽 끝
  const by = hub - bh;                               // 몸통 위쪽 끝(받침 위에 올라앉음)
  ctx.fillStyle = "#3f342c";                         // 짙은 가죽색 몸통
  ctx.beginPath();                                   // 둥근 네모 시작
  ctx.roundRect(bx, by, bw, bh, 10 * s);             // 몸통(모서리 둥글게)
  ctx.fill();                                        // 칠하기
  ctx.fillStyle = "#d9c9a8";                         // 크림색 금속 윗판
  ctx.beginPath();                                   // 윗판 시작
  ctx.roundRect(bx, by, bw, 16 * s, [10 * s, 10 * s, 0, 0]); // 몸통 위쪽 띠(위 모서리만 둥글게)
  ctx.fill();                                        // 칠하기

  // ③ 렌즈(나를 정면으로 바라보는 동그란 렌즈 — 동심원)
  const lx = cx;                                     // 렌즈 가로 중심(몸통 가운데)
  const ly = by + bh * 0.58;                         // 렌즈 세로 중심(몸통 중간보다 살짝 아래)
  ctx.fillStyle = "#c9a86a";                         // 황동색 바깥 테
  ctx.beginPath(); ctx.arc(lx, ly, 34 * s, 0, Math.PI * 2); ctx.fill(); // 바깥 테 원
  ctx.fillStyle = "#1c1a18";                         // 검은 경통
  ctx.beginPath(); ctx.arc(lx, ly, 28 * s, 0, Math.PI * 2); ctx.fill(); // 경통 원
  const glass = ctx.createRadialGradient(lx, ly, 2 * s, lx, ly, 19 * s); // 렌즈 유리(가운데가 살짝 밝은 원형 그라데이션)
  glass.addColorStop(0, "#46557a");                  // 유리 가운데: 푸르스름한 빛
  glass.addColorStop(1, "#0e1016");                  // 유리 가장자리: 깊은 검정
  ctx.fillStyle = glass;                             // 유리를 붓 색으로
  ctx.beginPath(); ctx.arc(lx, ly, 19 * s, 0, Math.PI * 2); ctx.fill(); // 유리 원
  ctx.fillStyle = "rgba(255,255,255,0.45)";          // 유리에 비친 하이라이트
  ctx.beginPath(); ctx.arc(lx - 6 * s, ly - 7 * s, 4.5 * s, 0, Math.PI * 2); ctx.fill(); // 왼쪽 위 반짝임

  // ④ 플래시 전구(윗판 왼쪽) — 찰칵 순간 번쩍!
  const fx = bx + 26 * s;                            // 전구 가로 위치
  const fyb = by - 8 * s;                            // 전구 세로 위치(윗판 위로 볼록)
  ctx.fillStyle = "#8a7a64";                         // 전구 받침(어두운 금속)
  ctx.fillRect(fx - 7 * s, fyb, 14 * s, 10 * s);     // 받침 네모
  const glow = flashTime > 0 ? flashTime / FLASH_SEC : 0; // 찰칵 직후 얼마나 빛나는가(0~1)
  if (glow > 0) {                                    // 번쩍이는 중이라면
    const burst = ctx.createRadialGradient(fx, fyb - 4 * s, 1, fx, fyb - 4 * s, 34 * s); // 빛 번짐
    burst.addColorStop(0, "rgba(255,250,220," + 0.95 * glow + ")"); // 가운데: 눈부신 흰빛
    burst.addColorStop(1, "rgba(255,220,150,0)");    // 바깥: 투명하게 사라짐
    ctx.fillStyle = burst;                           // 번짐을 붓 색으로
    ctx.beginPath(); ctx.arc(fx, fyb - 4 * s, 34 * s, 0, Math.PI * 2); ctx.fill(); // 빛 원
  }
  ctx.fillStyle = glow > 0 ? "#fffbe8" : "#efe6cf";  // 전구 알(번쩍일 땐 더 환하게)
  ctx.beginPath(); ctx.arc(fx, fyb - 4 * s, 6 * s, 0, Math.PI * 2); ctx.fill(); // 전구 원

  // ⑤ 준비등(윗판 오른쪽 작은 불) — 웃음을 유지하는 동안 금색으로 켜짐("지금 찍히는 중이에요")
  ctx.fillStyle = smiling ? "#ffd54a" : "#7a6a58";   // 켜짐 = 금색 / 꺼짐 = 어두운 회갈색
  ctx.beginPath(); ctx.arc(bx + bw - 22 * s, by + 8 * s, 5 * s, 0, Math.PI * 2); ctx.fill(); // 불빛 원
  if (smiling) {                                     // 켜져 있으면 은은한 번짐도
    ctx.fillStyle = "rgba(255,213,74,0.25)";         // 반투명 금빛
    ctx.beginPath(); ctx.arc(bx + bw - 22 * s, by + 8 * s, 11 * s, 0, Math.PI * 2); ctx.fill(); // 번짐 원
  }
}

// ── 빨랫줄의 높이 구하기(x 위치에 따라 가운데가 살짝 처진 곡선) ──
function ropeYAt(w, x) {
  const t = (x - 16) / (w - 32);                     // 줄 위에서 몇 % 지점인지(0~1)
  const ctrl = ROPE_Y + ROPE_SAG * 2;                // 곡선 제어점(가운데 처짐이 ROPE_SAG가 되게 2배)
  return (1 - t) * (1 - t) * ROPE_Y + 2 * t * (1 - t) * ctrl + t * t * ROPE_Y; // 2차 곡선 공식
}

// ── 폴라로이드 한 장 그리기(cx·topY = 집게가 무는 위쪽 가운데, pw = 사진 폭, tilt = 기울기, label = 아래 문구) ──
function drawPolaroid(ctx, img, cx, topY, pw, tilt, label) {
  const ph = pw * 1.24;                              // 폴라로이드 전체 높이(아래 여백이 넓은 비율)
  const m = pw * 0.07;                               // 사진 둘레 흰 테두리 두께
  const inner = pw - m * 2;                          // 실제 사진(정사각형) 크기
  ctx.save();                                        // 좌표계 저장(기울여 그린 뒤 되돌리려고)
  ctx.translate(cx, topY);                           // 기준점을 집게 위치로 옮기고
  ctx.rotate(tilt);                                  // 살짝 기울이기(자연스럽게 걸린 느낌)
  ctx.shadowColor = "rgba(0,0,0,0.25)";              // 종이 그림자(벽에서 떠 있는 느낌)
  ctx.shadowBlur = 8;                                // 그림자 번짐
  ctx.shadowOffsetY = 3;                             // 그림자를 살짝 아래로
  ctx.fillStyle = "#fff";                            // 흰 종이
  ctx.fillRect(-pw / 2, 0, pw, ph);                  // 폴라로이드 종이 그리기
  ctx.shadowColor = "transparent";                   // 이후 그림에는 그림자 끄기
  ctx.drawImage(img, -pw / 2 + m, m, inner, inner);  // 찰칵 순간의 캡처 사진 붙이기
  ctx.fillStyle = "#6b4a2f";                         // 문구 색: 부드러운 갈색
  ctx.font = "bold " + Math.round(pw * 0.16) + "px 'Malgun Gothic', sans-serif"; // 사진 크기에 맞춘 글자
  ctx.textAlign = "center";                          // 가운데 정렬
  ctx.fillText(label, 0, m + inner + (ph - m - inner) * 0.7); // 아래 흰 여백 가운데에 "미소 N"
  ctx.restore();                                     // 좌표계 되돌리기
}

// ── 감성 엔딩(앨범) 그리기: 어스름해진 사진관 + 빛가루 + 사진 5장이 한 줄로 모임 + "오늘의 미소" ──
function drawAlbum(ctx, w, h) {
  // ① 빨랫줄이 서서히 사라짐 — 단, 마지막(5번째) 사진이 출발한 뒤에(검증 확정: 줄이 먼저 사라지면 사진이 허공에 매달려 보임)
  const ropeAlpha = Math.max(0, 1 - Math.max(0, albumTime - 1.8) / 1.2); // 1.8초(마지막 출발)까지 그대로 → 그 뒤 1.2초에 걸쳐 옅어짐
  if (ropeAlpha > 0) {                                 // 아직 보이면
    ctx.strokeStyle = "rgba(165,116,74," + ropeAlpha + ")"; // 갈색 노끈(투명도만 줄임)
    ctx.lineWidth = 3;                                 // 줄 두께
    ctx.beginPath();                                   // 선 그리기 시작
    ctx.moveTo(16, ROPE_Y);                            // 왼쪽 끝에서
    ctx.quadraticCurveTo(w / 2, ROPE_Y + ROPE_SAG * 2, w - 16, ROPE_Y); // 오른쪽 끝까지
    ctx.stroke();                                      // 줄 긋기
  }

  // ①-2 카메라도 무대에 그대로(어스름에 함께 잠기게 — 어스름보다 먼저 그림)
  drawCamera(ctx, w, h, false);                        // 준비등은 꺼진 채로

  // ② 사진관이 따뜻하게 어스름해짐(사진이 주인공이 되게 — 요란하지 않은 축하)
  const dim = Math.min(0.45, (albumTime / 1.5) * 0.45); // 1.5초에 걸쳐 서서히
  ctx.fillStyle = "rgba(58,37,23," + dim + ")";        // 따뜻한 어스름(짙은 갈색)
  ctx.fillRect(0, 0, w, h);                            // 화면 전체 덮기

  // ③ 은은한 빛가루(천천히 떠오르며 반짝 — 폭죽 대신)
  for (const sp of specks) {                           // 빛가루 하나씩
    const yy = ((sp.y - sp.sp * albumTime) % 1 + 1) % 1; // 시간에 따라 위로 떠오름(맨 위를 넘으면 아래서 다시)
    const tw = 0.22 + 0.18 * Math.sin(albumTime * 2 + sp.ph); // 반짝임(밝기가 숨쉬듯 오르내림)
    ctx.fillStyle = "rgba(255,224,170," + Math.max(0, tw * Math.min(1, albumTime / 1.5)) + ")"; // 따뜻한 금빛(엔딩 초반엔 서서히 등장)
    ctx.beginPath();                                   // 동그라미 시작
    ctx.arc(sp.x * w, yy * h, sp.r, 0, Math.PI * 2);   // 빛가루 위치·크기
    ctx.fill();                                        // 칠하기
  }

  // ④ 사진 5장이 빨랫줄 자리에서 가운데 한 줄로 사뿐히 모임(사용자 확정: 한 줄 나란히)
  const aw = Math.min((w - 116) / 5, 150, h * 0.27);   // 앨범에서의 사진 폭(화면 크기에 맞게. 5장+간격이 다 들어가게)
  const rowCy = Math.max(Math.min(h * 0.40, h - 330), 168); // 줄의 세로 중심 — 아래 완료 카드·위 제목과 안 겹치게 자리 조정
  const pw0 = Math.min(w * 0.155, 96);                 // 빨랫줄에 걸려 있던 원래 크기
  const albumTilts = [-0.04, 0.03, -0.02, 0.04, -0.03];// 앨범에서의 살짝 기울기(가지런하지만 자연스럽게)
  for (let i = 0; i < photos.length; i++) {            // 사진 하나씩
    const p = photos[i];                               // i번째 사진
    const sx = w * (0.14 + 0.18 * i);                  // 출발: 빨랫줄 슬롯 가로 위치
    const sy = ropeYAt(w, sx) + 2;                     // 출발: 그 위치의 줄 높이
    const txp = w / 2 + (i - 2) * (aw + 14);           // 도착: 가운데 한 줄에서 i번째 자리
    const typ = rowCy - (aw * 1.24) / 2;               // 도착: 줄 중심에서 사진 높이 절반 위(= 사진 위쪽 끝)
    const e = Math.min(1, Math.max(0, (albumTime - 0.4 - i * ALBUM_STAGGER) / ALBUM_MOVE_SEC)); // 이동 진행도(한 장씩 차례로)
    const s = e * e * (3 - 2 * e);                     // 부드러운 가속·감속 곡선
    const cx = sx + (txp - sx) * s;                    // 지금 가로 위치(출발→도착 사이)
    const cy = sy + (typ - sy) * s;                    // 지금 세로 위치
    const pw = pw0 + (aw - pw0) * s;                   // 지금 크기(옮겨가며 커짐)
    const tilt = ROPE_TILTS[i] * (1 - s) + albumTilts[i] * s; // 기울기도 빨랫줄 때 각도 → 앨범 각도로 서서히
    drawPolaroid(ctx, p.img, cx, cy, pw, tilt, "미소 " + (i + 1)); // 폴라로이드 그리기
    if (s < 1) {                                       // 아직 줄을 떠나는 중이라면(검증 확정: 집게가 첫 프레임에 툭 사라지지 않게)
      ctx.globalAlpha = 1 - s;                         // 사진이 떠나는 만큼 집게도 서서히 사라짐
      ctx.fillStyle = "#e07b54";                       // 집게 색(평소 화면과 동일)
      ctx.fillRect(sx - 5, sy - 10, 10, 16);           // 집게는 줄 위 제자리에(사진만 떠남)
      ctx.globalAlpha = 1;                             // 투명도 원래대로
    }
  }

  // ⑤ "오늘의 미소" 제목이 은은히 떠오름(사진들 위)
  // ★ 크림빛 글자 + 짙은 갈색 테두리·그림자 — 어스름 배경과 대비 확보(검증 확정: 밝은 금빛 번짐만으로는 어르신에게 흐릿함)
  const ta = Math.min(1, Math.max(0, (albumTime - TITLE_FADE_AT) / 1.0)); // 제목 투명도(1초에 걸쳐 떠오름)
  if (ta > 0) {                                        // 떠오르기 시작했으면
    ctx.save();                                        // (그림자 설정을 여기서만 쓰려고)
    ctx.globalAlpha = ta;                              // 서서히 나타나게
    ctx.textAlign = "center";                          // 가로 가운데
    ctx.shadowColor = "rgba(45,28,16,0.55)";           // 짙은 갈색 그림자(글자 윤곽을 세워줌)
    ctx.shadowBlur = 10;                               // 부드러운 번짐
    const titleY = Math.max(rowCy - (aw * 1.24) / 2 - 64, 46); // 제목 높이(낮은 창에서 화면 위로 잘리지 않게 최소 46)
    ctx.font = "bold 44px 'Malgun Gothic', sans-serif"; // 큼직한 제목
    ctx.strokeStyle = "rgba(58,37,23,0.85)";           // 짙은 갈색 테두리(대비 담당)
    ctx.lineWidth = 6;                                 // 테두리 두께
    ctx.strokeText("오늘의 미소", w / 2, titleY);      // 테두리 먼저
    ctx.fillStyle = "#fff3dd";                         // 크림빛 글자(따뜻한 감성 유지)
    ctx.fillText("오늘의 미소", w / 2, titleY);        // 본 글자
    ctx.shadowBlur = 6;                                // 작은 글은 번짐을 줄여서
    ctx.font = "bold 20px 'Malgun Gothic', sans-serif"; // 작은 곁말(굵게 — 가는 글씨는 어스름 위에서 잘 안 보임)
    ctx.lineWidth = 4;                                 // 얇은 테두리
    ctx.strokeText("다섯 번의 활짝 웃음이 모였어요", w / 2, titleY + 34); // 테두리 먼저
    ctx.fillStyle = "#fff0d7";                         // 부드러운 크림빛
    ctx.fillText("다섯 번의 활짝 웃음이 모였어요", w / 2, titleY + 34); // 제목 바로 아래
    ctx.restore();                                     // 그림자 설정 원래대로
  }
}

// ── 게임 중 연출 그리기: 빨랫줄+폴라로이드 + 진행(사진 N/5) + 사진사 안내 + "찰칵!" + 플래시 ──
// snapCount = 찍은 사진 수 / smiling = 웃음 유지 중 / waiting = 찰칵 직후 대기 중 / done = 5장 완성 마무리 중
// needRelease = 찰칵 후 표정을 아직 안 풀어 다음 촬영 준비 전 / showHud = 글자도 그릴지(완료 카드 뒤에서는 사진만)
export function drawSmileGame(ctx, w, h, snapCount, smiling, waiting, done, needRelease, showHud) {
  if (albumOn) {                                       // ═ 감성 엔딩(앨범) 중이라면 ═
    drawAlbum(ctx, w, h);                              // 앨범 연출만 그리고
    return;                                            // 아래 평소 화면(빨랫줄 HUD 등)은 건너뜀
  }

  // ⓪-0 사진관 카메라(삼각대 위에서 나를 향해 — 빨랫줄 아래 빈 공간의 무대 소품. 글자·플래시보다 먼저 = 뒤에 깔림)
  drawCamera(ctx, w, h, smiling);
  // ⓪ 빨랫줄(사진이 없어도 걸려 있음 — 사진관 무대 느낌)
  ctx.strokeStyle = "#a5744a";                       // 줄 색: 갈색 노끈
  ctx.lineWidth = 3;                                 // 줄 두께
  ctx.beginPath();                                   // 선 그리기 시작
  ctx.moveTo(16, ROPE_Y);                            // 왼쪽 끝에서
  ctx.quadraticCurveTo(w / 2, ROPE_Y + ROPE_SAG * 2, w - 16, ROPE_Y); // 가운데가 처진 곡선으로 오른쪽 끝까지
  ctx.stroke();                                      // 줄 긋기

  // ⓪-2 걸린 폴라로이드들(왼쪽부터 차례로. 새 사진은 위에서 뚝 떨어져 매달림)
  const pw = Math.min(w * 0.155, 96);                // 사진 폭(화면이 좁으면 같이 작아짐)
  const tilts = ROPE_TILTS;                          // 5장의 기울기(위 공용 값 — 앨범 이동 출발 각도와 같음)
  for (let i = 0; i < photos.length; i++) {          // 걸린 사진을 하나씩
    const p = photos[i];                             // i번째 사진
    const cx = w * (0.14 + 0.18 * i);                // 걸릴 가로 위치(5칸 균등)
    const ropeY = ropeYAt(w, cx);                    // 그 위치의 줄 높이
    const e = Math.min(1, p.t / DROP_SEC);           // 떨어지는 진행도(0~1)
    const ease = 1 - (1 - e) * (1 - e) * (1 - e);    // 처음 빠르고 끝에 사뿐히(감속 곡선)
    const drop = -(1 - ease) * 120;                  // 위에서 120px 내려오는 이동량
    const swing = Math.sin(e * Math.PI * 3) * (1 - e) * 0.12; // 매달린 직후 살짝 흔들리는 느낌
    ctx.globalAlpha = Math.min(1, e * 2.5);          // 떨어지는 초반엔 살짝 투명하게 등장
    drawPolaroid(ctx, p.img, cx, ropeY + 2 + drop, pw, tilts[i] + swing, "미소 " + (i + 1)); // 폴라로이드 그리기(문구 = 미소 N, 사용자 확정)
    ctx.globalAlpha = 1;                             // 투명도 원래대로
    ctx.fillStyle = "#e07b54";                       // 집게 색(따뜻한 주황)
    ctx.fillRect(cx - 5, ropeY - 8 + drop, 10, 16);  // 집게(줄을 무는 작은 막대) — 사진과 같이 내려와 줄에 척!
  }

  if (showHud) {                                     // 글자(진행·안내)는 게임 중일 때만(완료 카드 뒤에서는 사진만 보여줌)
    ctx.textAlign = "center";                        // 글자는 가로 가운데 기준

    // ① 진행 표시(제목 아래) — "사진 N / 5" (스펙 5단계: 1/5~5/5)
    ctx.strokeStyle = "rgba(255,255,255,0.85)";      // 흰 테두리(배경 위에서 잘 보이게)
    ctx.lineWidth = 5;                               // 테두리 두께
    ctx.font = "bold 26px 'Malgun Gothic', sans-serif"; // 잘 보이는 크기
    ctx.strokeText("사진 " + snapCount + " / " + MAX_PHOTOS, w / 2, 104); // 테두리 먼저
    ctx.fillStyle = "#8a5a2b";                       // 부드러운 갈색
    ctx.fillText("사진 " + snapCount + " / " + MAX_PHOTOS, w / 2, 104);   // 본 글자

    // ② 사진사 문구 — 상황에 맞는 따뜻한 말(스펙 §5: 재촉 금지, 따뜻하게). 위치는 걸린 사진들 아래
    const msgY = Math.max(h * 0.48, 330);            // 사진(빨랫줄 아래 ~290px)과 겹치지 않는 높이
    const msg = waiting ? "참 멋진 미소예요!"        // 찰칵 직후: 칭찬
              : done    ? "와~ 다섯 장 모두 찍었어요!" // 5장 완성: 마무리 인사
              : smiling ? "좋아요~ 그대로요!"        // 웃음 유지 중: 응원
              : needRelease ? "표정을 풀었다가, 다시 활짝~" // 찰칵 후 계속 웃는 중: 풀어야 다음 촬영이 된다고 부드럽게 안내
              : cueMsg();                            // 평소: 사진사 리듬 안내("자~ 웃으세요 → 하나! 둘! 셋!")
    ctx.lineWidth = 6;                               // 테두리 두께(문구는 조금 더 도톰하게)
    ctx.font = "bold 34px 'Malgun Gothic', sans-serif"; // 큼직한 문구
    ctx.strokeText(msg, w / 2, msgY);                // 테두리 먼저
    ctx.fillStyle = "#b3541e";                       // 따뜻한 갈주황(테마색)
    ctx.fillText(msg, w / 2, msgY);                  // 본 글자

    // ③ "찰칵!" 문구(찍힌 직후 잠깐 크게)
    if (snapMsgTime > 0) {                           // 문구 시간이 남아 있으면
      const pop = 1 + 0.12 * Math.min(1, snapMsgTime / SNAPMSG_SEC); // 처음에 살짝 컸다가 줄어드는 느낌
      ctx.font = "bold " + Math.round(52 * pop) + "px 'Malgun Gothic', sans-serif"; // 큰 글자
      ctx.lineWidth = 8;                             // 두꺼운 테두리
      ctx.strokeText("📸 찰칵!", w / 2, msgY + 95);  // 테두리 먼저(사진사 문구 아래)
      ctx.fillStyle = "#e8590c";                     // 진한 주황(눈에 확 띄게)
      ctx.fillText("📸 찰칵!", w / 2, msgY + 95);    // 본 글자
    }
  }

  // ④ 플래시(게임 화면 쪽도 같이 번쩍 — 웹캠 쪽은 main.js의 drawCamOverlay가 담당)
  const flash = getFlashAlpha();                     // 지금 플래시 밝기
  if (flash > 0) {                                   // 켜져 있으면
    ctx.fillStyle = "rgba(255,255,255," + flash + ")"; // 반투명 흰색
    ctx.fillRect(0, 0, w, h);                        // 화면 전체 번쩍!
  }
}
