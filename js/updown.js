// ═══════════════════════════════════════════════
// updown.js — 혀 "위/아래"를 학습된 모델(tfjs)로 알아내는 공용 도구
//   · 8번 게임 "점프! 숙여! 러너"(혀 위아래)가 씁니다
//   · 원본 = 옛 3D판에서 웹 실시간 검증을 마친 tongue4 모델·전처리 그대로 이식
//     (embeded/game/adventure/index.html의 scanTongueDir — ★수치·순서를 바꾸면 검증이 무효가 되니 그대로 둘 것)
//   · 모델은 5가지(down/left/neutral/right/up)를 말하지만, 이 게임은 **위/아래/중립만** 씁니다
//     (좌우는 7번 과일 분류가 색 인식으로 담당. 옛 검증에서 좌우 라벨이 반대로 나오는
//      미해결 문제도 있었어서, 좌우 출력은 여기서 아예 버립니다)
// ═══════════════════════════════════════════════

// tfjs 라이브러리는 index.html이 <script>로 먼저 불러옵니다(전역 tf — import가 아님).

// ── 모델·판정 값 (옛 검증에서 쓰던 값 그대로 — §스펙 6 "기존 값 그대로 시작") ──
const UD_CLASSES = ["down", "left", "neutral", "right", "up"]; // ★ 학습 폴더 알파벳순 = 이 순서 고정(바꾸면 판정이 뒤섞임)
const UD_MARGIN = 1.4;        // 입 박스 확대율(학습 데이터 수집 스크립트와 동일)
const UD_INFER_EVERY = 2;     // 몇 번에 1번만 추론(화면 초당 60번 → 추론 30번. 비용 절약)
const UD_CONF = 0.4;          // 이 확신도 이상만 방향으로 인정(낮을수록 민감)
const UD_SMOOTH = 7;          // 최근 N회를 모아 봄(★3 → 7 상향, 2026-08-04 사용자 확정 "차분 판정 세트" —
                              //   3회로는 위↔중립 깜빡임을 못 걸러 "입 벌리면 바로 위" 오판정이 남았음.
                              //   전처리(크롭·해상도)는 검증본 그대로고, 스무딩은 스펙 §6 "기존 값으로 시작"의 튜닝 범위)
const UD_VOTE = 5;            // 그중 이만큼 이상 같은 방향이어야 "위/아래"로 인정(단순 과반보다 엄격한 5/7표)
const UD_CONF_DOWN = 0.3;     // ★ "아래" 전용 확신 문턱(2026-08-05 사용자 확정 — 모델이 아래를 약하게 말해 판정이
                              //   느리다는 피드백. 위는 0.4 그대로라 "벌리면 위" 오판정은 다시 안 생김)
const UD_VOTE_DOWN = 4;       // ★ "아래" 전용 표 수(7회 중 4표 — 위의 5표보다 완화. 위와 같은 이유)
const MOUTH_POINTS = [        // 입 영역 박스용 31개 점(수집 스크립트와 동일 — tongue.js의 INNER_LIP 20점과 다른 목록!)
  61, 146, 91, 181, 84, 17, 314, 405, 321, 375,
  291, 308, 324, 318, 402, 317, 14, 87, 178, 88,
  95, 185, 40, 39, 37, 0, 267, 269, 270, 409, 415];

// ── 모델 상태 ──
let model = null;             // 불러온 tfjs 모델이 여기 담김
let modelReady = false;       // 로드 + 워밍업까지 끝났는가
let modelLoading = false;     // 지금 내려받는 중인가(두 번 시작하지 않게)
let modelFailed = false;      // 로드에 실패했는가(화면 안내용)

// ── 모델에 넣을 128×128 크롭을 만드는 그림판 ──
const cropCanvas = document.createElement("canvas"); // 화면에 안 보이는 작업용 캔버스
cropCanvas.width = 128;                              // 모델 입력 크기(학습과 동일)
cropCanvas.height = 128;
const cropCtx = cropCanvas.getContext("2d", { willReadFrequently: true }); // 픽셀을 자주 읽는다고 미리 알림(빠르게)
cropCtx.imageSmoothingQuality = "high";              // 축소 품질 상향 — 학습 때의 cv2.resize와 최대한 비슷하게(옛 검증 그대로)

// ── 판정 상태 ──
let tick = 0;                 // 몇 번째 부름인지(추론 간격 계산용)
let buf = [];                 // 최근 판정 버퍼("up"/"down"/null — 다수결용)
let udState = 0;              // ★ 다수결까지 거친 최종 판정: +1 위 / −1 아래 / 0 중립·모름
let lastCls = "—";            // 모델이 마지막으로 말한 클래스 원문(값 상자 표시용)
let lastConf = 0;             // 그 확신도(0~1)
let lastCropPx = 0;           // 크롭의 원본 크기(px) — 128보다 작으면 확대돼서 흐림 = "카메라에 가까이" 안내 근거

// ── 모델 내려받기 + 워밍업 (카드8 표지를 열 때 main이 부름 — 약 8.9MB라 미리 시작) ──
export function loadUDModel() {
  if (modelReady || modelLoading) return;         // 이미 됐거나 받는 중이면 할 일 없음
  if (typeof tf === "undefined") {                // tfjs 라이브러리 자체가 안 왔으면(CDN 실패)
    modelFailed = true;                           // 실패로 표시(화면에 안내가 나감)
    console.warn("[updown] tf 없음(CDN 로드 실패)"); // 원인을 콘솔에 남김
    return;
  }
  modelLoading = true;                            // 받는 중 표시
  modelFailed = false;                            // ★ 다시 시도하는 참이니 실패 표시를 지움(검증 확정: 이걸 안 지우면
                                                  //   재시도가 성공해도 화면에 "못 불러왔어요"가 계속 남았음)
  (async () => {                                  // 내려받기는 오래 걸리니 백그라운드로
    try {
      model = await tf.loadGraphModel("tongue4_tfjs/model.json"); // 모델 본체 내려받기(프로젝트에 복사해 둔 것)
      const warm = tf.zeros([1, 128, 128, 3]);    // 첫 추론 워밍업(그래픽카드 준비 — 처음 한 번이 느려서)
      let o = model.execute(warm);                // 빈 그림으로 한 번 돌려보기
      if (Array.isArray(o)) o = o[0];             // 결과가 여러 개면 첫 번째만
      o.dataSync();                               // 계산이 실제로 끝나기를 기다림
      tf.dispose([warm, o]);                      // 워밍업에 쓴 메모리 정리
      modelReady = true;                          // 준비 완료!
      console.log("[updown] 혀 위아래 모델 로드+워밍업 완료");
    } catch (e) {
      modelFailed = true;                         // 실패 표시(화면 안내용)
      console.error("[updown] 모델 로드 실패:", e); // 원인을 콘솔에 남김
    }
    modelLoading = false;                         // 받는 중 표시 끝
  })();
}

// ── 새 판 시작: 지난 판의 판정 기억 비우기 (main의 startRun이 부름) ──
export function resetUD() {
  buf = [];                                       // 다수결 버퍼 비우기(지난 판 판정이 이어지지 않게)
  udState = 0;                                    // 판정도 중립부터
}

// ── ★ 매 프레임 판정 갱신 (main의 게임 루프가 부름) ──
// video = 웹캠 <video>, lm = 얼굴 점 478개 목록(camera.js의 face.lm — 얼굴이 없으면 null)
export function updateUDScan(video, lm) {
  if (!modelReady || !lm) {                       // 모델 준비 전이거나 얼굴이 안 보이면
    udState = 0;                                  // 판정 없음(이전 값을 유지하지 않음 — 안전하게)
    return;                                       // 끝
  }
  const vw = video.videoWidth, vh = video.videoHeight; // 웹캠 영상의 원래 크기
  if (!vw || !vh) return;                         // 영상이 아직 안 왔으면 끝
  tick++;                                         // 부른 횟수 세기
  if (tick % UD_INFER_EVERY !== 0) return;        // 이번 차례는 쉼(직전 판정 그대로 유지 — 비용 절약)

  // ① 입 주변 31개 점으로 네모 박스 만들기(영상 픽셀 좌표)
  let xmin = 1e9, ymin = 1e9, xmax = -1e9, ymax = -1e9; // 네 방향 끝값을 찾을 준비
  for (const i of MOUTH_POINTS) {                 // 31개 점을 하나씩 보면서
    const px = lm[i].x * vw, py = lm[i].y * vh;   // 0~1 좌표 → 픽셀 좌표
    if (px < xmin) xmin = px;                     // 가장 왼쪽 갱신
    if (px > xmax) xmax = px;                     // 가장 오른쪽 갱신
    if (py < ymin) ymin = py;                     // 가장 위 갱신
    if (py > ymax) ymax = py;                     // 가장 아래 갱신
  }
  // ② 박스를 정사각형으로 키우기(긴 변 × 1.4 — 학습 크롭과 동일)
  const cx = (xmin + xmax) / 2, cy = (ymin + ymax) / 2; // 박스 가운데
  const half = Math.max(xmax - xmin, ymax - ymin) * UD_MARGIN / 2; // 정사각형 반 변
  const x1 = Math.max(cx - half, 0), y1 = Math.max(cy - half, 0);  // 영상 밖으로 안 나가게
  const x2 = Math.min(cx + half, vw), y2 = Math.min(cy + half, vh);
  const bw = x2 - x1, bh = y2 - y1;               // 실제 크롭 크기
  if (bw <= 2 || bh <= 2) return;                 // 너무 작으면(이상 상황) 건너뜀
  lastCropPx = Math.round(bw);                    // 원본 크롭 크기 기억(카메라 거리 안내용)

  // ③ 128×128로 좌우 반전해 그리기 — ★학습 데이터가 거울(cv2.flip) 영상이었어서 방향을 맞춰줌
  cropCtx.setTransform(-1, 0, 0, 1, 128, 0);      // 좌우를 뒤집는 변환
  cropCtx.drawImage(video, x1, y1, bw, bh, 0, 0, 128, 128); // 입 주변을 128 크기로 축소해 그림
  cropCtx.setTransform(1, 0, 0, 1, 0, 0);         // 변환 원래대로

  // ④ 모델 추론(입력은 raw 0~255 그대로 — 모델 안에 -1~1로 바꾸는 층이 들어 있음)
  const probs = tf.tidy(() => {                   // tidy = 계산에 쓴 임시 메모리를 자동 정리
    const img = tf.browser.fromPixels(cropCanvas).toFloat().expandDims(0); // 그림 → 숫자 상자 [1,128,128,3]
    let out = model.execute(img);                 // 모델에게 물어보기
    if (Array.isArray(out)) out = out[0];         // 결과가 여러 개면 첫 번째만
    return out.dataSync();                        // 5가지 확률 숫자로 꺼내기
  });

  // ⑤ 가장 확률 높은 클래스 고르기
  let bi = 0;                                     // 가장 높은 칸 번호
  for (let i = 1; i < probs.length; i++) {        // 나머지 칸과 견줘서
    if (probs[i] > probs[bi]) bi = i;             // 더 높으면 갱신
  }
  lastCls = UD_CLASSES[bi];                       // 모델이 말한 클래스(표시용으로 기억)
  lastConf = probs[bi];                           // 그 확신도

  // ⑥ 위/아래만 인정 + 표 모으기(★"차분 판정 세트" — 방향별 문턱: 위 = 확신 0.4·5표 / 아래 = 확신 0.3·4표)
  const decided = (lastCls === "up" && lastConf >= UD_CONF)          // 위는 원래 문턱(0.4)으로
    ? "up"
    : (lastCls === "down" && lastConf >= UD_CONF_DOWN)               // ★ 아래는 완화된 문턱(0.3)으로 인정
    ? "down"
    : null;                                       // 중립·좌우·저확신 = 방향 없음
  buf.push(decided);                              // 이번 판정을 버퍼에 넣고
  if (buf.length > UD_SMOOTH) buf.shift();        // 오래된 것은 버림(최근 7회만)
  let nUp = 0, nDown = 0;                         // 방향별 표 세기
  for (const d of buf) {                          // 버퍼를 돌면서
    if (d === "up") nUp += 1;                     // 위 표
    else if (d === "down") nDown += 1;            // 아래 표
  }
  udState = nUp >= UD_VOTE ? 1                    // ★ 최근 7회 중 5표 이상 "위"여야 위(+1)
          : nDown >= UD_VOTE_DOWN ? -1            // ★ 아래는 4표면 아래(−1) — 아래 판정 느림 보정(2026-08-05)
          : 0;                                    //   그 밖엔 전부 중립(0) 취급 — 깜빡 흔들림은 방향이 못 됨
}

// ── ★ 지금 혀가 어느 쪽인가? (+1 = 위 / 0 = 중립 / −1 = 아래) — 게임 판정이 쓰는 값 ──
export function udDir() {
  return udState;                                 // 다수결까지 거친 값 그대로
}

// ── 값 상자·화면 표시용 정보 묶음 ──
export function getUDInfo() {
  return {
    ready: modelReady,                            // 모델 준비 끝났나
    loading: modelLoading,                        // 내려받는 중인가
    failed: modelFailed,                          // 실패했나(인터넷 안내용)
    cls: lastCls,                                 // 모델이 방금 말한 클래스 원문(up/down/neutral/left/right)
    conf: lastConf,                               // 그 확신도(0~1)
    cropPx: lastCropPx,                           // 크롭 원본 크기(px — 작으면 "가까이 오세요" 안내 근거)
  };
}
