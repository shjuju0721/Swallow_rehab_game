// ═══════════════════════════════════════════════
// tongue.js — 혀를 "색"으로 찾아내는 공용 도구 상자
//   · 6번 아이스크림 핥기(혀 내밀기)와 7번 과일 분류(혀 좌우)가 같이 씁니다
//   · 원본 = 데스크톱에서 검증을 끝낸 tongue_color_test.py 의 방식을 웹으로 옮긴 것
//
// 지금까지(1~5번 게임)는 MediaPipe가 계산해 준 "표정 점수"만 썼는데,
// 이번엔 웹캠 그림의 "색"을 직접 들여다봐서 혀를 찾습니다. (웹에서는 이번이 처음)
// ═══════════════════════════════════════════════

// ── 입 안 다각형의 가장자리를 얼마나 깎을지 ──
// 원본 파이썬은 erode(9x9)로 테두리를 "일정한 두께"만큼 깎아서 입술 픽셀을 검사에서 뺐어요.
// (처음엔 85%로 줄이는 방법을 썼는데, 그러면 입을 크게 벌릴수록 더 많이 깎여서
//  혀 앞부분까지 잘려 나갔습니다. 그래서 원본처럼 "일정한 두께"로 바꿨어요.)
export const LIP_MARGIN_RATIO = 0.008; // 영상 세로 길이의 0.8% 두께로 깎기 (원본 640×480에서 4px 깎던 것과 같은 정도)
export const LIP_MARGIN_MAX = 0.15;    // 단, 입이 작을 땐 입 높이의 15%를 넘게 깎지 않기(다물었을 때 영역이 사라지지 않게)

// ── ★ 검사할 "입 안" 다각형 만들기 (영상 픽셀 좌표로 돌려줌) ──
// lipPts = 입술 안쪽 둘레 20개 점(영상 기준 0~1)
// vw, vh = 웹캠 영상의 원래 크기
// ※ 지금은 아래 scanTongue 안에서만 씁니다. (예전 [임시] 진단 시절엔 카메라 위 초록 선도 이 함수를 써서
//    검사 영역과 그림이 항상 일치했어요 — 진단을 되살리는 법은 HANDOFF2.md §17.6 참고)
export function getMouthPolygon(lipPts, vw, vh) {
  const pts = [];                                 // 픽셀 좌표로 바꾼 점들을 담을 목록
  for (const p of lipPts) {                       // 20개 점을 하나씩 보면서
    pts.push({ x: p.x * vw, y: p.y * vh });       // 0~1 좌표 × 영상 크기 = 픽셀 좌표
  }

  let cx = 0;                                     // 입의 가운데 가로 위치
  let cy = 0;                                     // 입의 가운데 세로 위치
  let minY = pts[0].y;                            // 입의 맨 위
  let maxY = pts[0].y;                            // 입의 맨 아래
  for (const p of pts) {                          // 모든 점을 돌면서
    cx += p.x;                                    // 가로 좌표 다 더하기
    cy += p.y;                                    // 세로 좌표 다 더하기
    if (p.y < minY) minY = p.y;                   // 더 위면 갱신
    if (p.y > maxY) maxY = p.y;                   // 더 아래면 갱신
  }
  cx = cx / pts.length;                           // 개수로 나누면 가운데 위치
  cy = cy / pts.length;

  // 깎을 두께 정하기 — 기본은 영상 크기 비례, 단 입이 작을 땐 입 높이의 15%까지만
  let margin = vh * LIP_MARGIN_RATIO;             // 기본 두께(영상 세로의 0.8%)
  const mouthH = maxY - minY;                     // 지금 입이 벌어진 높이
  if (margin > mouthH * LIP_MARGIN_MAX) {         // 입에 비해 너무 두꺼우면
    margin = mouthH * LIP_MARGIN_MAX;             // 입 높이의 15%로 줄임
  }

  const out = [];                                 // 깎은 점들을 담을 새 목록
  for (const p of pts) {                          // 모든 점을 다시 돌면서
    const dx = p.x - cx;                          // 가운데에서 이 점까지의 가로 거리
    const dy = p.y - cy;                          // 세로 거리
    const len = Math.hypot(dx, dy);               // 직선 거리
    if (len <= margin) {                          // 거리보다 깎을 두께가 더 크면(아주 작은 입)
      out.push({ x: cx, y: cy });                 // 가운데로 모음
    } else {                                      // 보통은
      const t = (len - margin) / len;             // 두께만큼 뺀 비율을 구해서
      out.push({ x: cx + dx * t, y: cy + dy * t }); // 그만큼 안쪽으로 당긴 위치를 저장
    }
  }
  return out;                                     // 깎인 다각형(픽셀 좌표) 돌려주기
}

// ═══ 여기서부터: 색으로 혀 찾기 ═══

// ── 작업용 도화지 3장 (모듈 안에서 계속 재사용 — 매 프레임 새로 만들면 느려집니다) ──
const workCv  = document.createElement("canvas");           // ① 웹캠 그림에서 입 부분만 잘라 담을 도화지
const workCtx = workCv.getContext("2d", { willReadFrequently: true }); // 픽셀을 자주 읽는다고 미리 알려주면 브라우저가 빠르게 처리해 줌
const maskCv  = document.createElement("canvas");           // ② "입 안"의 모양(다각형)만 하얗게 칠할 도화지
const maskCtx = maskCv.getContext("2d", { willReadFrequently: true });
const paintCv = document.createElement("canvas");           // ③ 혀로 판정된 점들을 색칠해 둘 도화지(화면에 겹쳐 보여주는 용도)
const paintCtx = paintCv.getContext("2d");

// 도화지 크기가 달라졌을 때만 바꾸기(매번 바꾸면 안이 지워지고 느려짐)
function fitCanvas(cv, w, h) {
  if (cv.width !== w || cv.height !== h) {        // 지금 크기와 다르면
    cv.width = w;                                 // 가로 맞추고
    cv.height = h;                                // 세로도 맞춤
  }
}

// ── 색을 RGB(빨강·초록·파랑) → HSV(색상·선명함·밝기)로 바꾸기 ──
// ★ 지뢰 주의: 파이썬 OpenCV는 색상(H)을 0~180으로 씁니다. (웹에서 흔히 쓰는 0~360의 절반!)
//   원본 파이썬의 숫자를 그대로 쓰려고 여기서도 H를 0~180, S와 V를 0~255로 맞췄어요.
function rgbToHsv(r, g, b) {
  const mx = Math.max(r, g, b);                   // 셋 중 가장 큰 값
  const mn = Math.min(r, g, b);                   // 셋 중 가장 작은 값
  const d = mx - mn;                              // 두 값의 차이(색이 얼마나 뚜렷한지)
  let h = 0;                                      // 색상(무슨 색인지) — 0~360으로 먼저 구함
  if (d === 0) {                                  // 차이가 없으면(회색·흰색·검정)
    h = 0;                                        // 색상은 의미 없으니 0
  } else if (mx === r) {                          // 빨강이 가장 크면
    h = 60 * (((g - b) / d) % 6);                 // 빨강 계열 구간에서 계산
  } else if (mx === g) {                          // 초록이 가장 크면
    h = 60 * ((b - r) / d + 2);                   // 초록 계열 구간
  } else {                                        // 파랑이 가장 크면
    h = 60 * ((r - g) / d + 4);                   // 파랑 계열 구간
  }
  if (h < 0) h += 360;                            // 음수가 나오면 한 바퀴 더해서 0~360으로
  const s = mx === 0 ? 0 : (d / mx) * 255;        // 선명함(0~255): 검정이면 0
  return { h: h / 2, s: s, v: mx };               // ★ H는 반으로 나눠 0~180 (OpenCV와 같은 눈금)
}

// ── 이 색이 "혀"인가? 어떤 종류인가? (붉은 혀 + 흰 백태 + 누런 백태 — 원본 파이썬의 세 범위 그대로) ──
// ※ 백태(설태)가 낀 분도 인식되도록 흰색·누런색까지 혀로 봅니다. 붉은색만 보면 백태 있는 분을 놓쳐요.
// 돌려주는 값: 0 = 혀 아님 / 1 = 붉은 혀 / 2 = 흰 백태 / 3 = 누런 백태
//
// ★ 밝기 하한 90 (원본 파이썬은 50) — 사용자 실측으로 정한 값:
//   브라우저 웹캠은 입 안까지 환하게 보정해서 찍기 때문에, 원본처럼 50으로 두면
//   "입만 벌려도" 입 안에 있는 혀가 잡혀서 혀 내밀기와 구분이 안 됐습니다(0.87 vs 0.99).
//   90으로 올리니 그늘진 입 안은 빠지고 조명을 받는 "내민 혀"만 남아
//   입만 벌림 0.04 / 혀 내밀기 0.93 으로 확실히 갈렸어요(데스크톱 실측 0.07/0.97과 거의 같음).
//   ※ 아주 어두운 방에서 인식이 약해지면 이 숫자를 조금 낮추면 됩니다.
export const TONGUE_V_MIN = 90;

export function tongueColorKind(r, g, b) {
  const c = rgbToHsv(r, g, b);                    // 이 점의 색을 HSV로 바꿔서
  if (c.v < TONGUE_V_MIN) return 0;               // 너무 어두우면(입 안 그늘) 혀로 보지 않음
  // (1) 붉은 혀 — 빨강은 색상환의 양쪽 끝(0 근처와 180 근처)에 걸쳐 있어서 두 군데를 봅니다
  if (c.s >= 60 && c.v >= 50 && (c.h <= 12 || c.h >= 160)) return 1;
  // (2) 흰 백태 — 색기가 거의 없고(선명함 낮음) 밝은 점
  if (c.s <= 60 && c.v >= 130) return 2;
  // (3) 누런 백태 — 노랑~베이지 계열
  if (c.h >= 13 && c.h <= 35 && c.s >= 30 && c.s <= 180 && c.v >= 80) return 3;
  return 0;                                       // 셋 다 아니면 혀가 아님
}

// ── 혀 색인지만 간단히(참/거짓) — 종류가 필요 없을 때 씀 ──
export function isTongueColor(r, g, b) {
  return tongueColorKind(r, g, b) !== 0;          // 0이 아니면 셋 중 하나에 걸린 것
}

// ── ★★ 좌우 방향 맞추기 (7번 과일 분류 = 혀 좌우에서 씀) ★★ ──
// 웹캠 화면은 CSS로 거울처럼 뒤집어 보여주지만, <video> 안에 담긴 "진짜 그림"은 뒤집히지 않은 원본입니다.
// 카메라는 나를 마주 보고 있으므로 → 내가 혀를 몸 기준 "왼쪽"으로 내밀면 원본 그림에서는 "오른쪽 절반"에 나타나요.
// (원본 파이썬 tongue_direction_test.py는 cv2.flip으로 거울을 만든 뒤 쟀기 때문에 그림 왼쪽 = 몸 왼쪽이었습니다.
//  그 실측값 balance +0.17(왼쪽) / −0.19(오른쪽)을 그대로 쓰려면 여기서 좌우를 맞춰 줘야 합니다.)
// ⚠ 실제 테스트에서 좌우가 반대로 나오면 이 값 하나만 false로 바꾸면 됩니다.
export const MIRROR_LR = true;


// ── ★ 핵심: 웹캠 그림에서 "입 안"을 들여다보고 혀 픽셀을 세기 ──
// video  = 웹캠 <video> 요소
// lipPts = 입술 안쪽 둘레 20개 점(영상 기준 0~1)
// wantPaint = 혀로 잡힌 점들을 색칠한 그림도 만들까? (평소엔 false — 만드는 데 시간이 걸려서
//             게임 중에는 안 만듭니다. 인식이 이상할 때 눈으로 확인하려면 true로 부르면 돼요)
// 돌려주는 것: { ratio(혀 비율 0~1), mouthCount(입 안 점 수), tongueCount(혀로 본 점 수),
//                box(검사한 네모 영역, 영상 픽셀 기준), paint(색칠 그림 — wantPaint일 때만) }
export function scanTongue(video, lipPts, wantPaint) {
  const vw = video.videoWidth;                    // 웹캠 영상의 원래 가로 크기
  const vh = video.videoHeight;                   // 웹캠 영상의 원래 세로 크기
  if (!vw || !vh) return null;                    // 아직 영상이 준비 안 됐으면 그만

  // ① 입술 가장자리를 깎은 "입 안" 다각형 만들기(영상 픽셀 좌표)
  const pts = getMouthPolygon(lipPts, vw, vh);    // 입술 안쪽을 일정 두께로 깎은 검사 영역

  // ② 그 다각형을 감싸는 네모(바운딩 박스) 구하기 — ★ 여기만 검사해야 가볍고 빠름(스펙 §2 주의점 3)
  let minX = pts[0].x, maxX = pts[0].x;           // 가로 최소·최대를 첫 점으로 시작
  let minY = pts[0].y, maxY = pts[0].y;           // 세로 최소·최대도 마찬가지
  for (const p of pts) {                          // 모든 점을 보면서
    if (p.x < minX) minX = p.x;                   // 더 왼쪽이면 갱신
    if (p.x > maxX) maxX = p.x;                   // 더 오른쪽이면 갱신
    if (p.y < minY) minY = p.y;                   // 더 위면 갱신
    if (p.y > maxY) maxY = p.y;                   // 더 아래면 갱신
  }
  const bx = Math.max(0, Math.floor(minX));       // 네모 왼쪽(영상 밖으로 나가지 않게 0 이상)
  const by = Math.max(0, Math.floor(minY));       // 네모 위쪽
  const bw = Math.min(vw, Math.ceil(maxX)) - bx;  // 네모 가로 길이(영상 밖으로 넘지 않게)
  const bh = Math.min(vh, Math.ceil(maxY)) - by;  // 네모 세로 길이
  if (bw < 3 || bh < 3) return null;              // 입을 거의 다물어 너무 작으면 검사 안 함

  // ③ 웹캠 그림에서 그 네모만 잘라서 작업 도화지에 그리기
  fitCanvas(workCv, bw, bh);                      // 도화지를 네모 크기로
  workCtx.drawImage(video, bx, by, bw, bh, 0, 0, bw, bh); // 영상의 그 부분만 그대로 복사
  const img = workCtx.getImageData(0, 0, bw, bh); // 그 그림의 점들을 숫자로 읽어옴(빨강·초록·파랑·투명도 4개씩)

  // ④ 같은 크기 도화지에 "입 안 모양"만 하얗게 칠하기 (= 원본 파이썬의 fillPoly 마스크)
  fitCanvas(maskCv, bw, bh);                      // 마스크 도화지도 같은 크기로
  maskCtx.clearRect(0, 0, bw, bh);                // 지난 프레임 그림 지우기
  maskCtx.beginPath();                            // 다각형 그리기 시작
  for (let i = 0; i < pts.length; i++) {          // 20개 점을 순서대로
    const x = pts[i].x - bx;                      // 네모 안에서의 위치로 바꾸고(왼쪽 위가 0,0이 되게)
    const y = pts[i].y - by;
    if (i === 0) maskCtx.moveTo(x, y);            // 첫 점은 붓 옮기기
    else maskCtx.lineTo(x, y);                    // 나머지는 선으로 잇기
  }
  maskCtx.closePath();                            // 다각형 닫기
  maskCtx.fillStyle = "#fff";                     // 안쪽을 흰색으로
  maskCtx.fill();                                 // 칠하기 = 여기가 "입 안"
  const mask = maskCtx.getImageData(0, 0, bw, bh); // 마스크도 숫자로 읽어옴

  // ⑤ 입 안의 점들을 하나씩 보며 혀 색인지 세고, 혀면 색칠해 두기
  const out = wantPaint ? paintCtx.createImageData(bw, bh) : null; // 색칠이 필요할 때만 빈 그림 준비(전부 투명 상태)
  let mouthCount = 0;                             // 입 안에 있던 점의 수
  let redCount = 0;                               // 그중 붉은 혀로 본 점
  let whiteCount = 0;                             // 흰 백태로 본 점
  let yellowCount = 0;                            // 누런 백태로 본 점
  let leftCount = 0;                              // ★ 혀 점 중 "내 몸 기준 왼쪽"에 있던 수 (7번 혀 좌우용)
  let rightCount = 0;                             // ★ 혀 점 중 "내 몸 기준 오른쪽"에 있던 수
  const halfX = bw / 2;                           // 검사 네모의 가로 한가운데 = 입의 중앙 세로선(원본 파이썬의 mid_x와 같은 위치)
  for (let i = 0; i < bw * bh; i++) {             // 네모 안의 모든 점을 하나씩
    const k = i * 4;                              // 한 점당 숫자가 4개(R,G,B,투명도)라 4를 곱해 위치를 찾음
    if (mask.data[k + 3] < 128) continue;         // 마스크가 비어 있으면(입 안이 아니면) 건너뜀
    mouthCount++;                                 // 입 안 점 하나 셈
    const kind = tongueColorKind(img.data[k], img.data[k + 1], img.data[k + 2]); // 이 점이 무슨 색으로 잡히나?
    if (kind === 0) continue;                     // 혀가 아니면 다음 점으로
    if (kind === 1) redCount++;                   // 붉은 혀로 셈
    else if (kind === 2) whiteCount++;            // 흰 백태로 셈
    else yellowCount++;                           // 누런 백태로 셈
    // ★ 좌우 나누기 — 혀로 잡힌 점만 계산해서(모든 점마다 하지 않아 가볍게) 어느 쪽 절반인지 셈
    const imgRight = (i % bw) >= halfX;           // 이 점이 "영상 그림"의 오른쪽 절반에 있나
    if (MIRROR_LR ? imgRight : !imgRight) leftCount++;  // 거울 보정: 영상 오른쪽 = 내 몸 왼쪽
    else rightCount++;                            // 반대쪽은 내 몸 오른쪽
    if (!out) continue;                           // 색칠이 필요 없으면 세기만 하고 다음 점으로
    // ★ 어떤 색 범위로 잡혔는지 눈으로 구분되게 서로 다른 색으로 칠함(무엇이 잡히는지 진단하려고)
    if (kind === 1) {                             // 붉은 혀 → 자홍색
      out.data[k] = 255; out.data[k + 1] = 0; out.data[k + 2] = 255; // 빨강+파랑 = 자홍
    } else if (kind === 2) {                      // 흰 백태 → 하늘색
      out.data[k] = 0; out.data[k + 1] = 200; out.data[k + 2] = 255;
    } else {                                      // 누런 백태 → 노란색
      out.data[k] = 255; out.data[k + 1] = 230; out.data[k + 2] = 0;
    }
    out.data[k + 3] = 150;                        // 반투명(밑의 진짜 혀도 비쳐 보이게)
  }
  if (out) {                                      // 색칠 그림을 만들었다면
    fitCanvas(paintCv, bw, bh);                   // 색칠 도화지 크기 맞추고
    paintCtx.putImageData(out, 0, 0);             // 색칠 결과를 도화지에 올리기
  }

  const tongueCount = redCount + whiteCount + yellowCount; // 혀로 본 점 = 셋을 합친 것
  return {                                        // 결과 한 묶음으로 돌려주기
    ratio: mouthCount > 0 ? tongueCount / mouthCount : 0, // ★ 혀 비율 = 혀 점 ÷ 입 안 점 (원본의 tongue_ratio)
    mouthCount: mouthCount,                       // 입 안 점 수
    tongueCount: tongueCount,                     // 혀 점 수
    redCount: redCount,                           // (진단용) 붉은 혀로 잡힌 점 수
    whiteCount: whiteCount,                       // (진단용) 흰 백태로 잡힌 점 수
    yellowCount: yellowCount,                     // (진단용) 누런 백태로 잡힌 점 수
    leftCount: leftCount,                         // ★ 혀 점 중 내 몸 기준 왼쪽 (7번 혀 좌우 — balance 계산용)
    rightCount: rightCount,                       // ★ 혀 점 중 내 몸 기준 오른쪽
    box: { x: bx, y: by, w: bw, h: bh },          // 검사한 네모(화면에 겹쳐 그릴 때 필요)
    paint: out ? paintCv : null,                  // 혀를 색칠해 둔 도화지(만들었을 때만)
  };
}
