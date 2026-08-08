// ═══════════════════════════════════════════════
// feeding.js — 10번(마지막) 게임 "떠먹여주기"의 진행 순서와 화면을 맡는 파일
//   · 이 게임은 1~9번에서 따로 익힌 동작들을 "한 술을 안전하게 삼키는 순서"로 합치는 마무리입니다
//   · 판정(얼굴·마이크)은 main.js가 하고, 이 파일은 "지금 몇 번째 동작인가"를 기억하고 화면에 보여줍니다
//
// ★★ 이 순서는 게임을 위해 지어낸 것이 아니라 실제 연하재활 기법인 **성문 위 삼킴법(supraglottic swallow)** 입니다:
//    입 벌리기(음식 받기) → 입 다물기(머금기) → 숨 참기(기도 보호) → 턱 당겨 삼킴 → 기침(잔여물 제거)
//    흡인(음식이 기도로 넘어감) 위험이 있는 분께 실제로 가르치는 안전 삼킴 순서예요.
//    그래서 **순서는 절대 바꾸거나 섞으면 안 됩니다**(스펙 §5 — 순서 자체가 임상 프로토콜).
//
// 스펙 1단계(상태 머신 뼈대) + 2단계(하단 5단계 표시줄) + ★3~5단계(판정 연결·숨 참기·전환 완충) — 2026-08-07
//   · 판정은 main.js의 updateFeedingJudge가 하고, 성공하면 이 파일의 feedingStepDone()을 부릅니다
//   · [임시] 자동 진행은 제거됐습니다 — 이제 실제로 동작을 해야 넘어갑니다
// ★ 저작권 주의(다른 스테이지와 같은 원칙): 그림 파일 없이 전부 코드로 그린 오리지널입니다.
// ═══════════════════════════════════════════════

// ── 한 술을 삼키는 다섯 동작 (★순서 고정 — 위에 적은 이유로 랜덤·변경 금지) ──
//   key = 나중에 main.js가 "이 동작은 어떤 판정으로 볼지" 고를 때 쓰는 이름
//   label = 화면 아래 표시줄에 보이는 글자
//   praise = 그 동작을 해냈을 때 띄우는 칭찬 문구(스펙 §3 — 격려 위주)
//   guide = 화면 맨 아래에 뜨는 "지금 뭘 하면 되는지" 안내
//     ★★안내 문구가 곧 인식률입니다(스테이지7의 최대 교훈) — 예를 들어 "턱을 당기세요"라고만 하면
//       고개를 안 움직이고 턱만 집어넣으려 해서 각도가 안 변합니다. "고개를 숙여"를 꼭 같이 적어야 해요
//   hint = 한참(HINT_SEC) 못 넘어갈 때 덧붙이는 도움말 — ★"실패 없음" 원칙이라 게임오버는 없지만,
//     아무 반응 없이 같은 문구만 반복되면 "고장 났나?" 싶어집니다(다른 스테이지에는 다 있는 되먹임)
export const FEED_STEPS = [
  { key: "open",    label: "입 벌리기",    praise: "좋아요! 한 술 받았어요",
    guide: "입을 크게 아~ 벌려 주세요",
    hint: "조금만 더 크게 아~ 벌려 보세요" },                                    // ① 음식 받기
  { key: "close",   label: "입 다물기",    praise: "잘하셨어요~ 꼭 머금었어요",
    guide: "입을 다물고 꼭 머금어 주세요",
    hint: "입술을 붙여 꼭 다물어 보세요" },                                      // ② 머금기(음식이 새지 않게)
  // ③ 기도 보호(이 게임의 핵심 안전장치) — ★시간을 세지 않고 안내만 한 뒤 곧바로 ④로 넘어갑니다
  //   praise가 칭찬이 아니라 "이어서 삼키라"는 신호인 이유: 숨을 참은 그 상태로 삼켜야 기법이 성립해서,
  //   여기서 흐름이 끊기면 안 됩니다(사용자 피드백 "바로 고개 끄덕 삼키기로 넘어가면 좋겠어")
  { key: "hold",    label: "숨 참기",      praise: "참은 채로 — 이제 꿀꺽 삼켜요!",
    guide: "숨을 들이쉬고 멈춘 채로 기다려요",
    hint: "숨을 멈추고 잠깐만 기다려 주세요" },
  { key: "swallow", label: "턱 당겨 꿀꺽", praise: "꿀꺽! 아주 좋아요",
    guide: "고개를 숙여 턱을 목 쪽으로 당기고 꿀꺽!",
    hint: "고개를 조금 더 깊이 숙여 보세요" },                                   // ④ 턱을 당긴 채 삼키기
  { key: "cough",   label: "기침",         praise: "참 잘했어요! 깨끗해졌어요",
    guide: "콜록! 하고 기침해 주세요",
    hint: "조금 더 시원하게 콜록! 해보세요" },                                   // ⑤ 남은 것 뱉어내기
];

const SPOONS_TOTAL = 5;       // 총 다섯 술을 먹으면 클리어(스펙 §1 — 기침도 한 술당 1번이라 총 5번, 임상 안전 10회 이내)
// ★"숨 참기" 안내를 보여주고 다음으로 넘어가기까지의 시간(초)
//   ★사용자 확정 2026-08-07(변경): 처음엔 "입 다문 채 2초 유지"로 만들었는데, **2초를 세는 동안 숨 참기와 삼키기가 끊겨서**
//     타이밍이 어색했습니다. 그래서 **세지 않고 "숨을 참으세요"만 알려준 뒤 곧바로 턱 당겨 삼키기로** 넘어갑니다.
//     ★임상적으로도 이쪽이 맞습니다 — 성문 위 삼킴법은 "숨을 참은 그 상태로 삼키는" 것이라
//       숨 참기와 삼키기 사이에 기다림이 끼면 오히려 기법이 끊깁니다.
//   main.js가 시간을 재고, 이 파일은 안내를 크게 보여 줍니다. 두 곳이 같은 값을 써야 해서 여기서 내보냅니다
export const FEED_HOLD_SHOW_SEC = 1.3;
const STEP_FLASH = 1.0;       // 한 동작을 해냈을 때 칭찬 문구가 떠 있는 시간(초)
const GAP_SEC = 3.0;          // 한 술을 다 삼킨 뒤 다음 술까지 쉬는 시간(초 — 스펙 §6 "3~5초". 기침을 연달아 하지 않게 하는 임상 안전 간격이기도 해요)
const LOCK_SEC = 1.0;         // ★한 동작을 해낸 뒤 다음 판정을 잠깐 쉬는 시간(초 — 스펙 §2 "상태 전환 시 1~2초 판정 쉬기")
                              //   없으면 앞 동작의 여운이 다음 동작으로 바로 이어집니다. 예를 들어 "입 다물기"를 해낸 순간
                              //   입은 이미 다물어져 있으니 "숨 참기"가 그 자리에서 시작돼 버려요. 칭찬 문구를 읽을 시간이기도 합니다

// ── 지금 상태 ──
let stepIdx = 0;              // 지금 몇 번째 동작인가(0~4 — FEED_STEPS의 자리 번호)
let spoon = 1;                // 지금 몇 술째인가(1~5)
let mode = "play";            // 진행 상태: "play"(동작을 기다리는 중) / "gap"(한 술 삼키고 쉬는 중) / "victory"(다 먹음)
let flashT = 0;               // 칭찬 문구가 남은 시간(초)
let flashMsg = "";            // 그때 띄울 칭찬 문구
let gapT = 0;                 // 쉬는 시간이 흐른 시간(초)
let lockT = 0;                // 판정을 잠깐 쉬는 남은 시간(초 — 위 LOCK_SEC 참고)
let doneSteps = 0;            // 이번 술에서 지금까지 끝낸 동작 수(0~5 — 표시줄의 체크 개수)
let stepT = 0;                // 지금 동작을 붙잡고 있은 시간(초 — 오래 걸리면 도움말을 덧붙이려고)
let slowT = 0;                // ★이번 판에서 "가장 오래 붙잡힌" 동작이 걸린 시간(초)
let slowStep = null;          // ★그 동작의 이름 — 클라우드 stuck_step(막힌 지점)에 남깁니다. 다섯 중 무엇이 어려운지가 곧 치료 방향이라서
let micOk = true;             // 마이크가 쓸 수 있는 상태인가(main.js가 알려 줌 — 기침 차례에 안내를 띄우려고)
let micDenied = false;        // 마이크를 "차단"으로 막아 둔 상태인가(안내 문구가 달라져요)

const HINT_SEC = 6.0;         // 한 동작을 이만큼(초) 못 넘기면 도움말을 덧붙임

// ── ★스펙 9단계 다듬기: 단계 성공 반짝 ──
//   스펙 §3의 "성공 이펙트: 단계마다 부드러운 반짝"이 그동안 빠져 있었습니다.
//   해낸 동작의 칸에서 금빛 조각이 톡 퍼져요 — 체크만 조용히 바뀌는 것보다 "해냈다"가 확실해집니다
const SPARK_SEC = 0.6;        // 반짝이 보이는 시간(초)
const SPARK_N = 10;           // 조각 개수(★너무 늘리면 스펙 §3의 "화면 요소 최소화"에 어긋나요)
let sparkSlot = -1;           // 어느 칸에서 반짝일지(0~4. −1 = 없음)
let sparkT = 0;               // 반짝이 남은 시간(초)

// ── ★스펙 6단계: 숟가락 + 팔 연출 ──
//   팔이 "펴지듯" 숟가락이 오른쪽 바깥에서 입으로 다가오고, "굽혀지듯" 물러납니다(누가 옆에 앉아 떠먹여주는 구도).
//   ★관절을 계산하지 않습니다(스펙 §1) — 팔+숟가락을 한 덩어리로 두고 위치와 기울기만 부드럽게 옮겨요.
//   armT = 숟가락이 어디까지 왔나: 0 = 화면 밖(오른쪽), 1 = 입에 닿음
let armT = 0;                 // 지금 위치
let armFrom = 0;              // 이번 움직임의 출발 위치
let armTo = 0;                // 이번 움직임의 도착 위치
let armProg = 1;              // 이번 움직임의 진행도(0~1. 1 = 다 왔음)
let armDur = 0.6;             // 이번 움직임에 걸리는 시간(초 — 멀수록 길게)
let animT = 0;                // 장식용 시계(김이 살랑거리는 데 씀)
let swallowT = 0;             // "꿀꺽!" 효과가 남은 시간(초)
let smX = 0, smY = 0, smHas = false; // 부드럽게 만든 입 위치(랜드마크가 미세하게 떨려서 숟가락이 덜덜거리지 않게)

const ARM_MIN_SEC = 0.35;     // 아주 짧게 움직일 때의 시간(초)
const ARM_SPAN_SEC = 1.10;    // 거리에 비례해 더해지는 시간(초) — 멀리 갈수록 천천히 크게 움직여요
                              //   ★0.85 → 1.10으로 늦춤: 가장 긴 움직임(화면 밖 → 입 앞)이 약 1.14초가 되어
                              //   "휙" 오지 않고 "스으윽" 다가옵니다(스펙 §1이 특히 강조한 부분).
                              //   ⚠더 늦추면 안 됩니다 — 숟가락이 입에 들어가고 빠져나오는 움직임은
                              //   전환 완충(LOCK_SEC 1초) 안에 끝나야 다음 동작 안내와 어긋나지 않아요
const SWALLOW_SEC = 0.7;      // "꿀꺽!" 효과가 보이는 시간(초)

// ── ★스펙 7단계: 피날레(다섯 술 완주 축하) ──
//   사용자 확정 2026-08-07 = "빈 그릇 + 폭죽" — 다 비운 죽 그릇이 떠오르고 그 위로 폭죽이 터집니다
//   ★마지막 스테이지라 다른 카드(폭죽 3초)보다 조금 더 길고 풍성하게(스펙 §1)
const VICTORY_SEC = 3.6;      // 축하 연출 시간(초) — 이 시간이 지나면 main이 완료 카드를 엽니다
let victoryT = 0;             // 축하가 흐른 시간(초)
let fireworks = [];           // 폭죽 조각들 [{rx, ry, vx, vy, life, color}] — ★좌표는 화면 비율(창 크기가 바뀌어도 안전)
let fwTimer = 0;              // 다음 폭죽 한 발까지 남은 시간(초)
let eaten = 0;                // 지금까지 다 먹은 술 수(0~5) — 위쪽 죽 그릇이 줄어드는 그림에 씀
let runT = 0;                 // 이번 판에 걸린 시간(초) — 재활량 기록(스펙 §5 "완주 횟수·소요 시간")

// 지금 상황에서 숟가락이 있어야 할 자리 (스펙 §1의 "숟가락 연출과 동작의 연결" 그대로)
function armTarget() {
  if (mode === "gap" || mode === "victory") return 0;   // 한 술을 마쳤으면 팔이 굽혀지며 화면 밖으로
  if (stepIdx === 0) return 0.72;                       // ① 입 벌리기: 입 앞까지 다가와서 기다림
  if (stepIdx === 1) return 1.00;                       // ② 입 다물기: 입에 쏙 넣은 채로
  return 0.55;                                          // ③④⑤ 숨 참기·꿀꺽·기침: 숟가락은 빠져나와 옆에서 대기
}

// 가속했다가 감속하는 곡선 — 기계적으로 뚝뚝 움직이지 않고 "스으윽" 움직이게(스펙 §1 ★중요)
function easeInOut(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

// ── 새 판 시작 (main의 startRun이 부름) ──
export function resetFeeding() {
  stepIdx = 0;                // 첫 동작(입 벌리기)부터
  spoon = 1;                  // 첫 술부터
  mode = "play";              // 동작을 기다리는 상태로
  flashT = 0; flashMsg = "";  // 칭찬 문구도 지우고
  gapT = 0;                   // 쉬는 시계도 0부터
  lockT = 0;                  // 판정 쉬는 시간도 없이
  stepT = 0;                  // 동작을 붙잡고 있은 시간도 0부터(도움말 숨김)
  doneSteps = 0;              // 체크 표시도 없애고 시작
  armT = 0; armFrom = 0; armTo = 0; armProg = 1; // 숟가락·팔도 화면 밖에서 새로 시작
  swallowT = 0;               // 꿀꺽 효과도 지우고
  smHas = false;              // 부드럽게 만든 입 위치도 처음부터 다시 잡게
  victoryT = 0;               // 축하 시간도 0부터
  fireworks = []; fwTimer = 0; // 폭죽도 치우기(지난 판 것이 남지 않게)
  sparkSlot = -1; sparkT = 0; // 단계 성공 반짝도 지우기
  eaten = 0;                  // 다 먹은 술 수도 0부터(위쪽 죽 그릇이 가득 찬 상태로)
  runT = 0;                   // 이번 판 소요 시간도 0부터
  slowT = 0; slowStep = null; // 막힌 지점 기억도 지우기(지난 판의 것이 새 판 기록에 섞이지 않게)
}

// ── 폭죽 한 발: 조각 24개를 사방으로 퍼뜨리기(좌표는 화면 비율 — 창 크기가 바뀌어도 안전) ──
function spawnFirework() {
  const cx = 0.2 + Math.random() * 0.6;          // 터지는 자리(가로 20~80%)
  const cy = 0.12 + Math.random() * 0.22;        // 터지는 높이(화면 위쪽)
  const colors = ["#ffd54f", "#ff8787", "#74c0fc", "#8ce99a", "#f6f7f9"]; // 금·빨강·파랑·초록·흰색
  const color = colors[Math.floor(Math.random() * colors.length)]; // 이 발의 색 하나 고르기
  for (let i = 0; i < 24; i++) {                 // 조각 24개를
    const a = (Math.PI * 2 * i) / 24 + Math.random() * 0.2; // 사방 각도로(살짝 랜덤)
    const sp = 0.10 + Math.random() * 0.16;      // 퍼지는 속도(비율/초)
    fireworks.push({
      rx: cx, ry: cy,                            // 시작 자리
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, // 퍼지는 속도
      life: 0.9 + Math.random() * 0.6,           // 수명(초)
      color: color,                              // 색
    });
  }
}

// ── 마이크 상태를 main.js가 알려 줌 ──
//   ★마지막 동작이 기침이라, 마이크가 막혀 있으면 아무리 기침해도 안 넘어갑니다.
//     그때 이유를 안 알려 주면 "고장 났다"로만 보여요(검증에서 "안내 0"으로 지적된 부분)
export function setFeedingMic(ready, denied) {
  micOk = ready;              // 쓸 수 있는 상태인가
  micDenied = denied;         // 막아 둔 것인가(그러면 푸는 방법을 알려 줘야 해요)
}

// ── ★ 지금 동작을 해냈다! (main.js의 판정이 부릅니다 — 스펙 3단계) ──
export function feedingStepDone() {
  if (mode !== "play") return false;             // 쉬는 중·다 먹은 뒤에는 안 받음
  if (lockT > 0) return false;                   // ★방금 해낸 직후에는 잠깐 안 받음(스펙 §2 — 앞 동작의 여운이 다음 판정에 걸리지 않게)
  // ★"숨 참기" 다음만 완충을 아주 짧게 둡니다 — 숨을 참은 그 상태로 바로 삼켜야 하는데
  //   여기서 1초를 기다리게 하면 참았던 숨이 풀려 기법이 끊깁니다(사용자 피드백)
  lockT = FEED_STEPS[stepIdx].key === "hold" ? 0.25 : LOCK_SEC;
  // ★"어느 동작에서 가장 오래 붙잡혔나" 기억해 두기 — 클라우드 stuck_step(막힌 지점)에 남깁니다.
  //   다섯 동작 중 무엇이 어려운지가 곧 치료 방향이라, 대시보드에서 보고 싶은 값입니다.
  //   ⚠"숨 참기"는 판정 없이 안내만 1.3초 띄우고 넘어가므로 늘 비슷하게 걸립니다 — 막힌 게 아니라서 셈에서 뺍니다.
  if (FEED_STEPS[stepIdx].key !== "hold" && stepT > slowT) {
    slowT = stepT;                               // 지금까지 중 가장 오래 걸린 시간
    slowStep = FEED_STEPS[stepIdx].label;        // 그 동작의 이름(사람이 읽는 말 그대로)
  }
  stepT = 0;                                     // 새 동작이니 "붙잡고 있은 시간"도 0부터(도움말도 다시 숨김)
  sparkSlot = stepIdx;                           // ★방금 해낸 칸에서 반짝이 시작(아래에서 stepIdx가 바뀌기 전에 기억해 둬야 해요)
  sparkT = SPARK_SEC;
  if (FEED_STEPS[stepIdx].key === "swallow") swallowT = SWALLOW_SEC; // ★"턱 당겨 꿀꺽"을 해낸 순간 = 꿀꺽 효과 켜기(스펙 §1 4번)
  flashMsg = FEED_STEPS[stepIdx].praise;         // 이 동작에 맞는 칭찬 문구를 골라
  flashT = STEP_FLASH;                           // 잠깐 띄우기
  doneSteps = stepIdx + 1;                       // 표시줄의 체크를 하나 늘리고
  if (stepIdx < FEED_STEPS.length - 1) {         // 아직 남은 동작이 있으면
    stepIdx += 1;                                // 다음 동작으로
  } else {                                       // 다섯 동작을 다 했으면 = 한 술 완료!
    eaten += 1;                                  // 다 먹은 술 하나 더(위쪽 죽 그릇이 그만큼 줄어듭니다)
    if (spoon >= SPOONS_TOTAL) {                 // 그게 마지막 술이었다면
      mode = "victory";                          // 다 먹었어요! — 피날레 시작(스펙 7단계)
      victoryT = 0;                              // 축하 시간 0부터
      fwTimer = 0;                               // 첫 폭죽은 바로
    } else {                                     // 아직 먹을 술이 남았으면
      mode = "gap";                              // 잠깐 쉬는 시간으로
      gapT = 0;                                  // 쉰 시간 0부터
    }
  }
  return true;                                   // 접수됐다고 알려 줌
}

// ── 매 프레임 진행 (main의 게임 루프가 부름. dt = 실제 흐른 시간) ──
export function updateFeeding(dt) {
  if (flashT > 0) flashT -= dt;                  // 칭찬 문구 남은 시간 줄이기
  if (lockT > 0) lockT -= dt;                    // 판정 쉬는 시간도 줄이기
  if (swallowT > 0) swallowT -= dt;              // "꿀꺽!" 효과 남은 시간도
  if (sparkT > 0) sparkT -= dt;                  // 단계 성공 반짝 남은 시간도
  animT += dt;                                   // 장식용 시계(김이 살랑거림)
  if (mode !== "victory") runT += dt;            // 이번 판에 걸린 시간(다 먹은 뒤 축하 시간은 안 셈 — 기록용)

  // ── ★피날레(스펙 7단계): 다 비운 그릇이 떠오르고 폭죽이 터짐 ──
  if (mode === "victory") {
    victoryT += dt;                              // 축하 시간 누적
    fwTimer -= dt;                               // 다음 폭죽까지 시간 줄이기
    if (fwTimer <= 0) {                          // 터뜨릴 때가 되면
      // ★완료 카드가 뜬 뒤에도 폭죽을 이어 갑니다 — 딱 끊기면 축하가 갑자기 식어 보여요.
      //   대신 띄엄띄엄 쏴서 카드 읽는 걸 방해하지 않게 합니다
      fwTimer = victoryT < VICTORY_SEC ? 0.42 : 1.1;
      spawnFirework();                           //   폭죽 쏘기!
    }
  }
  for (let i = fireworks.length - 1; i >= 0; i--) { // 폭죽 조각 움직이기(완료 카드 뒤에서도 계속 — 다른 스테이지와 같게)
    const f = fireworks[i];                      // 조각 하나
    f.life -= dt;                                // 수명 줄이기
    if (f.life <= 0) { fireworks.splice(i, 1); continue; } // 다 살았으면 지우기
    f.rx += f.vx * dt;                           // 옆으로 퍼지기(화면 비율 단위)
    f.ry += f.vy * dt;                           // 위아래로도
    f.vy += 0.25 * dt;                           // 중력에 서서히 떨어짐
  }
  if (mode === "play" && lockT <= 0) stepT += dt; // 지금 동작을 붙잡고 있은 시간(완충 중에는 안 셈 — 그건 기다리라고 한 시간이니까)

  // ── ★숟가락+팔 움직이기(스펙 6단계) ──
  const want = armTarget();                      // 지금 있어야 할 자리
  if (want !== armTo) {                          // 가야 할 곳이 바뀌었으면(동작이 넘어갔으면)
    armFrom = armT;                              //   지금 자리에서 출발해서
    armTo = want;                                //   새 자리로
    armProg = 0;                                 //   처음부터 다시
    armDur = ARM_MIN_SEC + ARM_SPAN_SEC * Math.abs(armTo - armFrom); // 멀수록 천천히(짧은 거리를 휙 지나가면 어지러워요)
  }
  if (armProg < 1) {                             // 아직 가는 중이면
    armProg = Math.min(1, armProg + dt / armDur); //   진행도를 올리고
    armT = armFrom + (armTo - armFrom) * easeInOut(armProg); // 가속·감속 곡선으로 자리 갱신
  }

  if (mode === "gap") {                          // ── 한 술을 삼키고 쉬는 중 ──
    gapT += dt;                                  // 쉰 시간 누적
    if (gapT >= GAP_SEC) {                       // 다 쉬었으면
      spoon += 1;                                // 다음 술로
      stepIdx = 0;                               // 다시 첫 동작(입 벌리기)부터
      doneSteps = 0;                             // 체크 표시도 비우고
      stepT = 0;                                 // 새 동작이니 붙잡고 있은 시간도 0부터
      mode = "play";                             // 동작을 기다리는 상태로
    }
  }
}

// ── 화면 표시용 정보 (main이 상황을 알아야 할 때 씀) ──
export function getFeedingInfo() {
  return {
    stepKey: FEED_STEPS[stepIdx].key,            // 지금 기다리는 동작의 이름("open"·"close"…) — 3단계에서 판정을 고를 때 씀
    stepIdx: stepIdx,                            // 지금 동작의 자리 번호(0~4)
    doneCount: doneSteps,                        // 이번 술에서 끝낸 동작 수(0~5 — 표시줄의 체크 개수)
    spoon: spoon,                                // 지금 몇 술째(1~5)
    total: SPOONS_TOTAL,                         // 총 몇 술
    resting: mode === "gap",                     // 술 사이 쉬는 중인가
    victory: mode === "victory",                 // 다섯 술을 다 먹었는가
    locked: lockT > 0,                           // 방금 해낸 직후라 판정을 잠깐 쉬는 중인가(스펙 §2 전환 완충)
    hintOn: mode === "play" && lockT <= 0 && stepT >= HINT_SEC, // 한참 못 넘어가서 도움말을 보여줄 때인가
    armT: armT,                                  // 숟가락이 어디까지 왔나(0 = 화면 밖 ~ 1 = 입에 닿음)
    foodOn: mode === "play" && stepIdx <= 1,     // 숟가락에 죽이 아직 담겨 있나
    eaten: eaten,                                // 지금까지 다 먹은 술 수(위쪽 죽 그릇이 줄어드는 그림용)
  };
}

// ── 다섯 술을 다 마쳤고 축하(폭죽)도 끝났는가 — main이 완료 카드를 열 때를 아는 용도 ──
export function isFeedingWon() {
  return mode === "victory" && victoryT >= VICTORY_SEC; // 축하까지 끝난 순간부터 참
}

// ── 다섯 술을 다 마쳤는가(축하가 진행 중이어도 참) — 축하 중 나가기(finishIfWon)에서 기록을 지키는 용도 ──
export function isFeedingDone() {
  return mode === "victory";                     // 클리어 상태면 참
}

// ── 이번 판 기록 꺼내 가기(완료 카드·저장용) ──
export function getFeedingRecord() {
  return {
    spoons: eaten,                               // 다 먹은 술 수(정상 완주면 5)
    seconds: Math.round(runT),                   // 걸린 시간(초) — 스펙 §5 "완주 횟수·소요 시간"
    // ★가장 오래 붙잡혔던 동작 이름(클라우드 stuck_step). 3초도 안 걸렸으면 "막혔다"고 보기 어려워 비웁니다.
    //   ⚠"숨 참기"는 판정 없이 안내만 띄우는 단계라 애초에 후보에서 빠져 있습니다(feedingStepDone 참고)
    stuckStep: slowT >= 3 ? slowStep : null,
  };
}

// ═══════════════════════════════════════════════
// 그리기 — ★이 게임은 카메라 전체 화면(스펙 §1)이라, 배경을 칠하지 않고 웹캠 위에 글자만 얹습니다
//   (뽀뽀 하트·아이스크림 핥기와 같은 방식. 배경을 칠하면 내 얼굴이 안 보여요)
// ═══════════════════════════════════════════════

// 글자를 가운데 정렬로 쓰되, 폭이 넘치면 글자 크기를 줄여 잘리지 않게 하는 도구
//   (좁은 창에서 안내 문구의 앞뒤가 잘려 읽을 수 없던 문제 — 다른 스테이지에서 확정된 방식)
function fitText(ctx, text, x, y, size, color, maxW, bold, stroke) {
  let s = size;                                  // 원하는 크기로 시작
  ctx.font = (bold ? "bold " : "") + s + "px 'Malgun Gothic', sans-serif";
  while (s > 10 && ctx.measureText(text).width > maxW) { // 폭을 넘으면
    s -= 1;                                      // 1px씩 줄여 가며
    ctx.font = (bold ? "bold " : "") + s + "px 'Malgun Gothic', sans-serif";
  }
  if (stroke) {                                  // 테두리를 요청했으면(웹캠 위라 글자가 묻히지 않게)
    ctx.strokeStyle = "rgba(20, 22, 30, 0.92)";  // 어두운 테두리
    ctx.lineWidth = Math.max(4, s * 0.22);       // 글자 크기에 맞춘 두께
    ctx.strokeText(text, x, y);                  // 테두리 먼저
  }
  ctx.fillStyle = color;                         // 본 글자 색
  ctx.fillText(text, x, y);                      // 본 글자
  return s;                                      // 실제로 쓴 크기 돌려주기
}

// 정해진 크기로 글자 한 줄 쓰기 — 어두운 테두리를 항상 두릅니다
//   ★테두리를 빼면 밝은 옷·흰 벽이 비칠 때 글자가 배경에 묻힙니다(검증 확정: 흰색 반투명 글자가 대비 2.75:1까지 떨어졌음)
function writeLine(ctx, text, x, y, size, color, bold) {
  ctx.font = (bold ? "bold " : "") + size + "px 'Malgun Gothic', sans-serif";
  ctx.strokeStyle = "rgba(20, 22, 30, 0.92)";    // 어두운 테두리
  ctx.lineWidth = Math.max(3.5, size * 0.22);    // 글자 크기에 맞춘 두께
  ctx.strokeText(text, x, y);                    // 테두리 먼저
  ctx.fillStyle = color;                         // 본 글자 색
  ctx.fillText(text, x, y);                      // 본 글자
}

// ── 표시줄의 동작 이름 한 개 그리기 ──
//   칸이 좁으면 글자를 줄이고, 그래도 좁으면 띄어쓰기에서 두 줄로 나눕니다
//   ★"턱 당겨 꿀꺽"(가장 긴 이름)이 좁은 창에서 10px까지 찌그러져 어르신이 못 읽던 문제(검증 확정).
//     두 줄로 나누면 같은 칸에서 18px을 지킬 수 있어요
function drawStepLabel(ctx, text, cx, blockTop, size, color, maxW, bold, maxTwoLine) {
  const setFont = (s) => { ctx.font = (bold ? "bold " : "") + s + "px 'Malgun Gothic', sans-serif"; };
  let one = size;                                // 한 줄로 쓸 때의 크기
  setFont(one);
  while (one > 10 && ctx.measureText(text).width > maxW) { one -= 1; setFont(one); } // 칸에 들어갈 때까지 줄이기

  const sp = text.lastIndexOf(" ");              // 두 줄로 나눌 자리(마지막 띄어쓰기)
  if (one >= 17 || sp <= 0) {                    // 한 줄로도 읽을 만하거나("기침"처럼) 나눌 자리가 없으면
    writeLine(ctx, text, cx, blockTop + one * 0.80, one, color, bold); // 한 줄로 끝
    return;
  }

  const top = text.slice(0, sp);                 // 윗줄("턱 당겨")
  const bottom = text.slice(sp + 1);             // 아랫줄("꿀꺽")
  let two = Math.min(size, maxTwoLine);          // 두 줄일 때의 크기(표시줄 밖으로 안 나가게 상한이 있어요)
  setFont(two);
  while (two > 10 && Math.max(ctx.measureText(top).width, ctx.measureText(bottom).width) > maxW) {
    two -= 1; setFont(two);                      // 두 줄로도 넘치면 마저 줄이기
  }
  if (two <= one) {                              // 두 줄로 해도 더 커지지 않으면 한 줄이 낫습니다
    writeLine(ctx, text, cx, blockTop + one * 0.80, one, color, bold);
    return;
  }
  const y1 = blockTop + two * 0.78;              // 윗줄 기준선
  writeLine(ctx, top, cx, y1, two, color, bold);
  writeLine(ctx, bottom, cx, y1 + two * 1.05, two, color, bold); // 아랫줄(줄 간격 1.05배)
}

// ═══════════════════════════════════════════════
// ★ 스펙 6단계: 숟가락 + 팔 그리기
//   구도(사용자 스케치 확정) = 누군가 오른쪽에 앉아 떠먹여주는 모습. 팔은 화면 오른쪽 밖으로 이어져요.
//   ★관절 계산 없음 — 숟가락 머리를 원점에 두고 손잡이·손·팔을 오른쪽으로 쭉 그린 뒤,
//     그 덩어리째 "입 쪽으로" 옮기고 살짝 기울입니다
// ═══════════════════════════════════════════════
const SPOON_METAL   = "#eef1f5";  // 숟가락 은색(밝은 쪽)
const SPOON_SHADE   = "#aeb9c6";  // 숟가락 그늘
const PORRIDGE      = "#fffdf4";  // 죽(하얀 미음)
const PORRIDGE_EDGE = "#e8dcc4";  // 죽 가장자리 그늘
// 살색 3단계 — 위는 밝고 아래는 어둡게 칠해서 팔이 납작한 띠가 아니라 "둥근 팔"로 보이게 합니다
const SKIN_LIGHT    = "#f9d9ba";  // 살색: 빛 받는 위쪽
const SKIN          = "#f0c49f";  // 살색: 기본
const SKIN_SHADE    = "#dcaa81";  // 살색: 아래쪽 그늘
const SKIN_LINE     = "rgba(186,138,101,0.45)"; // 손가락 마디 선(아주 옅게)
// 소매 — ★파스텔 하늘색(사용자 요청). 예전 갈색은 붕대처럼 보였습니다
const SLEEVE_LIGHT  = "#e0eef8";  // 소매: 빛 받는 위쪽
const SLEEVE        = "#c3dcec";  // 소매: 기본
const SLEEVE_SHADE  = "#a5c6dc";  // 소매: 아래쪽 그늘
const SLEEVE_EDGE   = "#8fb4cd";  // 소매 끝단 선

// 하단 5단계 표시줄의 높이 — 그리기와 "꿀꺽 고리가 그 위에 머물게" 하는 계산이 같은 값을 써야 해서 함수로 뺐습니다
//   ★style.css의 --feed-bar-h(main.js resizeCanvas가 넣어 줌)와도 같은 식이어야 합니다
function barHeight(h) {
  return Math.max(100, h * 0.17);
}

// ── ★ 팔 + 숟가락 그리기 (main의 drawGame이 하단 표시줄보다 "먼저" 부릅니다 — 글자가 위에 오도록) ──
//   mouth = 입의 화면 위치({x, y}) — 얼굴을 아직 못 찾았으면 null
//   faceH = 지금 화면에 보이는 얼굴 높이(이마~턱, px) — 0이면 아직 모름
export function drawFeedingArm(ctx, w, h, mouth, faceH) {
  if (armT <= 0.001 && armProg >= 1) return;     // 화면 밖에 완전히 나가 있으면 그릴 것 없음

  // ① 입 위치 정하기 — 랜드마크가 미세하게 떨려서 그대로 쓰면 숟가락이 덜덜 떱니다
  const tx = mouth ? mouth.x : w * 0.5;          // 얼굴을 못 찾았으면 화면 가운데쯤으로(그래도 연출은 이어지게)
  const ty = mouth ? mouth.y : h * 0.45;
  if (!smHas) { smX = tx; smY = ty; smHas = true; } // 처음엔 그 자리에서 시작
  else { smX += (tx - smX) * 0.18; smY += (ty - smY) * 0.18; } // 조금씩 따라가며 떨림을 걸러 냄

  // ② 크기 — ★"화면 크기"가 아니라 "지금 보이는 얼굴 크기"에 맞춥니다
  //   처음엔 화면 폭으로만 정했는데, 얼굴은 웹캠 확대 배율을 따라 계속 커지는 반면 숟가락만 상한에 걸려
  //   큰 모니터에서는 입의 절반만 해졌습니다(검증 확정). 얼굴에 맞추면 카메라에 가까이 와도 알아서 커져요
  //   260 = 기준 얼굴 높이(이 크기일 때 숟가락 머리가 입 너비와 비슷해집니다)
  const s = faceH > 0
    ? Math.max(0.55, Math.min(3.0, faceH / 260))
    : Math.max(0.65, Math.min(1.35, w / 950)); // 얼굴을 아직 못 쟀을 때만 쓰는 대비책

  // ③ 숟가락 머리가 있어야 할 자리 — 화면 밖(오른쪽 아래)에서 입까지
  const startX = w + 300 * s;                    // 출발: 화면 오른쪽 바깥
  const startY = smY + 70 * s;                   //       입보다 조금 아래(옆에 앉은 사람의 손 높이)
  const hx = startX + (smX - startX) * armT;     // 지금 가로 자리
  const hy = startY + (smY - startY) * armT - Math.sin(Math.PI * armT) * 14 * s; // 세로 자리(가는 길에 살짝 떠오르게)
  const ang = 0.26 + (0.08 - 0.26) * armT;       // 기울기(멀 땐 더 기울고, 입 앞에선 수평에 가깝게)

  const foodOn = mode === "play" && stepIdx <= 1; // 죽이 아직 숟가락에 있나(입 다물기를 해내면 "음식은 입에" — 스펙 §1 2번)

  ctx.save();
  ctx.translate(hx, hy);                         // 숟가락 머리를 기준점으로
  ctx.rotate(ang);                               // 덩어리째 살짝 기울이기

  // ══ 그리는 순서: 팔뚝 → 소매 → 손잡이 → 손 → 숟가락 머리 ══
  //   ★손을 손잡이보다 나중에 그려야 "손이 손잡이를 쥔" 모습이 됩니다(숟가락이 팔에 직접 붙어 보이면 안 돼요)

  // ④ 팔뚝 — 손목은 가늘고 팔꿈치 쪽으로 갈수록 굵어지는 곡선
  //   ★둥근 사각형으로 그렸더니 굵기가 일정해서 "소시지"처럼 보였습니다(사용자 지적).
  //     위·아래 윤곽을 각각 베지어 곡선으로 그리고, 굵기를 손목 → 팔꿈치로 늘려 팔처럼 보이게 합니다
  //   ★길이를 고정하면 안 됩니다: 넓은 모니터에서는 화면 오른쪽 끝에 못 닿아 허공에서 끊겨 보였어요(검증 확정)
  const wristX = 206 * s;                        // 손목 자리 — ★주먹 안쪽(중심 192, 반지름 32)까지 파고들게 합니다.
                                                 //   주먹 끝에 딱 붙이면 손과 팔 사이가 실오라기처럼 벌어져 보여요
  const wristHalf = 20 * s;                      // 손목 반두께(가늘게)
  const elbowHalf = 34 * s;                      // 팔꿈치 쪽 반두께(굵게)
  const armEnd = Math.max(950 * s, (w + 80 - hx) / Math.max(0.2, Math.cos(ang))); // 화면 오른쪽 밖까지 확실히
  const L = armEnd - wristX;                     // 팔뚝 길이
  const c1x = wristX + L * 0.35, c2x = wristX + L * 0.72; // 곡선 제어점의 가로 자리
  const bow = 9 * s;                             // 가운데가 살짝 아래로 처지는 정도(완전 일자가 아니게)
  const h1 = wristHalf + (elbowHalf - wristHalf) * 0.35;  // 그 지점들의 반두께
  const h2 = wristHalf + (elbowHalf - wristHalf) * 0.72;
  const b1 = bow * 0.9, b2 = bow * 0.6;          // 제어점의 처짐

  ctx.beginPath();
  ctx.moveTo(wristX, -wristHalf);                                    // 손목 위에서 출발
  ctx.bezierCurveTo(c1x, b1 - h1, c2x, b2 - h2, armEnd, -elbowHalf); // 위쪽 윤곽(부드러운 곡선)
  ctx.lineTo(armEnd, elbowHalf);                                     // 팔꿈치 쪽 끝(화면 밖이라 안 보임)
  ctx.bezierCurveTo(c2x, b2 + h2, c1x, b1 + h1, wristX, wristHalf);  // 아래쪽 윤곽
  ctx.closePath();
  const armGrad = ctx.createLinearGradient(0, -elbowHalf, 0, elbowHalf + bow); // 위는 밝고 아래는 어둡게 = 둥근 느낌
  armGrad.addColorStop(0, SKIN_LIGHT);
  armGrad.addColorStop(0.5, SKIN);
  armGrad.addColorStop(1, SKIN_SHADE);
  ctx.fillStyle = armGrad;
  ctx.fill();

  // ⑤ 소매 — ★팔이 "시작되는" 화면 오른쪽 가장자리 쪽에 둡니다(사용자 요청)
  //   팔보다 살짝 넓게 그려 소매 끝단처럼 보이게 하고, 입구를 곡선으로 둥글립니다
  const edgeLocal = (w + 10 - hx) / Math.max(0.2, Math.cos(ang)); // 화면 오른쪽 가장자리가 이 안에서는 어디쯤인가
  const cuffX = Math.min(armEnd - 30 * s, Math.max(wristX + 120 * s, edgeLocal - 46 * s)); // 화면 안에 살짝 걸치게
  const ct = Math.max(0, Math.min(1, (cuffX - wristX) / Math.max(1, L))); // 팔뚝에서의 위치(0~1)
  const cuffCy = 3 * (1 - ct) * (1 - ct) * ct * b1 + 3 * (1 - ct) * ct * ct * b2; // 그 자리에서 팔의 가운데 높이(위 곡선과 같은 식)
  const cuffHalf = wristHalf + (elbowHalf - wristHalf) * ct + 8 * s; // 팔보다 8만큼 넓게 = 옷 두께

  // ★소매는 팔꿈치 쪽으로 갈수록 팔이 굵어지는 걸 따라가야 합니다 — 두께를 일정하게 두면
  //   화면 밖 가까이에서 팔이 소매 밖으로 삐져나옵니다
  const cuffHalfR = elbowHalf + 9 * s;                               // 팔꿈치 쪽(화면 밖) 소매 두께
  const midX = (cuffX + armEnd) / 2;                                 // 두 끝의 가운데(곡선 제어점 자리)
  const midTop = bow * 0.5 - (cuffHalf + cuffHalfR) / 2 - 3 * s;     // 가운데에서 위쪽 윤곽(살짝 넉넉하게)
  const midBot = bow * 0.5 + (cuffHalf + cuffHalfR) / 2 + 3 * s;     // 가운데에서 아래쪽 윤곽
  ctx.beginPath();
  ctx.moveTo(armEnd, -cuffHalfR);                                    // 화면 밖(오른쪽)에서 시작해
  ctx.quadraticCurveTo(midX, midTop, cuffX + 8 * s, cuffCy - cuffHalf); // 소매 위쪽 윤곽(팔을 따라 곡선으로)
  ctx.quadraticCurveTo(cuffX - 12 * s, cuffCy, cuffX + 8 * s, cuffCy + cuffHalf); // 입구를 둥글게 감싸고
  ctx.quadraticCurveTo(midX, midBot, armEnd, cuffHalfR);             // 아래쪽 윤곽으로 돌아감
  ctx.closePath();
  const cuffGrad = ctx.createLinearGradient(0, -cuffHalfR, 0, cuffHalfR);
  cuffGrad.addColorStop(0, SLEEVE_LIGHT);                            // 옷도 위는 밝고
  cuffGrad.addColorStop(0.55, SLEEVE);
  cuffGrad.addColorStop(1, SLEEVE_SHADE);                            // 아래는 어둡게
  ctx.fillStyle = cuffGrad;
  ctx.fill();
  ctx.strokeStyle = SLEEVE_EDGE;                                     // 소매 입구에 옅은 선 하나 = "끝단" 느낌
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.moveTo(cuffX + 8 * s, cuffCy - cuffHalf);
  ctx.quadraticCurveTo(cuffX - 12 * s, cuffCy, cuffX + 8 * s, cuffCy + cuffHalf);
  ctx.stroke();

  // ⑥ 손잡이 — 머리에서 손까지. 손 쪽으로 갈수록 살짝 도톰해지는 곡선(진짜 숟가락처럼)
  ctx.beginPath();
  ctx.moveTo(18 * s, -4.5 * s);
  ctx.quadraticCurveTo(110 * s, -6.5 * s, 205 * s, -7 * s);          // 위쪽 윤곽
  ctx.lineTo(205 * s, 7 * s);
  ctx.quadraticCurveTo(110 * s, 5.5 * s, 18 * s, 4.5 * s);           // 아래쪽 윤곽
  ctx.closePath();
  const handleGrad = ctx.createLinearGradient(0, -7 * s, 0, 7 * s);
  handleGrad.addColorStop(0, SPOON_METAL);                           // 금속 광택(위는 밝게)
  handleGrad.addColorStop(1, SPOON_SHADE);
  ctx.fillStyle = handleGrad;
  ctx.fill();

  // ⑦ 손 — ★손잡이 끝을 쥔 둥근 주먹(정교하지 않아도 "쥐고 있다"로 보이게)
  const fx = 192 * s, fy = 2 * s;                                    // 주먹 중심
  const fistGrad = ctx.createLinearGradient(0, fy - 27 * s, 0, fy + 27 * s);
  fistGrad.addColorStop(0, SKIN_LIGHT);
  fistGrad.addColorStop(0.5, SKIN);
  fistGrad.addColorStop(1, SKIN_SHADE);
  ctx.fillStyle = fistGrad;
  ctx.beginPath();
  ctx.ellipse(fx, fy, 32 * s, 26 * s, -0.06, 0, Math.PI * 2);        // 주먹
  ctx.fill();
  ctx.strokeStyle = SKIN_LINE;                                       // 손가락 마디 — 짧은 곡선 두 줄이면 충분
  ctx.lineWidth = 2.2 * s;
  ctx.lineCap = "round";
  for (const dy of [-10 * s, 2 * s]) {
    ctx.beginPath();
    ctx.moveTo(fx - 21 * s, fy + dy - 4 * s);
    ctx.quadraticCurveTo(fx - 12 * s, fy + dy + 1 * s, fx - 20 * s, fy + dy + 9 * s);
    ctx.stroke();
  }
  ctx.fillStyle = SKIN_LIGHT;                                        // 엄지 — 손잡이 위를 감싼 모양(하나만 보여도 "쥠"이 읽혀요)
  ctx.beginPath();
  ctx.ellipse(fx - 13 * s, fy - 18 * s, 18 * s, 9.5 * s, -0.42, 0, Math.PI * 2);
  ctx.fill();

  // ⑧ ★숟가락 머리 (스펙 9단계 다듬기) — 그냥 타원 두 개였던 것을 "진짜 숟가락"처럼 고쳤습니다
  //   ⓐ계란형: 입에 들어가는 왼쪽이 살짝 좁고 손잡이 쪽(오른쪽)이 둥급니다
  //   ⓑ오목한 안쪽 그림자: 아래로 갈수록 어두워져 "파인" 느낌
  //   ⓒ광택 초승달: 왼쪽 위 가장자리에 흰 빛 한 줄기 = 금속 느낌
  const hw = 31 * s, hh = 23 * s;                            // 머리의 반가로·반세로
  const headPath = () => {                                   // 계란형 윤곽(위·아래 대칭, 왼쪽만 좁게)
    ctx.beginPath();
    ctx.moveTo(-hw, 0);                                      // 입에 들어가는 왼쪽 끝
    ctx.bezierCurveTo(-hw * 0.86, -hh * 0.55, -hw * 0.40, -hh * 0.93, 0, -hh * 0.96); // 왼쪽 위(완만하게 올라감)
    ctx.bezierCurveTo(hw * 0.56, -hh * 0.99, hw, -hh * 0.62, hw, 0);   // 오른쪽 위(둥글게)
    ctx.bezierCurveTo(hw, hh * 0.62, hw * 0.56, hh * 0.99, 0, hh * 0.96); // 오른쪽 아래
    ctx.bezierCurveTo(-hw * 0.40, hh * 0.93, -hw * 0.86, hh * 0.55, -hw, 0); // 왼쪽 아래
    ctx.closePath();
  };
  ctx.fillStyle = SPOON_SHADE;                               // 살짝 아래로 내린 그늘(도톰해 보이게)
  ctx.save();
  ctx.translate(0, 2.5 * s);
  headPath();
  ctx.fill();
  ctx.restore();
  headPath();                                                // 머리 본체
  const headGrad = ctx.createLinearGradient(0, -hh, 0, hh);
  headGrad.addColorStop(0, "#ffffff");                       // 위는 하얗게 반짝
  headGrad.addColorStop(0.45, SPOON_METAL);
  headGrad.addColorStop(1, "#c6cfd9");                       // 아래는 살짝 어둡게
  ctx.fillStyle = headGrad;
  ctx.fill();
  ctx.save();                                                // ⓑ 오목한 안쪽 그림자(머리 모양 안에만)
  headPath();
  ctx.clip();
  const dish = ctx.createLinearGradient(0, -hh * 0.3, 0, hh);
  dish.addColorStop(0, "rgba(110,126,145,0)");               // 가운데 위는 투명
  dish.addColorStop(1, "rgba(92,107,126,0.42)");             // 아래로 갈수록 어둡게 = 파인 느낌
  ctx.fillStyle = dish;
  ctx.fillRect(-hw, -hh, hw * 2, hh * 2);
  ctx.restore();
  ctx.save();                                                // ⓒ 광택 초승달 — 위쪽 테두리를 따라 흐르는 흰 빛
  // ★가운데가 아니라 "테두리"에 두는 이유: 가운데에 두면 죽이 담긴 동안(①②단계) 죽에 덮여 94%가 가려집니다.
  //   그런데 숟가락이 가장 크고 가깝게 보이는 때가 바로 그 ①②단계예요(검증 지적).
  //   죽 윗면(-16s)보다 위, 머리 테두리(-22s) 안쪽인 좁은 금속 띠에 얹으면 언제나 보입니다
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  //   ⚠금속 띠가 좁아서(죽 위 −16s ~ 머리 끝 −22s) 얇고 짧게, 기울기 없이 둬야 테두리 밖으로 안 삐져나옵니다
  ctx.ellipse(-hw * 0.05, -hh * 0.79, hw * 0.30, hh * 0.06, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // ⑨ 담긴 죽 — 입 다물기를 해내기 전까지만(그 뒤엔 빈 숟가락이 빠져나옵니다)
  if (foodOn) {
    // ★계란형 머리에 맞춰 살짝 오른쪽(손잡이 쪽 넓은 데)으로 옮겨 담습니다
    ctx.fillStyle = PORRIDGE_EDGE;
    ctx.beginPath();
    ctx.ellipse(2 * s, -1 * s, 22 * s, 15 * s, 0, 0, Math.PI * 2); // 죽 가장자리
    ctx.fill();
    ctx.fillStyle = PORRIDGE;
    ctx.beginPath();
    ctx.ellipse(2 * s, -2.5 * s, 20 * s, 13 * s, 0, 0, Math.PI * 2); // 죽 윗면
    ctx.fill();
    // 모락모락 김 — 카드10 표지와 같은 분위기(따뜻한 음식이라는 신호)
    ctx.strokeStyle = "rgba(255,255,255,0.75)";
    ctx.lineWidth = 3 * s;
    ctx.lineCap = "round";
    for (let i = 0; i < 3; i++) {                             // 김 세 줄기
      const px = (i - 1) * 13 * s;                            // 좌·가운데·우
      const wob = Math.sin(animT * 2.4 + i * 1.3) * 4 * s;    // 살랑살랑 흔들림
      ctx.beginPath();
      ctx.moveTo(px, -18 * s);
      ctx.quadraticCurveTo(px + wob, -30 * s, px - wob * 0.6, -42 * s);
      ctx.stroke();
    }
  }
  ctx.restore();

  // ⑩ "꿀꺽!" 효과 — 턱 당겨 삼킨 순간, 목 부근에서 부드러운 고리가 퍼짐(스펙 §1 4번)
  if (swallowT > 0) {
    const k = 1 - swallowT / SWALLOW_SEC;                     // 0 → 1로 커지는 값
    const maxR = (16 + 46) * s;                               // 다 퍼졌을 때의 반지름
    // ★고리가 하단 5단계 표시줄에 가려지지 않게 위로 끌어올립니다 — 낮은 창에서는 목 자리가 이미 표시줄 안이라
    //   가장 중요한 "삼켰다" 신호의 아래 절반이 어두운 띠 뒤로 사라졌습니다(검증 확정)
    // ★−34는 표시줄 바로 위의 안내 문구(21px)가 차지하는 자리 — 이걸 안 빼면 고리가 안내 글자를 가로지릅니다(검증 지적)
    const ringY = Math.min(smY + 60 * s, h - barHeight(h) - maxR - 8 * s - 34);
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - k) * 0.8;               // 퍼지면서 서서히 사라짐
    ctx.strokeStyle = "#8ce99a";                              // 연둣빛(잘 넘어갔다는 신호)
    ctx.lineWidth = 5 * s;
    ctx.beginPath();
    ctx.arc(smX, ringY, (16 + k * 46) * s, 0, Math.PI * 2);   // 입 아래(목 부근)에서 퍼지는 고리
    ctx.stroke();
    ctx.restore();
  }
}

// ── 죽 그릇 하나 그리기 (위쪽 진행 표시용 작은 그릇 + 피날레의 큰 빈 그릇에 같이 씀) ──
//   cx·cy = 그릇 가운데(윗면 기준), r = 그릇 반지름, fill = 담긴 죽의 양(0 = 텅 빔 ~ 1 = 가득)
function drawBowl(ctx, cx, cy, r, fill) {
  ctx.save();
  // 그릇 몸통 — 아래가 둥근 사발(위쪽은 열려 있게 반원)
  const body = ctx.createLinearGradient(0, cy, 0, cy + r * 0.9);
  body.addColorStop(0, "#ffffff");               // 도자기: 위는 흰색
  body.addColorStop(1, "#e6dccb");               //         아래는 살짝 그늘
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(cx, cy, r, r * 0.86, 0, 0, Math.PI); // 아래쪽 반원 = 사발
  ctx.closePath();
  ctx.fill();
  // 담긴 죽 — 남은 양만큼 아래에서 차오름
  if (fill > 0) {
    ctx.save();
    ctx.beginPath();                             // 그릇 안쪽으로 가둬서 죽이 밖으로 안 삐져나오게
    ctx.ellipse(cx, cy, r * 0.9, r * 0.78, 0, 0, Math.PI);
    ctx.closePath();
    ctx.clip();
    const top = cy + r * 0.78 * (1 - fill);      // 죽 표면의 높이(많을수록 위)
    ctx.fillStyle = PORRIDGE;
    ctx.fillRect(cx - r, top, r * 2, r);         // 표면 아래를 죽으로 채우기
    ctx.fillStyle = PORRIDGE_EDGE;               // 표면에 얇은 테두리(찰랑이는 느낌)
    ctx.fillRect(cx - r, top, r * 2, Math.max(1, r * 0.06));
    ctx.restore();
  }
  // 그릇 테두리(윗면 타원) — 마지막에 그려야 죽 위에 얹혀 보여요
  ctx.strokeStyle = "#d8c7ab";
  ctx.lineWidth = Math.max(1.5, r * 0.10);
  ctx.beginPath();
  ctx.ellipse(cx, cy, r, r * 0.24, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

// ── ★ 하단 5단계 표시줄 + 진행 표시 그리기 (스펙 2단계) ──
//   지금 해야 할 동작만 크고 밝게 빛나고, 끝낸 동작에는 체크(✓)가 붙습니다(스펙 §3)
//   showHud = 글자·표시줄도 그릴지(완료 카드가 떠 있을 때는 false — 카드 뒤로 피날레만 계속 보이게)
export function drawFeedingHud(ctx, w, h, showHud) {
  const info = getFeedingInfo();                 // 지금 상태 읽기
  ctx.textAlign = "center";                      // 글자는 가로 가운데 기준
  ctx.textBaseline = "alphabetic";               // 세로 기준은 기본값으로(다른 파일이 바꿔 놨을 수 있어 명시)

  // ⓪ ★피날레(스펙 7단계) — 폭죽
  //   ★처음엔 "다 비운 죽 그릇"도 함께 띄웠는데, 카메라 전체 화면이라 그릇이 **사용자 얼굴 위에 둥둥 떠서**
  //     어색했습니다(사용자 확인 2026-08-07, 스크린샷). 그릇은 빼고 폭죽만 남겼어요.
  //     ⚠다시 넣지 말 것 — 얼굴이 화면 한가운데를 차지해서 가운데에 뭘 띄우든 얼굴에 얹힙니다.
  //   완료 카드가 뜬 뒤에도 카드 뒤에서 폭죽이 계속 보입니다(다른 스테이지들과 같은 방식)
  if (info.victory) {
    for (const f of fireworks) {                 // 폭죽 조각들
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life / 0.6)); // 수명이 다해 가면 서서히 투명
      ctx.fillStyle = f.color;
      ctx.beginPath();
      ctx.arc(f.rx * w, f.ry * h, 3.2, 0, Math.PI * 2); // 비율 좌표 → 화면 좌표
      ctx.fill();
    }
    ctx.globalAlpha = 1;                         // 투명도 되돌리기
  }

  if (!showHud) return;                          // 완료 카드가 떠 있으면 여기까지(글자·표시줄은 카드가 담당)

  // ① 위쪽: 제목 + 몇 술째인지 (스펙 §3 "진행 표시")
  //    ★왼쪽 위 "← 카드 고르기로" 버튼(오른쪽 끝이 화면 왼쪽에서 약 209px)에 안 가리게 폭을 제한합니다.
  //      가운데 정렬이라 글자의 반쪽이 209px보다 왼쪽으로 가면 안 되므로 허용 폭 = w − 440
  //      (처음엔 w − 260으로 뒀는데, 창이 좁으면 제목의 🥄가 버튼에 덮였습니다 — 검증 확정)
  //    창이 아주 좁으면 버튼 옆에 쓸 자리가 아예 안 나오므로, 그때는 글자를 버튼 **아래로** 내려서 씁니다
  const narrow = w < 640;                        // 버튼 옆에 글자를 둘 수 없을 만큼 좁은 창인가
  const titleY = narrow ? 100 : 46;              // 좁으면 버튼(아래끝 68px) 아래로
  const progY = narrow ? 132 : 78;               // 진행 표시도 따라 내려감
  const topW = narrow ? w - 60 : w - 440;        // 좁을 땐 버튼을 피했으니 폭을 넉넉히 쓸 수 있어요
  fitText(ctx, "🥄 떠먹여주기", w / 2, titleY, 30, "#ffffff", topW, true, true);
  const spoonLine = info.victory                 // 진행 문구
    ? "다섯 술 모두 완료!"
    : info.spoon + " / " + info.total + " 술";
  fitText(ctx, spoonLine, w / 2, progY, 24, "#ffd54f", topW, true, true); // 금색(다른 게임의 진행 표시와 같은 색)
  // ★진행 표시 죽 그릇(사용자 확정) — 한 술 먹을 때마다 안의 죽이 줄어듭니다.
  //   숫자를 안 읽어도 얼마나 남았는지 한눈에 보여요(스펙 §3이 제안한 방식)
  const bowlR = 17;                              // 작은 그릇 반지름
  const lineW = ctx.measureText(spoonLine).width; // 방금 쓴 글자의 폭(그 왼쪽에 그릇을 둡니다)
  drawBowl(ctx, w / 2 - lineW / 2 - bowlR - 14, progY - bowlR * 0.35, bowlR,
           Math.max(0, (info.total - info.eaten) / info.total)); // 남은 술 비율만큼 죽이 담김

  // ② 아래쪽 5단계 표시줄 — 반투명 어두운 띠 위에 동그라미 5개 + 글자
  // ★띠 높이는 style.css의 얼굴 상태 알약 위치(--feed-bar-h)와 같은 식이어야 합니다 — main.js resizeCanvas가 이 값을 CSS에 적어 줍니다
  const barH = barHeight(h);                     // 띠 높이(작은 창에서도 최소 100px은 확보)
  const barY = h - barH;                         // 띠가 시작되는 높이
  ctx.fillStyle = "rgba(18, 20, 28, 0.62)";      // 반투명 검정(웹캠이 살짝 비쳐 답답하지 않게)
  ctx.fillRect(0, barY, w, barH);                // 띠 채우기

  const pad = Math.min(30, w * 0.04);            // 좌우 여백
  const slotW = (w - pad * 2) / FEED_STEPS.length; // 동작 하나가 차지하는 가로 칸
  const cy = barY + barH * 0.30;                 // 동그라미의 세로 중심
  const r = Math.min(17, barH * 0.16);           // 동그라미 반지름
  const blockTop = barY + barH * 0.56;           // 글자가 시작되는 높이(동그라미 아래 남은 공간의 맨 위)
  // 두 줄로 나눌 때 쓸 수 있는 최대 글자 크기 — 두 줄(0.78 + 1.05 + 0.22 = 2.05배)이 띠 밖으로 안 나가는 크기
  const maxTwoLine = Math.max(12, Math.min(20, (barH * 0.44 - 5) / 2.05));

  // ②-1 동그라미들을 잇는 선 (순서가 이어진다는 걸 보여줌)
  ctx.strokeStyle = "rgba(255,255,255,0.28)";    // 옅은 흰 선
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(pad + slotW * 0.5, cy);             // 첫 동그라미에서
  ctx.lineTo(pad + slotW * (FEED_STEPS.length - 0.5), cy); // 마지막 동그라미까지
  ctx.stroke();

  // ②-2 동작 5개를 하나씩 그리기
  for (let i = 0; i < FEED_STEPS.length; i++) {
    const cx = pad + slotW * (i + 0.5);          // 이 동작의 가로 중심
    const done = i < info.doneCount;             // 이미 끝낸 동작인가
    const now = !info.victory && !info.resting && i === info.stepIdx; // 지금 해야 할 동작인가

    // 동그라미
    if (done) {                                  // ⓐ 끝낸 동작 = 초록 + 체크
      ctx.fillStyle = "#51cf66";                 // 초록(해냈다는 신호)
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";                 // 흰 체크 표시
      ctx.font = "bold " + Math.round(r * 1.35) + "px 'Malgun Gothic', sans-serif";
      ctx.fillText("✓", cx, cy + r * 0.48);
    } else if (now) {                            // ⓑ 지금 할 동작 = 금색 + 은은한 빛(제일 눈에 띄게)
      const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * 2.6); // 동그라미 밖으로 퍼지는 빛
      glow.addColorStop(0, "rgba(255, 213, 79, 0.55)"); // 가운데는 금빛
      glow.addColorStop(1, "rgba(255, 213, 79, 0)");    // 바깥은 투명(경계선이 안 보이게)
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffd54f";                 // 금색 동그라미
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.15, 0, Math.PI * 2); // 지금 단계라 조금 더 크게
      ctx.fill();
      ctx.fillStyle = "#3d2c00";                 // 안에 번호(어두운 갈색이라 금색 위에서 또렷)
      ctx.font = "bold " + Math.round(r * 1.25) + "px 'Malgun Gothic', sans-serif";
      ctx.fillText(String(i + 1), cx, cy + r * 0.44);
    } else {                                     // ⓒ 아직 안 온 동작 = 흐린 회색 테두리만
      ctx.strokeStyle = "rgba(255,255,255,0.45)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.55)";  // 안에 번호(흐리게)
      ctx.font = Math.round(r * 1.15) + "px 'Malgun Gothic', sans-serif";
      ctx.fillText(String(i + 1), cx, cy + r * 0.42);
    }

    // 글자 — 지금 할 동작만 크고 하얗게, 나머지는 조금 작게(단, 흐리게 하되 읽을 수는 있어야 해요)
    const label = FEED_STEPS[i].label;           // "입 벌리기" 같은 동작 이름
    const size = now ? 23 : 18;                  // 지금 단계는 크게
    const color = now ? "#ffffff"                // 지금 할 동작: 흰색
      : done ? "rgba(200, 245, 210, 0.95)"       // 끝낸 동작: 연둣빛
      : "rgba(255,255,255,0.80)";                // ★아직 안 온 동작: 0.55 → 0.80으로 올림(밝은 옷·흰 벽이 비칠 때 안 읽혔음 — 검증 확정)
    drawStepLabel(ctx, label, cx, blockTop, size, color, slotW - 6, now, maxTwoLine); // 칸을 넘으면 작아지고, 그래도 좁으면 두 줄로

    // ★단계 성공 반짝(스펙 9단계 다듬기) — 방금 해낸 칸에서 금빛 조각이 톡 퍼집니다
    if (i === sparkSlot && sparkT > 0) {
      const k = 1 - sparkT / SPARK_SEC;          // 0 → 1로 퍼져 나가는 정도
      ctx.save();
      ctx.fillStyle = "#ffd54f";                 // 금색(다른 게임의 보상 색과 같게)
      for (let j = 0; j < SPARK_N; j++) {
        const a = (Math.PI * 2 * j) / SPARK_N + j * 0.13; // 사방 각도(조각마다 살짝 어긋나게 — 규칙적이면 기계 같아요)
        const dist = r * (0.7 + k * 2.1);        // 퍼지는 거리(동그라미 밖으로)
        ctx.globalAlpha = Math.max(0, 1 - k) * 0.9; // 퍼지면서 서서히 사라짐
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * dist, cy + Math.sin(a) * dist, r * 0.16 * (1 - k * 0.6), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // ③ 가운데: 칭찬 문구 / 쉬는 안내 / 다 먹었을 때 문구
  //    ★표시줄(아래)과 진행 표시(위) 사이의 빈 자리에 써서 겹치지 않게 합니다
  const midY = Math.max(narrow ? 172 : 150, h * 0.30); // 얼굴 위쪽 빈 공간(하한 = 위 제목·진행 표시와 안 겹치는 자리. 좁은 창은 그것들이 내려와 있어 하한도 내려감)
  if (info.victory) {                            // ⓐ 다섯 술을 다 먹었으면
    fitText(ctx, "🎉 맛있게 다 드셨어요!", w / 2, midY, 38, "#ffd54f", w - 60, true, true);
    // (따뜻한 피날레 연출과 "방금 하신 순서가 안전한 삼킴법이에요" 안내 카드는 스펙 7단계에서 만듭니다)
  } else if (flashT > 0) {                       // ⓑ 방금 한 동작을 해냈으면 칭찬 문구
    // ★이 줄이 아래 "쉬어요"보다 위에 있어야 합니다 — 다섯째(기침)를 해내는 순간 곧바로 쉬는 상태가 되기 때문에,
    //   순서를 반대로 두면 "참 잘했어요! 깨끗해졌어요"가 화면에 한 번도 못 뜹니다(검증 확정).
    //   기침은 다섯 동작 중 유일하게 소리로만 판정해서, 인정됐다는 신호가 특히 중요해요
    fitText(ctx, flashMsg, w / 2, midY, 30, "#8ce99a", w - 60, true, true); // 연둣빛(잘했다는 신호)
  } else if (info.resting) {                     // ⓒ 한 술을 삼키고 쉬는 중이면
    const remain = Math.max(1, Math.ceil(GAP_SEC - gapT)); // 남은 초(1 밑으로는 안 내려가게)
    fitText(ctx, "잘하셨어요! 잠깐 쉬어요 🍵 " + remain, w / 2, midY, 30, "#a5d8ff", w - 60, true, true);
  } else if (info.stepKey === "hold" && !info.locked) { // ⓓ "숨 참기" 차례면 크게 알려 주기
    // ★남은 초를 세지 않습니다(사용자 피드백) — 세는 동안 숨 참기와 삼키기가 끊겨 타이밍이 어색했어요.
    //   알려만 주고 곧바로 "턱 당겨 꿀꺽"으로 넘어갑니다
    fitText(ctx, "숨을 참으세요!", w / 2, midY, 40, "#ffd54f", w - 60, true, true); // 금색·크게
  }

  // ④ 맨 아래 안내 — 지금 무엇을 하면 되는지 한 줄로
  //    ★★안내 문구가 곧 인식률입니다(스테이지7의 최대 교훈) — 동작 이름만 보여주면 엉뚱한 자세를 취해 판정이 안 됩니다
  if (!info.victory && !info.resting) {
    let guide, color = "#ffe8c2";                // 안내 문구와 색(기본 = 밝은 미색)
    if (info.locked) {                           // 방금 해낸 직후에는 "잠깐 쉬는 중"이라는 걸 알려 줘야
      guide = "좋아요, 그대로 잠깐만…";           //   (안내가 갑자기 다음 동작으로 바뀌면 서두르게 됩니다)
    } else if (info.stepKey === "cough" && !micOk) { // ★기침 차례인데 마이크를 못 쓰면 — 아무리 기침해도 안 넘어갑니다
      guide = micDenied                          //   이유와 푸는 방법을 알려 줘야 해요(검증 지적: 안내가 아예 없었음)
        ? "⚠ 마이크가 막혀 있어요 — 주소창 🎤에서 「허용」 후 새로고침"
        : "⚠ 마이크를 준비하는 중이에요 — 잠시만요";
      color = "#ffc078";                         //   주황(문제가 있다는 신호)
    } else if (info.hintOn) {                    // 한참 못 넘어가고 있으면 도움말을 대신 보여줌
      guide = FEED_STEPS[info.stepIdx].hint;     //   ★게임오버는 없지만(실패 없음 원칙), 왜 안 되는지 힌트는 줘야 해요
      color = "#ffe066";                         //   노란빛(도움말이라는 신호)
    } else {
      guide = FEED_STEPS[info.stepIdx].guide;    // 평소에는 지금 동작의 안내 문구
    }
    fitText(ctx, guide, w / 2, barY - 14, 21, color, w - 40, false, true); // 웹캠 위에서도 또렷하게(어두운 테두리 포함)
  }
}
