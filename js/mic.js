// ═══════════════════════════════════════════════
// mic.js — 마이크로 "지금 소리가 얼마나 큰가"를 재는 공용 도구
//   · 9번 게임 "기침 볼링"(기침하기)이 씁니다 — ★이 프로젝트에서 마이크를 쓰는 첫 게임이에요
//     (1~8번은 전부 카메라로 얼굴·혀를 봤는데, 이 게임만 소리를 듣습니다)
//   · Web Audio API라는 웹 표준 기술을 씁니다: 마이크 소리를 잘게 떠서 그 크기를 계산해요
//   · 이 파일은 "소리 크기"만 잽니다. 기침인지 아닌지 판단하는 일은 다음 단계(스펙 2단계)에서 합니다
// ═══════════════════════════════════════════════

// ── 소리를 재는 값들 (스펙 §6 "조정 가능 — 테스트 후 튜닝") ──
const FFT_SIZE = 2048;        // 한 번에 들여다보는 소리 조각의 길이(약 43밀리초)
                              //   ★1024(21밀리초)로 시작했다가 올렸습니다: 화면이 초당 30번만 그려지면 프레임 사이가 33밀리초라
                              //   21밀리초 창으로는 그 사이 소리를 통째로 놓칠 수 있어요(기침은 순식간이라 치명적).
                              //   43밀리초면 프레임끼리 겹쳐서 빠뜨리는 구간이 없습니다(검증에서 발견)
const DB_FLOOR = 60;          // 소리 크기를 0~100점으로 바꿀 때의 바닥(−60dB = 0점, 0dB = 100점)
                              //   ★왜 이렇게 하나: 원래 값(0~1)을 그대로 쓰면 말소리가 0.05처럼 아주 작은 숫자라
                              //   막대가 거의 안 움직여요. 사람 귀가 느끼는 방식(dB)으로 바꾸면
                              //   조용함 0~15 / 말소리 40~55 / 기침 75~95 처럼 시원하게 벌어집니다
const PEAK_HOLD_SEC = 1.2;    // "가장 컸던 소리" 표시를 이만큼 붙잡아 둠(기침한 순간의 크기를 눈으로 볼 시간)
const PEAK_FALL = 40;         // 그 뒤로는 1초에 이만큼씩 스르르 내려옴

// ── ★ 기침 판정 값 (스펙 2단계) ──
// 기침 = "짧고 크게 터졌다가 금방 잦아드는 소리". 말소리·노래는 완만하게 커지고 길게 이어져서 걸러집니다.
// ★ 아래 세 문턱은 "캘리브레이션 전 기본값"이에요 — 마이크 감도가 기기마다 달라서, 스펙 3단계 연습(캘리브레이션)이
//   "이 사람·이 마이크"의 배경 소음과 기침 크기를 재서 아래 setCoughThresholds로 개인 기준으로 바꿔 줍니다(2026-08-06 연결).
const COUGH_ONSET    = 55;    // 소리가 이만큼 커지면 "폭발" 후보 시작(0~100점 기준)
const COUGH_END      = 45;    // 이 아래로 내려오면 폭발이 끝난 것으로 봄(들어갈 때와 나올 때 문턱을 다르게 = 떨림 방지. 이 프로젝트의 다른 판정들과 같은 방식)
const COUGH_PEAK_MIN = 65;    // 폭발의 최고점이 이 이상이어야 기침으로 인정(소곤소곤한 소리는 제외)

// ── ★ 지금 실제로 쓰는 세 문턱 (처음엔 위 기본값과 같고, 캘리브레이션이 개인 값으로 바꿔 줌) ──
let curOnset   = COUGH_ONSET;   // 지금 쓰는 "폭발 시작" 문턱
let curEnd     = COUGH_END;     // 지금 쓰는 "폭발 끝" 문턱
let curPeakMin = COUGH_PEAK_MIN; // 지금 쓰는 "기침 인정선"(최고점이 이 이상이어야 인정)

// ── ★ 판정 문턱 바꾸기 (main.js의 캘리브레이션이 부름 — 스펙 3단계) ──
// thr = { onset, end, peakMin } 세 값 묶음. null을 주면 위 기본값으로 되돌립니다.
export function setCoughThresholds(thr) {
  if (!thr) {                                      // 되돌리기라면
    curOnset = COUGH_ONSET;                        // 셋 다
    curEnd = COUGH_END;                            // 기본값으로
    curPeakMin = COUGH_PEAK_MIN;                   // 복원
    return;
  }
  curOnset = thr.onset;                            // 폭발 시작 문턱 교체
  curEnd = thr.end;                                // 폭발 끝 문턱 교체
  curPeakMin = thr.peakMin;                        // 기침 인정선 교체
}
const COUGH_RISE     = 20;    // ★핵심: 0.15초 전보다 이만큼 "갑자기" 커져야 폭발로 봄 — 말소리는 완만히 커져서 여기서 걸립니다
const RISE_BACK_SEC  = 0.15;  // 얼마 전의 크기와 견줄지
const COUGH_DROP     = 25;    // ★폭발이 "끝났다"고 보는 또 하나의 기준: 최고점보다 이만큼 내려오면 끝
                              //   (에어컨·TV 소리로 배경이 45 위인 방에서는 절대 문턱만으로는 폭발이 영영 안 끝나
                              //    기침이 전부 "말소리"로 버려졌어요 — 검증에서 발견)
const DROP_MIN_SEC   = 0.15;  // 단, 위 기준은 폭발이 시작되고 이만큼 지난 뒤부터만 씀
                              //   (바로 적용하면 아주 큰 소리가 1~2프레임 만에 끝난 것으로 처리돼 "너무 짧다"로 거절됐음)
                              //   (절대 문턱 45만 쓰면, 에어컨·TV 소리로 배경이 45 위인 방에서는 폭발이 영영 안 끝나
                              //    전부 "말소리"로 버려지고 판정이 먹통이 됐습니다 — 검증에서 발견)
const COUGH_MAX_SEC  = 0.7;   // 폭발이 이보다 길게 이어지면 말·노래 같은 "지속음"으로 보고 무시(스펙 §2 "피크가 짧아야 인정")
const COUGH_MIN_SEC  = 0.05;  // 이보다 짧으면 딸깍 잡음(책상 두드림·마이크 툭 침)으로 보고 무시
                              //   ★위에서 소리 조각을 43밀리초로 넓혔기 때문에 진짜 기침은 항상 2프레임 이상 잡혀 여기 안 걸립니다.
                              //   반대로 0.02로 낮추면 1프레임짜리 딸깍 잡음까지 기침으로 세어 버려요(검증에서 발견)
const COUGH_REST_SEC = 1.0;   // 한 번 인정한 뒤 이만큼은 다시 안 셈(스펙 §2 디바운스 — 기침 한 번의 여운·연달아 나오는 콜록이 여러 번으로 세지지 않게)
const HIST_SEC       = 0.6;   // 최근 소리 크기를 이만큼만 기억(위 "0.15초 전"을 찾는 데 씀)
const QUIET_WAIT_MAX = 1.5;   // 지속음으로 판단한 뒤 "잦아들기"를 기다리는 최대 시간(초) — 시끄러운 방에서 영영 안 잦아들어도 여기서 풀림
const ONSET_LOCK_SEC = 0.25;  // 소리 하나를 걸러낸 뒤 아주 잠깐 쉼 — 같은 소리가 프레임마다 다시 잡히는 걸 막습니다
                              //   (이 잠금이 없으면 소리 하나가 기록에 5~9번 쌓여 말소리 판단이 엉망이 됐어요 — 검증에서 발견)
// ★ 말소리 억제(스펙 §2 "말소리·지속음은 걸러야 함"): 말은 음절마다 소리가 오르내려서 짧은 폭발이 줄줄이 생깁니다.
//   기침은 디바운스(1초) 때문에 이 창에 많아야 2번이라, 아래 조건으로 말과 기침이 갈립니다.
const CHATTER_WIN_SEC = 1.5;  // 최근 이 시간 안에
const CHATTER_MAX     = 3;    // 폭발이 이미 이만큼 있었으면(=그다음 것부터) 말소리로 보고 아예 시작하지 않음
                              //   ★기침은 디바운스 1초 때문에 이 창에 많아야 2번이라 안 걸립니다

// ── 마이크 상태 ──
let audioCtx = null;          // 소리를 다루는 작업장(AudioContext)이 여기 담김
let analyser = null;          // 소리 크기를 재 주는 도구(AnalyserNode)
let buf = null;               // 소리 조각을 담아 올 그릇(위 FFT_SIZE 칸짜리 숫자 목록)
let micReady = false;         // 마이크 준비가 끝났는가
let micLoading = false;       // 지금 권한을 묻는 중인가(두 번 물어보지 않게)
let micDenied = false;        // 사용자가 마이크를 "허용 안 함"으로 막았는가
let micFailed = false;        // 그 밖의 이유로 실패했는가(마이크가 아예 없는 경우 등)

// ── 잰 결과 ──
let level = 0;                // 지금 소리 크기(0~100점)
let peak = 0;                 // 최근 가장 컸던 소리(0~100점 — 잠깐 붙잡아 뒀다가 내려옴)
let peakHold = 0;             // 그 "붙잡아 두는" 시간이 얼마나 남았나(초)
let rawRms = 0;               // 원본 소리 크기(0~1 — 진단용으로 값 상자에 같이 보여줌)

// ── 기침 판정 상태 (스펙 2단계) ──
let micT = 0;                 // 마이크가 켜진 뒤 흐른 시간(초) — 폭발이 얼마나 이어졌는지 재는 시계
let hist = [];                // 최근 소리 크기 기록 [{t: 시각, lv: 크기}] — "0.15초 전보다 갑자기 커졌나"를 보려고
let burstOn = false;          // 지금 "소리 폭발" 중인가
let burstStart = 0;           // 그 폭발이 시작된 시각
let burstPeak = 0;            // 폭발 중 가장 컸던 크기
let waitQuiet = false;        // 말소리로 판단한 뒤 "소리가 한 번 잦아들 때까지" 새 폭발을 안 잡는 중인가
                              //   (안 그러면 말하는 도중 소리가 오르내릴 때마다 새 폭발로 잡힘)
let waitQuietT = 0;           // 그 기다림이 얼마나 이어졌나(초) — 너무 오래면 강제로 풀어 줌(먹통 방지)
let onsetLockT = 0;           // 방금 걸러낸 소리 때문에 잠깐 쉬는 시간(초)
let burstTimes = [];          // 최근 폭발이 시작된 시각들 — 줄줄이 이어지면 말소리로 봅니다
let lastCoughT = -99;         // 마지막으로 기침을 인정한 시각(디바운스용. 처음엔 아주 옛날로)
let coughTotal = 0;           // 마이크가 켜진 뒤 인정된 기침 총 횟수
let coughEvent = null;        // 이번에 인정된 기침 정보(main이 가져가면 지움)
let rejectEvent = null;       // 방금 "기침이 아니다"로 넘어간 소리의 이유(main이 가져가면 지움)

// ── ★ 마이크 켜기 (표지에서 시작 버튼을 눌렀을 때 main이 부름 — 사용자가 누른 직후여야 브라우저가 허용해 줍니다) ──
export async function startMic() {
  if (micReady || micLoading) return;              // 이미 켰거나 켜는 중이면 할 일 없음
  micLoading = true;                               // 켜는 중 표시
  micDenied = false;                               // ★ 다시 시도하는 참이니 실패 표시를 지움
  micFailed = false;                               //   (안 지우면 허용한 뒤에도 "막혔어요" 안내가 남아요 — 스테이지8에서 겪은 문제)
  try {
    // 브라우저에 "마이크 쓸게요" 요청 — 여기서 권한 팝업이 뜹니다
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        // ★★ 아래 세 가지는 반드시 꺼야 합니다(이 게임의 핵심):
        //   브라우저는 보통 통화용으로 소리를 자동 손질해 주는데, 그러면
        //   큰 기침을 조용하게 눌러 버리고 작은 소리는 키워서 "세기"를 잴 수 없게 돼요.
        //   이 게임은 "얼마나 세게 기침했나"가 점수라서, 손질 없는 날것 소리가 필요합니다.
        echoCancellation: false,                   // 메아리 제거 끄기
        noiseSuppression: false,                   // 잡음 제거 끄기(기침의 "칵" 소리를 잡음으로 오해해 지울 수 있음)
        autoGainControl: false,                    // 자동 볼륨 조절 끄기(가장 중요 — 큰 소리를 눌러 버림)
      },
      video: false,                                // 영상은 여기서 안 씀(카메라는 camera.js가 따로 켬)
    });
    audioCtx = new (window.AudioContext || window.webkitAudioContext)(); // 소리 작업장 만들기
    if (audioCtx.state === "suspended") await audioCtx.resume();         // 잠들어 있으면 깨우기(브라우저 정책)
    const src = audioCtx.createMediaStreamSource(stream);                // 마이크 소리를 작업장으로 들여옴
    analyser = audioCtx.createAnalyser();          // 소리 크기를 재 줄 도구 만들기
    analyser.fftSize = FFT_SIZE;                   // 한 번에 볼 조각 길이 정하기
    src.connect(analyser);                         // 마이크 → 분석기 연결(스피커로는 안 보냄 — 하울링 방지)
    buf = new Float32Array(analyser.fftSize);      // 소리 조각을 담아 올 그릇 준비
    micReady = true;                               // 준비 완료!
    console.log("[mic] 마이크 준비 완료 (자동 볼륨 조절 끔)");
  } catch (e) {
    if (e && (e.name === "NotAllowedError" || e.name === "SecurityError")) {
      micDenied = true;                            // 사용자가 "허용 안 함"을 눌렀거나 브라우저가 막음
    } else {
      micFailed = true;                            // 마이크가 없거나 다른 문제
    }
    console.error("[mic] 마이크를 켤 수 없어요:", e); // 원인을 콘솔에 남김
  }
  micLoading = false;                              // 켜는 중 표시 끝
}

// ── ★ 매 프레임 소리 크기 재기 (게임 루프가 부름. dt = 지난 프레임 이후 흐른 시간(초)) ──
export function updateMic(dt) {
  if (!micReady) return;                           // 마이크가 준비되기 전이면 할 일 없음
  analyser.getFloatTimeDomainData(buf);            // 지금 이 순간의 소리 조각을 그릇에 담아 오기(값은 −1~+1)

  // ① 소리 크기 계산 = 조각의 "제곱 평균 제곱근(RMS)" — 오디오에서 소리 크기를 재는 표준 방법
  let sum = 0;                                     // 제곱을 더할 통
  for (let i = 0; i < buf.length; i++) {           // 조각의 숫자를 하나씩 보며
    sum += buf[i] * buf[i];                        // 제곱해서 더함(음수도 크기로 세려고)
  }
  rawRms = Math.sqrt(sum / buf.length);            // 평균을 내고 제곱근 → 원본 소리 크기(0~1)

  // ② 사람이 느끼는 방식(dB)으로 바꿔 0~100점으로 (위 DB_FLOOR 설명 참고)
  const db = 20 * Math.log10(Math.max(rawRms, 1e-6)); // 0~1 → 데시벨(−120 ~ 0). 0으로 나누지 않게 아주 작은 값으로 바닥을 깔음
  level = Math.max(0, Math.min(100, ((db + DB_FLOOR) / DB_FLOOR) * 100)); // −60dB=0점, 0dB=100점으로 펴기

  // ③ "최근 가장 컸던 소리" 붙잡아 두기 — 기침은 순식간이라 그냥 두면 눈으로 볼 새가 없어요
  if (level >= peak) {                             // 지금 소리가 지금까지보다 크면
    peak = level;                                  // 최고 기록 갱신하고
    peakHold = PEAK_HOLD_SEC;                      // 잠깐 붙잡아 둘 시간을 채움
  } else if (peakHold > 0) {                       // 붙잡아 두는 중이면
    peakHold -= dt;                                // 남은 시간만 줄임(표시는 그대로)
  } else {                                         // 붙잡는 시간이 끝났으면
    peak = Math.max(level, peak - PEAK_FALL * dt); // 스르르 내려옴(지금 소리보다 아래로는 안 감)
  }

  judgeCough(dt);                                  // ★ 이번 소리가 기침인지 살펴보기(스펙 2단계)
}

// ── ★ 기침 판정 (updateMic이 매 프레임 부름) ──
// 흐름: [조용] → 갑자기 커짐 = "폭발 시작" → 폭발이 끝날 때 길이·최고점을 보고 기침인지 결정
function judgeCough(dt) {
  micT += dt;                                      // 시계 진행
  hist.push({ t: micT, lv: level });               // 지금 크기를 기록해 두고
  while (hist.length > 0 && hist[0].t < micT - HIST_SEC) hist.shift(); // 오래된 기록은 버림(0.6초치만 유지)

  // ① "얼마 전"의 소리 크기 찾기 — 갑자기 커졌는지 견줄 상대
  let past = level;                                // 기록이 아직 없으면 지금 값(= 변화 0으로 봄)
  for (let i = hist.length - 1; i >= 0; i--) {     // 최근 기록부터 거슬러 올라가며
    if (hist[i].t <= micT - RISE_BACK_SEC) {       // 0.15초보다 더 전의 기록을 만나면
      past = hist[i].lv;                           // 그때의 크기를 상대로 삼고
      break;                                       // 그만 찾기
    }
  }

  // ② 말소리로 판단한 직후라면 — 소리가 한 번 잦아들 때까지 새 폭발을 안 잡음
  if (waitQuiet) {                                 // 잦아들기를 기다리는 중이면
    waitQuietT += dt;                              // 기다린 시간 누적
    if (level <= curEnd || waitQuietT >= QUIET_WAIT_MAX) { // 조용해졌거나, 너무 오래 기다렸으면
      waitQuiet = false;                           // ★ 다시 들을 준비 완료
    }                                              //   (시간 상한이 없으면 배경이 늘 시끄러운 방에서 영영 안 풀려
    return;                                        //    기침이 하나도 안 잡힙니다 — 검증에서 발견)
  }

  // ③ 폭발이 시작됐나? — "충분히 크다 + 갑자기 커졌다" 둘 다 맞아야 함
  if (!burstOn) {                                  // 아직 조용한 상태라면
    if (onsetLockT > 0) {                          // 방금 소리 하나를 걸러낸 직후라면
      onsetLockT -= dt;                            // 아주 잠깐 쉬었다가(같은 소리를 프레임마다 다시 잡지 않게)
      return;
    }
    if (!(level >= curOnset && level - past >= COUGH_RISE)) return; // 크고 + 급하게 커진 소리가 아니면 볼 것 없음

    while (burstTimes.length > 0 && burstTimes[0] < micT - CHATTER_WIN_SEC) burstTimes.shift(); // 오래된 기록은 버리고
    const recent = burstTimes.length;              // 최근 창에 이미 몇 번 있었나(이번 것 빼고)
    burstTimes.push(micT);                         // ★인정되든 안 되든 모든 소리를 기록 — 인정된 것만 빼면
                                                   //   기침이 한 번 잘못 인정된 순간부터 말소리 판단이 통째로 무력해집니다(검증에서 발견)

    if (micT - lastCoughT < COUGH_REST_SEC - 0.02) { // ⓐ 방금 센 기침의 여운·연달아 나오는 콜록(스펙 §2 디바운스)
                                                   //   ★0.02초 여유를 빼 두는 이유: 시계(micT)를 매 프레임 조금씩 더해 만들다 보니
                                                   //   딱 1초를 재도 0.9999996처럼 아주 살짝 모자라게 나옵니다. 여유가 없으면
                                                   //   1초 간격으로 규칙적으로 기침하는 분의 절반 가까이가 "쉬었다 하세요"로 거절됐어요(검증에서 발견)
      rejectEvent = { reason: "rest", peak: Math.round(level), dur: 0 }; // "잠깐 쉬었다 해요" 안내
      onsetLockT = ONSET_LOCK_SEC;                 //   아주 잠깐만 쉼(길게 쉬면 그 사이의 진짜 기침을 놓쳐요)
      return;
    }
    if (recent >= CHATTER_MAX) {                   // ⓑ 짧은 사이에 소리가 줄줄이면 = 말소리(또는 너무 잦은 기침)
      rejectEvent = {
        reason: micT - lastCoughT < 2 ? "rest" : "long", // 방금 기침을 셌다면 "쉬었다 해요", 아니면 "말소리 같아요"
        peak: Math.round(level), dur: 0,
      };
      onsetLockT = ONSET_LOCK_SEC;                 //   잠깐 쉼(말이 이어지는 동안 계속 기록되며 억제됨)
      return;
    }
    burstOn = true;                                // 폭발 시작!
    burstStart = micT;                             // 시작 시각 기억
    burstPeak = level;                             // 최고점도 여기서부터
    return;
  }

  // ④ 폭발 중 — 최고점을 갱신하며 언제 끝나는지 지켜봄
  burstPeak = Math.max(burstPeak, level);          // 가장 컸던 크기 갱신
  const dur = micT - burstStart;                   // 지금까지 이어진 시간

  if (dur > COUGH_MAX_SEC) {                       // ⓐ 너무 길게 이어지면 = 말·노래 같은 지속음
    burstOn = false;                               // 이 폭발은 버리고
    waitQuiet = true;                              // 소리가 잦아들 때까지 쉬었다가 다시 들음
    waitQuietT = 0;                                // 기다린 시간 0부터
    rejectEvent = { reason: "long", peak: Math.round(burstPeak), dur: dur }; // 왜 안 셌는지 남김(화면 안내용)
    return;
  }
  // ★ 폭발이 끝났는지 두 가지로 봄: 조용해졌거나(절대 문턱), 0.15초 지난 뒤 최고점에서 충분히 꺾였거나(시끄러운 방 대비)
  const ended = level <= curEnd || (dur >= DROP_MIN_SEC && level <= burstPeak - COUGH_DROP);
  if (!ended) return;                              // 아직 이어지는 중 — 끝날 때까지 기다림

  // ⑤ 폭발이 끝났다 — 이제 기침이었는지 결정
  burstOn = false;                                 // 폭발 상태 해제
  if (dur < COUGH_MIN_SEC) {                       // ⓑ 너무 짧으면 딸깍 잡음(책상 소리 등)
    rejectEvent = { reason: "short", peak: Math.round(burstPeak), dur: dur };
  } else if (burstPeak < curPeakMin) {             // ⓒ 최고점이 낮으면 작은 소리(기침 인정 안 함)
    rejectEvent = { reason: "weak", peak: Math.round(burstPeak), dur: dur };
                                                   // (디바운스는 위 ③에서 폭발이 "시작될 때" 이미 걸러서 여기선 볼 필요가 없어요)
  } else {                                         // ⓓ 통과! 기침으로 인정
    lastCoughT = burstStart;                       // ★인정 시각은 소리가 "시작된" 때로 기억 — 끝난 때로 재면
                                                   //   디바운스가 1초가 아니라 "1초 + 소리 길이"가 돼서
                                                   //   1초 간격으로 기침하면 절반이 안 세졌어요(검증에서 발견)
    coughTotal += 1;                               // 총 횟수 +1
    coughEvent = { peak: Math.round(burstPeak), dur: dur, n: coughTotal }; // main이 가져갈 결과
  }
}

// ── ★ 이번에 인정된 기침 가져가기 (main이 매 프레임 부름 — 가져가면 비워집니다) ──
export function takeCough() {
  const e = coughEvent;                            // 있으면 그 정보를
  coughEvent = null;                               // 비우고(같은 기침을 두 번 쓰지 않게)
  return e;                                        // 돌려줌(없으면 null)
}

// ── ★ 방금 "기침이 아니다"로 넘어간 소리의 이유 가져가기 (사용자 확정 2026-08-05: 이유를 화면에 보여주기) ──
export function takeReject() {
  const e = rejectEvent;                           // 있으면 그 정보를
  rejectEvent = null;                              // 비우고
  return e;                                        // 돌려줌(없으면 null)
}

// ── 값 상자·화면 표시용 정보 묶음 (main.js가 읽어 감) ──
export function getMicInfo() {
  return {
    ready: micReady,                               // 마이크 준비가 끝났나
    loading: micLoading,                           // 권한을 묻는 중인가
    denied: micDenied,                             // 사용자가 막았나(안내 문구가 달라짐)
    failed: micFailed,                             // 그 밖의 실패인가
    level: level,                                  // 지금 소리 크기(0~100)
    peak: peak,                                    // 최근 가장 컸던 소리(0~100)
    rms: rawRms,                                   // 원본 값(0~1 — 진단 참고용)
    coughs: coughTotal,                            // 지금까지 인정된 기침 횟수
    listening: burstOn,                            // 지금 "소리 폭발"을 지켜보는 중인가(값 상자 표시용)
    peakMin: curPeakMin,                           // 지금 쓰는 "기침 인정선"(화면의 금색 눈금 자리 — 캘리브레이션 후엔 내 기준)
  };
}

// ── 새 판 시작: 지난 판의 기록·판정 상태 지우기 (main의 startRun이 부름) ──
export function resetMic() {
  peak = 0;                                        // 최고 기록 지우고
  peakHold = 0;                                    // 붙잡아 두는 시간도 처음으로
  hist = [];                                       // 소리 기록도 비우고(지난 판 소리가 이어지지 않게)
  burstOn = false;                                 // 폭발 중이던 것도 취소
  waitQuiet = false;                               // 잦아들기 기다리던 것도 해제
  waitQuietT = 0;                                  // 기다린 시간도 0으로
  onsetLockT = 0;                                  // 잠깐 쉬는 시간도 해제
  burstTimes = [];                                 // 말소리 판단용 폭발 기록도 비움
  burstPeak = 0;                                   // 폭발 최고점도 0부터
  lastCoughT = -99;                                // 디바운스도 풀어 둠(새 판은 첫 기침부터 바로 셈)
  coughTotal = 0;                                  // 이번 판 기침 횟수 0부터
  coughEvent = null;                               // 아직 안 가져간 결과가 있으면 버림
  rejectEvent = null;                              // 안내도 지움
}
