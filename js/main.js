// ═══════════════════════════════════════════════
// main.js — 화면 전환과 전체 흐름을 지휘하는 파일
// 지금 단계(1단계): 시작 버튼 → 웹캠 켜기 → 얼굴 인식 연결 확인
// ═══════════════════════════════════════════════

import { face, startCamera, updateFace } from "./camera.js"; // 카메라 기능 3가지 가져오기
import { stepUp, getSteps, updateStairs, drawStairs, resetStairs, startFireworks, MOON_STEP } from "./stairs.js"; // 무한계단 게임 기능 가져오기
import { updateTug, drawTug, drawTugMatch, drawTugHud, drawCamRope, resetTug, getTugSet, isTugWon, getTugRecord } from "./tug.js"; // 줄다리기 게임 기능 가져오기(스테이지 2)
import { drawHeartGuide, drawHeartFx, drawHeartHud, resetHeart, paintHeartAt, updateHeart, getHeartMode, isHeartWon, getHeartRecord } from "./heart.js"; // 뽀뽀 하트 기능 가져오기(스테이지 3: 가이드·축하 효과·HUD 그리기, 초기화·채우기·세트 진행·완료 판정·기록)
import { resetPuffer, updatePuffer, updatePufferGame, drawPufferBg, drawPufferGame, isPufferWon, getPufferRecord } from "./puffer.js"; // 복어 로켓 기능 가져오기(스테이지 4: 배경·모으기/발사·그리기·골인 판정·기록)
import { drawSmileBg, drawSmileGame, resetSmile, snapEffect, updateSmile, getFlashAlpha, addSnapPhoto, restartCue, startAlbum, isAlbumOn, getAlbumTime } from "./smile.js"; // 미소 사진관 기능 가져오기(스테이지 5: 배경·찰칵 연출·플래시·폴라로이드 걸기·사진사 안내·앨범 엔딩)
import { scanTongue } from "./tongue.js"; // 혀 색 인식 공용 도구 가져오기(스테이지 6 아이스크림 핥기 + 스테이지 7 과일 분류가 같이 씀 — 입 안 색을 보고 혀를 찾음)
                                          //   ★ 인식이 다시 이상해지면: scanTongue(webcamEl, face.innerLip, true)의 세 번째 값을 true로 주면
                                          //     혀로 잡힌 점을 색칠한 그림(paint)이 나옴 — 카메라 위에 겹쳐 그리는 진단법은 HANDOFF2.md §17.6 참고
import { drawFruitBg, drawFruitGame, resetFruit, onFruitDir, updateFruit, isFruitDone, isFruitWon, getFruitStats } from "./fruit.js"; // 과일 분류(스테이지 7): 배경 + 세로 통로 과일 줄·좌우 더미·축하 폭죽(스펙 5~6단계)
import { resetIcecream, updateIcecream, drawIcecream, isMouthNear, eatBite, getBites, getConeNo, getMode, isAllEaten, isIcecreamWon, getIceRecord, TOTAL_BITES, TOTAL_CONES } from "./icecream.js"; // 아이스크림 그림·위치 판정·먹기·세트·완료 가져오기(스테이지 6)

// ── 화면 요소들을 미리 찾아 변수에 담아두기 ──
const mapScreen   = document.getElementById("map-screen");   // 스테이지 선택(카드 맵) 화면
const cardPrev    = document.getElementById("card-prev");    // 카드 넘기기 ◀ 버튼
const cardNext    = document.getElementById("card-next");    // 카드 넘기기 ▶ 버튼
const cards       = document.querySelectorAll(".stage-card"); // 스테이지 카드들(목록)
const cardDots    = document.getElementById("card-dots");    // 몇 번째 카드인지 점 표시
const stage1Badge = document.getElementById("stage1-badge"); // 1번 카드의 "✅ 완료!" 배지
const coverScreen = document.getElementById("cover-screen"); // 게임 표지 화면
const coverPracticeBtn = document.getElementById("cover-practice-btn"); // "연습하고 시작" 버튼
const coverStartBtn    = document.getElementById("cover-start-btn");    // "바로 시작" 버튼
const coverBackBtn     = document.getElementById("cover-back-btn");     // "돌아가기" 버튼
const coverNote        = document.getElementById("cover-note");         // 표지 안내·상태 문구
const mapBtn      = document.getElementById("map-btn");      // 완료 카드의 "카드 고르기로" 버튼
const split       = document.getElementById("split");        // 좌우 분할 화면
const webcamEl    = document.getElementById("webcam");       // 웹캠 <video>
const faceDot     = document.getElementById("face-dot");     // 인식 상태 점(●)
const faceText    = document.getElementById("face-text");    // 인식 상태 글자
const jawValue    = document.getElementById("jaw-value");    // 입 벌림 숫자 표시 자리
const jawFill     = document.getElementById("jaw-fill");     // 입 벌림 게이지의 채움 막대
const jawThr2     = document.getElementById("jaw-thr2");     // "크게 벌렸다"(2칸) 금색 기준선
const pressValue  = document.getElementById("press-value");  // 입 다물기 숫자 표시 자리(스테이지2)
const pressFill   = document.getElementById("press-fill");   // 입 다물기 게이지의 채움 막대
const pressThr    = document.getElementById("press-thr");    // 입 다물기 "버티기" 판정선 눈금(게임 시작 때 표시)
const jawMeterBox   = document.getElementById("jaw-meter");   // 입 벌림 게이지 상자(스테이지별로 켜고 끔)
const pressMeterBox = document.getElementById("press-meter"); // 입 다물기 게이지 상자(스테이지별로 켜고 끔)
const puckerValue   = document.getElementById("pucker-value"); // 입술 오므림 숫자 표시 자리(스테이지3)
const puckerFill    = document.getElementById("pucker-fill");  // 입술 오므림 게이지의 채움 막대
const puckerThr     = document.getElementById("pucker-thr");   // 입술 오므림 판정선 눈금(캘리브레이션 후 표시)
const puckerMeterBox = document.getElementById("pucker-meter"); // 입술 오므림 게이지 상자(스테이지별로 켜고 끔)
const cheekValue    = document.getElementById("cheek-value");   // 볼 너비 숫자 표시 자리(스테이지4)
const puffpkValue   = document.getElementById("puffpk-value");  // 입술 모음(mouthPucker) 숫자 표시 자리(스테이지4)
const puffMeterBox  = document.getElementById("puff-meter");    // 볼 부풀리기 값 상자(스테이지별로 켜고 끔)
const cheekDelta    = document.getElementById("cheek-delta");   // 볼 너비의 "평소 대비 변화량" 표시 자리
const puffpkDelta   = document.getElementById("puffpk-delta");  // 입술 모음의 "평소 대비 변화량" 표시 자리
const puffState     = document.getElementById("puff-state");    // "💨 부풀리는 중!" 표시 줄
const smileValue    = document.getElementById("smile-value");   // 미소 숫자 표시 자리(스테이지5)
const smileFill     = document.getElementById("smile-fill");    // 미소 게이지의 채움 막대
const smileThr      = document.getElementById("smile-thr");     // 미소 판정선 눈금(캘리브레이션(스펙 2단계) 후 표시 예정)
const smileMeterBox = document.getElementById("smile-meter");   // 미소 게이지 상자(스테이지별로 켜고 끔)
const coverTitle    = document.getElementById("cover-title"); // 표지 제목(스테이지에 맞게 바꿈)
const coverDesc     = document.getElementById("cover-desc");  // 표지 설명(스테이지에 맞게 바꿈)
const practiceGuide = document.getElementById("practice-guide"); // 연습 안내 문구(스테이지에 맞게 바꿈)
const stage2Badge   = document.getElementById("stage2-badge");   // 2번 카드의 "✅ 완료!" 배지
const stage3Badge   = document.getElementById("stage3-badge");   // 3번 카드의 "✅ 완료!" 배지(완성 판정 단계에서 사용)
const stage4Badge   = document.getElementById("stage4-badge");   // 4번 카드의 "✅ 완료!" 배지(골인하면 onPufferWin이 표시)
const stage5Badge   = document.getElementById("stage5-badge");   // 5번 카드의 "✅ 완료!" 배지(엔딩(앨범) 단계에서 사용 예정)
const stage6Badge   = document.getElementById("stage6-badge");   // 6번 카드의 "✅ 완료!" 배지(아이스크림을 다 먹으면 표시 예정 — 스펙 7단계)
const stage7Badge   = document.getElementById("stage7-badge");   // 7번 카드의 "✅ 완료!" 배지(과일을 다 나누면 onFruitWin이 표시)
const lrMeterBox    = document.getElementById("lr-meter");    // 혀 좌우 값 상자(스테이지7 — 스테이지별로 켜고 끔)
const lrBalanceEl   = document.getElementById("lr-balance");  // balance 숫자 표시 자리(+면 왼쪽, −면 오른쪽)
const lrLeftEl      = document.getElementById("lr-left");     // 몸 기준 왼쪽 혀 점 수 표시 자리
const lrRightEl     = document.getElementById("lr-right");    // 몸 기준 오른쪽 혀 점 수 표시 자리
const lrJawEl       = document.getElementById("lr-jaw");      // 입 벌림 값 표시 자리(왜 판정이 멈췄는지 눈에 보이게)
const lrBaseEl      = document.getElementById("lr-basev");    // 연습에서 잰 "나의 가운데 기준" 표시 자리
const lrStateEl     = document.getElementById("lr-state");    // "왼쪽 / 중앙 / 오른쪽" 상태 글자 자리
const canvas      = document.getElementById("game-canvas");  // 게임 도화지(캔버스)
const ctx         = canvas.getContext("2d");                 // 캔버스에 그림 그리는 도구(2D 붓)
const camRope     = document.getElementById("cam-rope");     // 웹캠 위 밧줄 그림판(줄다리기용)
const camCtx      = camRope.getContext("2d");                // 밧줄 그림판의 붓
const camBackBtn  = document.getElementById("cam-back-btn"); // 왼쪽 위 "카드 고르기로" 버튼 — 스테이지3(전체 화면)·스테이지5(미소 사진관)
const practicePanel = document.getElementById("practice-panel"); // 연습(캘리브레이션) 카드
const practiceDots  = document.querySelectorAll(".practice-dot"); // 진행 동그라미 3개(목록)
const practiceDotsBox = document.getElementById("practice-dots"); // 동그라미 3개를 감싼 상자(스테이지7은 "3회"가 아니라 "2초 유지"라 통째로 숨김)
const practiceMsg   = document.getElementById("practice-msg");    // 연습 카드의 응원 문구 자리
const gameStartBtn  = document.getElementById("game-start-btn");  // "게임 시작" 버튼
const clearPanel    = document.getElementById("clear-panel");     // 스테이지 완료 카드
const clearMsg      = document.getElementById("clear-msg");       // 완료 카드의 축하 문구(스테이지별로 바꿈)
const clearStats    = document.getElementById("clear-stats");     // 완료 카드의 기록 표시 자리(이번 판)
const clearTotal    = document.getElementById("clear-total");     // 완료 카드의 누적 기록 표시 자리(지금까지)
const retryBtn      = document.getElementById("retry-btn");       // "다시 하기" 버튼

// ── 입 벌림 카운트 기준값 (3단계) ──
// 숫자가 경계(예: 0.45)에서 파르르 떨려도 연속 카운트되지 않게 기준을 두 개로 나눔:
// 0.60을 "넘으면" 벌린 것 → 그 뒤 0.25 "아래로 내려와야" 다문 것(1회 완성 + 다음 준비)
const OPEN_THR  = 0.60;   // 이 값 이상 = "입을 벌렸다"로 인정 (0.45는 말할 때도 걸려서 올림. 사용자 최대 0.89)
const CLOSE_THR = 0.25;   // 이 값 이하 = "입을 다물었다"로 인정

let mouthIsOpen = false;  // 지금 "벌린 상태"로 보고 있는가? (상태 기억용)
let peakJaw     = 0;      // 이번에 벌리는 동안의 최댓값(얼마나 크게 벌렸나 기록)
let repCount    = 0;      // 입 벌리기를 완성한 횟수 (벌렸다 다물면 +1) = 재활 반복량
let bigCount    = 0;      // 그중 "크게 벌림"(2칸 점프)의 횟수 — 동작의 질 기록

// ── 화면 상태와 연습(캘리브레이션) 기록 (5단계) ──
let screen = "map";       // 지금 어느 화면인가: "map"(카드 선택) → "cover"(표지) → "practice"(연습) → "game"(무한계단)
let practiceDone = 0;     // 연습 완료 횟수 (0 → 3)
let bigOpenBase  = 0;     // ★ 이 분의 "크게 벌림" 기준값 = 연습 3번 중 가장 큰 jawOpen 값
                          //   (사람마다 입 크기·가동 범위가 달라서, 남과 비교하지 않고 본인 기준으로 잼)

// ── "크게 벌렸다" = 2칸 점프 판정 기준 (6단계) ──
const BIG_OPEN_RATIO = 0.90; // 연습 때 잰 기준값의 90% 이상 벌리면 "크게"로 인정 (85%는 쉽다는 피드백으로 올림)
let bigThr = 0;              // 실제 2칸 판정값(연습이 끝나면 계산됨). 0이면 아직 측정 전 = 2칸 없음

// ═══ 스테이지 정보 (카드 순서와 같음: 0 = 무한계단, 1 = 줄다리기) ═══
const STAGES = [
  { // 스테이지 1: 무한계단(입 벌리기)
    title: "🐰 풀숲과 구름",                                          // 표지 제목
    desc: "입을 크게 <b>아~</b> 벌려서<br>토끼와 함께 달까지 올라가요!", // 표지 설명
    guide: "입을 크게 <b>아~</b> 하고<br>벌렸다가 다물어 보세요",       // 연습 안내
  },
  { // 스테이지 2: 줄다리기(입 다물기 버티기)
    title: "💪 영차영차 줄다리기",                                     // 표지 제목
    desc: "입술을 <b>꽉</b> 다물고 버텨서<br>씨름 선수들을 이겨 보세요!", // 표지 설명
    guide: "입술을 <b>힘껏 꽉</b><br>다물어 보세요",                    // 연습 안내
  },
  { // 스테이지 3: 뽀뽀 하트(입술 오므리고 하트 따라 그리기)
    title: "💋 뽀뽀 하트",                                             // 표지 제목
    desc: "입술을 <b>쪽</b> 오므린 채로<br>입술로 하트를 따라 그려 보세요!", // 표지 설명
    guide: "입술을 <b>뽀뽀하듯 쪽</b><br>오므려 보세요",                 // 연습 안내
  },
  { // 스테이지 4: 복어 로켓(볼 부풀렸다 풀어서 발사)
    title: "🐡 복어 로켓",                                             // 표지 제목
    desc: "볼을 <b>빵빵</b> 부풀렸다가 풀면<br>복어가 쓩~ 하고 날아가요!", // 표지 설명
    guide: "볼을 <b>빵빵</b> 하고<br>부풀렸다가 풀어 보세요",             // 연습 안내
  },
  { // 스테이지 5: 미소 사진관(미소를 지으면 찰칵! 사진 촬영)
    title: "📸 미소 사진관",                                           // 표지 제목
    desc: "활짝 <b>미소</b>를 지으면 찰칵!<br>멋진 사진이 한 장씩 걸려요!", // 표지 설명
    guide: "입꼬리를 올려 <b>활짝</b> 웃었다가<br>표정을 풀어 보세요",      // 연습 안내(웃었다→풀었다 = 1회. 스테이지1·4의 "~했다가 ~해 보세요" 안내와 같은 방식)
  },
  // (스테이지 6 아이스크림 핥기의 혀 검사 값은 아래 STAGES 뒤에 따로 모아 뒀어요)
  { // 스테이지 6: 아이스크림 핥기(입을 벌리고 혀 내밀기)
    title: "🍦 아이스크림 핥기",                                        // 표지 제목
    desc: "입을 <b>아~</b> 벌리고 <b>혀</b>를 쏙 내밀어<br>아이스크림을 냠냠 먹어요!", // 표지 설명
    guide: "입을 <b>아~</b> 벌리고<br>혀를 <b>쏙</b> 내밀어 보세요",      // 연습 안내
  },
  { // 스테이지 7: 과일 분류(입을 벌린 채 혀끝을 좌우 입꼬리로) — 사과는 오른쪽, 포도는 왼쪽
    title: "🍎 과일 분류",                                              // 표지 제목
    desc: "입을 <b>아~</b> 벌린 채 <b>혀끝</b>을 좌우 입꼬리에 콕콕 대어<br>사과와 포도를 척척 나눠 담아요!", // 표지 설명
    // ★ 안내가 중요합니다: "혀를 좌우로 움직여 보세요"라고만 하면 혀를 앞으로 쭉 빼면서 옆으로 향하게 되는데,
    //   그러면 입 안은 여전히 혀로 꽉 차서 좌우 정보가 안 생기고(실측: 왼 1251 · 오 1019) 혀끝은 입술 밖이라 안 세집니다.
    //   "입 안에서 혀끝을 입꼬리에 대기"로 안내해야 반대쪽이 비면서 값이 살아나요(실측: 왼 451 · 오 834 = −0.30).
    guide: "입을 <b>아~</b> 벌린 채<br>혀끝을 <b>왼쪽·오른쪽 입꼬리</b>에 대보세요", // 연습 안내
  },
];
let currentStage = 0;     // 지금 고른 스테이지 번호(0부터. 카드 순서와 같음)

// ── 스테이지 6(아이스크림 핥기) 혀 색 검사 ──
let tongueScan = null;    // 이번 프레임의 입 안 색 검사 결과({ratio, box, paint …}). 얼굴이 안 보이거나 검사 전이면 null
let lastScanTime = -1;    // 마지막으로 검사한 웹캠 영상의 시각(같은 영상을 두 번 검사하지 않으려고 기억)

let tongueOutState = false; // 지금 "혀를 내민 상태"로 보고 있는가(같은 한 번을 여러 입으로 세지 않으려는 기억)
let tongueReps = 0;         // 혀를 내민 총 횟수(아이스크림에 안 닿은 것도 포함) — 재활 반복량 기록용
let tongueReady = false;    // 혀 내밀기 연습(3회)을 마친 적이 있는가 — "바로 시작" 버튼을 열지 판단
                            //   (이 게임은 개인 기준값을 재지 않아서, 다른 게임의 "기준값 있음" 자리를 이 값이 대신합니다)

// 혀 내밀기 판정 기준 (사용자 실측: 입만 벌림 0.04 / 혀 내밀기 0.93 — 0.35면 여유 충분)
const TONGUE_RATIO_THR = 0.35; // 입 안이 이만큼 혀로 차면 "혀를 내밀었다"(원본 파이썬과 같은 값)
const TONGUE_RATIO_OFF = 0.20; // 이 아래로 내려와야 "혀를 넣었다" = 다음 한 입 준비
                               //   (기준을 하나만 두면 0.35 근처에서 값이 파르르 떨릴 때 여러 번 먹힌 것으로 셀 수 있어서,
                               //    다른 게임들처럼 넣을 때 기준을 따로 둡니다 — 이중 기준)
const TONGUE_JAW_MIN   = 0.55; // ★ 입을 이만큼 세로로 벌려야 판정함 — 안전장치라 없애면 안 됨!
                               //   "이~" 하고 가로로 벌리면 하얀 치아가 백태(흰 혀)로 오인돼요. 세로로 벌려야만 재게 해서 막습니다.

// ── 스테이지 7(과일 분류) 혀 좌우 판정 ──
// 같은 색 인식(tongue.js)을 쓰되, 이번엔 "입 안이 얼마나 찼나"가 아니라 "혀가 어느 쪽에 있나"를 봅니다.
// balance = (왼쪽 혀 점 − 오른쪽 혀 점) ÷ (좌+우 혀 점)  → +1에 가까울수록 왼쪽, −1에 가까울수록 오른쪽
// ★ 나누는 값이 "입 안 점 수"가 아니라 "좌우 혀 점의 합"입니다(원본 파이썬 tongue_direction_test.py와 같게).
const LR_THR = 0.07;      // 이 값을 넘으면 왼쪽(+) / 밑돌면 오른쪽(−). |balance|가 이보다 작으면 "중앙"(스펙 2의 중립 구간)
                          // ★ 0.10 → 0.07 (2026-07-31 사용자 실측으로 확정)
                          //   이 사용자 실측: 왼쪽 끝 +0.25 / 오른쪽 끝 −0.28 / 가만히 있을 때 ±0.03.
                          //   0.10이면 "거의 끝까지 뻗어야 겨우" 넘어서, 최대의 약 1/4 지점인 0.07로 낮췄습니다.
                          //   가만히 있을 때(±0.03)와는 두 배 이상 벌어져 있어 오작동 여유도 충분합니다.
const LR_SMOOTH_N = 4;    // ★ 값을 부드럽게 — 최근 웹캠 영상 4장의 평균을 씁니다(약 0.13초)
                          //   한 장만 보면 값이 프레임마다 파르르 떨려 판정선 근처에서 "중앙↔왼쪽"이 깜빡였습니다.
let lrSmoothBuf = [];     // 최근 값들을 담아 두는 곳(평균 내려고)
const LR_JAW_MIN = TONGUE_JAW_MIN; // ★ 입 벌림 조건은 6번과 같은 0.55 — 스펙이 "제거 금지"로 못 박은 안전장치
const LR_MIN_PIX = 40;    // 혀로 잡힌 점이 이만큼은 있어야 balance를 믿고 씁니다
                          //   (몇 점 안 잡힌 상태의 좌우 비율은 거의 잡음이라, 그럴 땐 "중앙"으로 둡니다. 튜닝 가능)
const LR_BASE_SEC = 2.0;  // 연습에서 "내 가운데"를 재는 시간(초) — 복어·미소의 기준 재기와 같은 2초

// ★ 사용자 요청(2026-07-31): 사람마다 얼굴이 카메라 정면에서 조금 틀어져 있거나 입·혀가 좌우로 살짝 비대칭이라,
//   혀를 가운데 두어도 balance가 0이 아닐 수 있습니다(그러면 한쪽은 쉽고 반대쪽은 어려워짐).
//   그래서 연습에서 "혀를 내밀고 가운데에 2초" 유지한 값을 재서 그것을 내 0점으로 삼습니다.
//   판정은 balance 그대로가 아니라 (balance − lrBase)로 합니다. 복어(평소 볼)·미소(편안한 표정)와 같은 개인화 방식.
let lrBase = 0;           // ★ 나의 "가운데" 기준값 (−1 ~ +1. 0이 아닐 수 있어서 음수도 정상)
let lrReady = false;      // 가운데 기준을 잰 적이 있는가 — "바로 시작" 버튼을 열지 판단(기준값이 0일 수도 있어 따로 둠)
let lrCalTime = 0;        // 기준 재기가 진행된 시간(초)
let lrSum = { b: 0, n: 0 }; // 기준 재는 동안의 합계(평균 내기용: 합 ÷ 횟수)

// ── 스테이지 7(과일 분류) ★★ 디바운스(중앙 복귀 필수) — 스펙 §2 "이 게임의 핵심" ──
// 혀를 왼쪽에 계속 대고 있으면 balance도 계속 왼쪽이라, 기준을 넘고 있는 동안 매번 세면
// "한 번 움직였는데 여러 번 인정"되는 사고가 납니다(과일이 주르륵 잘못 분류될 뻔한 그 사고).
// 해결: 한 번 인정하면 잠그고(lrArmed=false), 혀가 "중앙"으로 돌아온 걸 확인해야 다음 판정을 받습니다.
// (좌 → 중앙 → 우 → 중앙 … 왕복 구조. 임상적으로도 이 왕복이 진짜 혀 측방 운동이에요)
let lrArmed = false;      // 다음 판정을 받을 준비가 됐는가(중앙을 한 번 거쳐야 true — 시작할 때도 중앙부터)
let lrLeftDone = 0;       // 이번 판에서 "왼쪽"으로 인정된 횟수(스펙 6단계의 기록·좌우 비대칭 확인에도 쓸 값)
let lrRightDone = 0;      // 이번 판에서 "오른쪽"으로 인정된 횟수
let lrPopDir = 0;         // 방금 인정된 방향(+1 왼쪽 / −1 오른쪽) — 화면의 "✓ 인정!" 표시용
let lrPopTime = 99;       // 결과 표시가 나온 뒤 흐른 시간(초). 크게 시작해 두면 처음엔 표시가 안 나옴
let lrPopKind = "ok";     // 방금 표시할 결과 종류("ok" = ✓ 정답 / "wrong" = 다시 해볼까요 — 스펙 5단계)
const LR_POP_SEC = 0.9;   // "✓ 인정!" 표시를 보여주는 시간(초)
const LR_WRONG_SEC = 1.3; // "다시 해볼까요?" 표시 시간(초) — 읽을 여유가 필요해 조금 더 길게

// (2026-08-03 제거) [임시] 진단 표시 2종은 7단계 다듬기에서 걷어냈습니다 — ① 카메라 위 혀 색칠·중앙선·검사 영역
//   그림(LR_DEBUG·drawLRDebug) ② 게임 화면 "값 재보기" 표(lrSeenMax·lrSeenMin·lrRecent·lrJitter).
//   수치가 전부 확정됐고 사용자 테스트를 통과해 더 필요 없어요. 인식이 다시 이상해지면 위 import 주석의 진단법을 쓰세요.

// ── 스테이지 2(줄다리기) 캘리브레이션 값 ──
const PRESS_DETECT  = 0.08; // 입 다물기 세기가 이 이상이면 "힘주는 중"으로 봄(가만히 0.01과 구분)
const PRESS_RELEASE = 0.05; // 이 이하로 내려오면 "힘 풀었다" = 연습 1회 끝
let pressMax = 0;           // ★ 이 분의 "꽉 다물기" 기준값 = 연습 3번 중 가장 큰 mouthPress (0이면 측정 전)
let pressActive = false;    // 지금 힘주는 중인가(연습 판정용 상태 기억)
let pressPeak = 0;          // 이번에 힘주는 동안의 최댓값

// ── 스테이지 2(줄다리기) 게임 판정선 — "이 세기 이상 유지 = 버티는 중" ──
const SET_RATIOS = [0.45, 0.50, 0.55]; // 세트별 판정선 비율(내 기준값의 45%→50%→55%. 세트가 갈수록 조금씩 어려워짐 — 처음 60~70%는 "유지가 잘 안 끊겨야 하는데 끊긴다"는 사용자 피드백으로 낮춤)
const HOLD_KEEP_RATIO = 0.75; // 한 번 버티기 시작하면 판정선의 75%까지는 "버티는 중"으로 유지(유지 중 값이 살짝 내려가도 안 끊기게 — 계단의 벌림 0.60/다뭄 0.25와 같은 이중 기준)
let holdThr = 0;            // 현재 세트의 판정선 값(게임 중 refreshHoldThr가 세트에 맞춰 갱신)
let tugHolding = false;     // 지금 "버티는 중" 상태로 보고 있는가(이중 기준의 상태 기억)
let thrTickSet = -1;        // 게이지 눈금을 몇 세트 기준으로 그려뒀는지 기억(-1 = 아직 안 그림)

// ── 스테이지 3(뽀뽀 하트) 캘리브레이션 값 ──
// 사용자 실측(mouthFunnel): 평소 0.01 / 오므림 0.25~0.33 — 스테이지2의 꽉 다물기와 같은 프로필이라 감지 기준도 같게 시작
const PUCKER_DETECT  = 0.08; // 오므림 세기가 이 이상이면 "오므리는 중"으로 봄(평소 0.01과 구분)
const PUCKER_RELEASE = 0.05; // 이 이하로 내려오면 "풀었다" = 연습 1회 끝
let puckerMax = 0;          // ★ 이 분의 "오므리기" 기준값 = 연습 3번 중 가장 큰 오므림 세기(0이면 측정 전)
let puckerActive = false;   // 지금 오므리는 중인가(연습 판정용 상태 기억)
let puckerPeak = 0;         // 이번에 오므리는 동안의 최댓값

// ── 스테이지 3(뽀뽀 하트) 게임 판정선 — "이만큼 오므린 채 지나가야 그려짐" ──
// ★ 고개를 들면(하트 위쪽을 그릴 때) 카메라에서 입술이 잘 안 보여 오므림 값이 뚝 떨어짐 →
//   시작 판정만 세게 보고, "풀렸다"는 입술을 정말 편 수준(0.05)에서만 인정(사용자 확정, 2026-07-16)
const DRAW_RATIO = 0.60;      // 그리기 시작 판정선 = 내 기준값의 60% (스펙 §6의 60~70% 중 낮은 쪽)
let drawThr = 0;              // 실제 그리기 판정선 값(게임 시작 때 puckerMax로 계산)
let heartPuckering = false;   // 지금 "오므린 중" 상태로 보고 있는가(이중 기준의 상태 기억)

// ── 스테이지 4(복어 로켓) 캘리브레이션 값 ──
// ★ 다른 스테이지와 달리 "기준(평소 얼굴)"과 "변화량(부풀렸을 때)" 두 가지를 잼 — 볼 너비는 절대값이 아니라 변화가 신호라서
// 사용자 실측(2026-07-25): 평소 볼 0.203/입술 0.60 → 빵빵 볼 0.220(+0.017)/입술 1.00(+0.40). 고정 기준 0.020은 미달 → 개인 맞춤으로 전환(사용자 확정)
const PUFF_BASE_SEC  = 2.0;   // 연습 첫머리에 "편안한 얼굴" 기준을 재는 시간(초)
const PUFF_DETECT_CK = 0.002; // (연습용 기준) 볼 너비 변화는 "낌새만" 확인 — 0.008은 인식이 잘 안 된다는 실테스트 피드백으로 입술 위주로 완화(2026-07-25)
const PUFF_DETECT_PK = 0.12;  // (연습용 기준) 입술 모음이 기준보다 이만큼 커지면 "부풀리는 중"으로 봄(0.15에서 살짝 완화)
const PUFF_RELEASE_PK = 0.06; // 입술 모음 변화가 이 아래로 내려오면 "풀었다" = 연습 1회 끝(들어갈 땐 0.12, 나올 땐 0.06 — 떨림 방지 이중 기준)
const PUFF_THR_RATIO = 0.60;  // 게임 판정선 = 내 변화량의 60%(개인 맞춤 — 사용자 확정. 스펙 3단계에서 사용)
let baseCheek  = 0;           // ★ 평소 볼 너비 기준값(연습 첫 2초 평균)
let basePucker = 0;           // ★ 평소 입술 모음 기준값(연습 첫 2초 평균)
let baseSum = { ck: 0, pk: 0, n: 0 }; // 기준 재는 동안의 합계(평균 내기용: 합 ÷ 횟수)
let puffCalTime = 0;          // 기준 재기가 진행된 시간(초)
let puffCalPhase = "idle";    // 연습 단계: "idle"(연습 아님) → "base"(기준 재는 중) → "puff"(부풀리기 연습 3회)
let puffActive = false;       // 지금 부풀리는 중인가(연습 판정용 상태 기억)
let puffPeakCk = 0;           // 이번 부풀림 동안의 볼 변화 최댓값
let puffPeakPk = 0;           // 이번 부풀림 동안의 입술 변화 최댓값
let puffDeltaCk = 0;          // ★ 내 "볼 변화량" 기준 = 연습 3회 중 최대(0이면 아직 측정 전)
let puffDeltaPk = 0;          // ★ 내 "입술 변화량" 기준 = 연습 3회 중 최대

// ── 스테이지 4(복어 로켓) 게임 판정선 — "내 변화량의 60% 이상 = 부풀리는 중" ──
let puffThrCk = 0;            // 게임 판정선: 볼 변화가 이 이상(게임 시작 때 계산)
let puffThrPk = 0;            // 게임 판정선: 입술 변화가 이 이상
let gamePuffing = false;      // 게임 중 "부풀리는 중" 상태로 보고 있는가(이중 기준의 상태 기억)

// ── 스테이지 5(미소 사진관) 캘리브레이션 값 ──
// 스펙 §2: 편한 표정 기준(baseline) + "활짝 웃어보세요" 3회로 나의 최대 미소(personal_max)를 잼 — 복어 로켓과 같은 2단계 방식
const SMILE_WAIT_SEC = 2.0;   // 기준 재기 전, 안내문을 읽을 여유 시간(초) — 검증 확정: 안내를 읽는 동안의 표정이 기준으로 잡히지 않게
const SMILE_BASE_SEC = 2.0;   // "편안한 표정" 기준을 재는 시간(초)
const SMILE_DETECT  = 0.15;   // 미소가 기준(평소)보다 이만큼 커지면 "웃는 중"으로 봄
const SMILE_RELEASE = 0.08;   // 변화가 이 아래로 내려오면 "표정을 풀었다" = 연습 1회 끝(들어갈 땐 +0.15, 나올 땐 +0.08 — 항상 일정한 폭의 이중 기준 = 떨림 방지)
                              // ※ 절대값 보조선(0.45)은 감지·해제가 같은 선에 겹치는 구조 결함이 검증에서 확정되어 제거 — 판정은 전부 "기준 대비"로만
const SMILE_BASE_HIGH = 0.35; // 잰 기준이 이보다 높으면 "재는 동안 웃고 있었을 가능성" — 한 번만 다시 잼
const SMILE_CALM_SEC = 2.0;   // "조용한 표정"이 이만큼 이어지면 기준 자가 보정을 검토(순간 하락에 속지 않는 시간 조건)
const SMILE_CALM_RANGE = 0.08;// 그동안 값의 출렁임이 이 이하일 때만 "조용한 표정"으로 인정(말하기는 출렁여서 제외되는 안정 조건)
const SMILE_CALM_DROP = 0.05; // 조용한 표정의 평균이 기준보다 이만큼 낮아야 보정(의미 있는 차이일 때만)
let smileBase = 0;            // ★ 평소(편한 표정) 미소 기준값 — 연습 2초 평균으로 재고, "조용히 낮게 2초"가 관찰되면 그 평균으로 자가 보정(내려가는 쪽만)
let smileSum = { s: 0, n: 0 };// 기준 재는 동안의 합계(평균 내기용: 합 ÷ 횟수)
let smileCalTime = 0;         // 기준 재기가 진행된 시간(초)
let smileCalPhase = "idle";   // 연습 단계: "idle"(연습 아님) → "wait"(안내 읽는 여유) → "base"(기준 재는 중) → "smile"(활짝 웃기 3회)
let smileBaseRetried = false; // 기준 "다시 재기"를 이미 했는가 — 딱 한 번만(원래 표정이 높은 분이 무한 반복에 걸리지 않게)
let smileActive = false;      // 지금 웃는 중인가(연습 판정용 상태 기억)
let smilePeak = 0;            // 이번 웃음 동안의 미소 최댓값
let smileBest = 0;            // 연습 중 최대 미소 누적(3회를 다 채워야 smileMax로 확정 — 검증 확정: 중간에 나가면 미확정)
let smileMax = 0;             // ★ 이 분의 "활짝 미소" 기준값(personal_max) = 연습 3회를 다 채웠을 때의 최대(0이면 측정 전)
let calmTime = 0;             // "조용한 표정"이 이어진 시간(기준 자가 보정용)
let calmMin = 0, calmMax = 0; // 조용한 구간에서 본 최소·최대(출렁임 크기 확인용)
let calmSum = 0, calmN = 0;   // 조용한 구간의 합계·횟수(평균용. calmN 0 = 관찰 전)

// ── 스테이지 5(미소 사진관) 게임 판정 — "판정선 이상 미소를 0.5초 유지 = 찰칵!" (스펙 §2) ──
const SMILE_THR_RATIO = 0.60; // 찰칵 판정선 = 나의 활짝 미소의 60%(스펙 §6의 60~70% 중 관대한 쪽 — 다른 스테이지와 같은 선택)
const SMILE_KEEP_RATIO = 0.75;// 한 번 웃음이 시작되면 판정선의 75%까지는 "웃는 중"으로 유지(줄다리기와 같은 이중 기준 — 유지 중 떨림 방지)
const SMILE_HOLD_SEC = 0.5;   // 이만큼 유지하면 찰칵(스펙 §2 — 순간 스침이 아니라 "지은 미소"를 찍기 위해)
const SNAP_WAIT_SEC = 2.5;    // 찰칵 후 다음 촬영까지 대기(스펙 §2의 2~3초 — 연출 시간 + 연속 오촬영 방지)
const SNAP_GOAL = 5;          // 목표 사진 수(스펙 §6: 5장이면 완성)
const SMILE_DONE_SEC = 2.0;   // 5장 완성 뒤 "와~ 다 찍었어요" 인사를 보여주는 시간(초) — 그 뒤 앨범 엔딩
const ALBUM_SEC = 6.0;        // 앨범(오늘의 미소)을 감상하는 시간(초) — 그 뒤 아래쪽에 작은 완료 카드(사용자 확정. 카드가 떠도 앨범은 계속 보임)
let smileThrGame = 0;         // 실제 찰칵 판정선(게임 시작 때 계산)
let gameSmiling = false;      // 게임 중 "웃는 중" 상태로 보고 있는가(이중 기준의 상태 기억)
let smileHoldTime = 0;        // 판정선 이상 미소를 유지한 시간(초)
let snapWait = 0;             // 찰칵 후 남은 대기 시간(초. 0이면 촬영 가능)
let snapCount = 0;            // 이번 판에 찍은 사진 수(재활 기록)
let smileMode = "shoot";      // 게임 진행 상태: "shoot"(촬영 중) → "done"(5장 완성, 마무리 인사) → "album"(감성 엔딩 감상 중)
let snapArmed = true;         // 다음 촬영 준비가 됐는가 — 찰칵 후엔 표정을 한 번 풀어야 다시 준비됨(미소를 계속 유지하면 연속으로 찍히던 것 방지, 사용자 확정)
let waitReleased = false;     // 찰칵 대기(2.5초) 중에 표정을 풀었는가 — 이미 풀었다면 또 풀라고 하지 않게(검증 확정: "계속 유지한 사람"만 풀기를 요구)
let smileDoneTime = 0;        // 마무리 인사가 보인 시간(초)
let gamePeakSmile = 0;        // 게임 중 가장 컸던 미소(재활 기록 — 스펙 §5 "미소 강도")

// ═══ 브라우저에 저장하기 공용 도구 (기준값 · 기록) ═══
// 연습에서 잰 "내 기준값"과 지금까지의 운동 기록을 브라우저 안에 적어 둡니다.
// 다음에 페이지를 열면 그대로 불러와서 연습 없이 바로 시작하고, 누적 기록도 이어집니다.
const BASELINE_KEY = "swallow_rehab_baseline_v1"; // 기준값을 저장할 때 쓸 이름표(v1 = 저장 형식 1번)
const RECORD_KEY   = "swallow_rehab_record_v1";   // 운동 기록을 저장할 때 쓸 이름표

// 저장된 값 하나를 안전하게 읽기 — 없거나 이상한 값이면 0("아직 안 쟀음")으로 돌려줌
function safeNum(x) {
  return (typeof x === "number" && isFinite(x) && x >= 0) ? x : 0; // 정상 숫자만 인정
}

// 음수도 될 수 있는 값을 안전하게 읽기 (혀 좌우 기준값 lrBase는 −0.05처럼 음수가 정상이라 위 함수를 못 씀)
function safeSigned(x) {
  return (typeof x === "number" && isFinite(x)) ? x : 0; // 숫자이기만 하면 부호 상관없이 인정
}

// 브라우저에 적어둔 덩어리를 통째로 읽어오기(없거나 깨져 있으면 null)
function readStore(key) {
  try {                                           // 저장이 막힌 브라우저(시크릿 창 등)에서도 게임이 멈추지 않게 감쌈
    const data = JSON.parse(localStorage.getItem(key) || "null"); // 글자로 적힌 값을 다시 덩어리로
    return (data && typeof data === "object") ? data : null; // 덩어리 모양일 때만 인정(숫자·글자가 들어 있으면 없는 셈)
  } catch (e) {
    return null;                                  // 글자가 깨져 있으면 "저장된 게 없다"고 침
  }
}

// 덩어리를 브라우저에 적어 두기(저장이 막혀 있어도 게임은 그대로 진행되게)
function writeStore(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data)); // 덩어리를 글자로 바꿔서 저장
  } catch (e) {
    console.warn("저장하지 못했어요(게임은 그대로 진행돼요):", key, e); // 원인만 콘솔에 남김
  }
}

// ── 지금 하고 있는 스테이지의 기준값만 저장 ──
// ★ 스테이지별로 나눠 적는 이유: 예를 들어 미소 사진관 연습을 하다 중간에 나가면 그 값이 0으로 초기화되는데,
//   그때 여섯 스테이지를 한꺼번에 덮어쓰면 멀쩡히 저장돼 있던 다른 게임의 기준값까지 0으로 지워집니다.
function saveBaseline() {
  const data = readStore(BASELINE_KEY) || {};      // 이미 저장된 게 있으면 그 위에 이번 것만 덮어씀
  data.v = 1;                                      // 저장 형식 번호(나중에 값이 늘어나면 올림)
  if (currentStage === 0) {                        // 계단(입 벌리기)
    data.bigOpenBase = bigOpenBase;                // 크게 벌림 기준값
    data.bigThr = bigThr;                          // 2칸 판정값(기준값의 90%)
  } else if (currentStage === 1) {                 // 줄다리기(입 다물기)
    data.pressMax = pressMax;                      // 꽉 다물기 기준값(세트별 판정선은 이 값에서 계산)
  } else if (currentStage === 2) {                 // 뽀뽀 하트(입술 오므리기)
    data.puckerMax = puckerMax;                    // 오므리기 기준값(그리기 판정선은 이 값의 60%)
  } else if (currentStage === 3) {                 // 복어 로켓(볼 부풀리기)
    data.baseCheek = baseCheek;                    // 평소 볼 너비
    data.basePucker = basePucker;                  // 평소 입술 모음
    data.puffDeltaCk = puffDeltaCk;                // 내 볼 변화량
    data.puffDeltaPk = puffDeltaPk;                // 내 입술 변화량
  } else if (currentStage === 4) {                 // 미소 사진관(미소 짓기)
    data.smileBase = smileBase;                    // 평소(편한) 표정 기준
    data.smileMax = smileMax;                      // 활짝 미소 기준
  } else if (currentStage === 5) {                 // 아이스크림 핥기(혀 내밀기)
    data.tongueReady = tongueReady;                // 이 게임만 기준값이 아니라 "연습을 마쳤는가" 참/거짓
  } else if (currentStage === 6) {                 // 과일 분류(혀 좌우)
    data.lrBase = lrBase;                          // 나의 "가운데" 기준값(음수일 수 있음)
    data.lrReady = lrReady;                        // 기준을 재 뒀는가(기준값이 0일 수도 있어 따로 저장)
  }
  writeStore(BASELINE_KEY, data);                  // 브라우저에 적어 두기
}

// ── 저장해 둔 기준값을 불러와 변수에 넣기(페이지를 열 때 딱 한 번) ──
function loadBaseline() {
  const data = readStore(BASELINE_KEY);            // 저장된 덩어리 읽기
  if (!data || data.v !== 1) return;               // 저장된 게 없거나 형식이 다르면 처음처럼 시작

  bigOpenBase = safeNum(data.bigOpenBase);         // 스테이지1 계단
  bigThr      = safeNum(data.bigThr);
  pressMax    = safeNum(data.pressMax);            // 스테이지2 줄다리기
  puckerMax   = safeNum(data.puckerMax);           // 스테이지3 뽀뽀 하트
  baseCheek   = safeNum(data.baseCheek);           // 스테이지4 복어 로켓
  basePucker  = safeNum(data.basePucker);
  puffDeltaCk = safeNum(data.puffDeltaCk);
  puffDeltaPk = safeNum(data.puffDeltaPk);
  smileBase   = safeNum(data.smileBase);           // 스테이지5 미소 사진관
  smileMax    = safeNum(data.smileMax);
  tongueReady = data.tongueReady === true;         // 스테이지6은 참/거짓 값이라 숫자 검사 대신 이렇게
  lrBase      = safeSigned(data.lrBase);           // 스테이지7 과일 분류(음수도 정상인 값이라 safeSigned로 읽음)
  lrReady     = data.lrReady === true;             // 기준을 재 뒀는가(참/거짓)

  // 복어 로켓은 "평소 값 + 변화량"이 한 벌로 움직여요 — 하나라도 빠져 있으면 전부 안 잰 것으로 되돌림
  // (반쪽짜리 기준으로 게임하면 평소 얼굴인데도 "부풀리는 중"으로 잡히는 등 판정이 엉뚱해집니다)
  if (baseCheek <= 0 || puffDeltaCk <= 0 || puffDeltaPk <= 0) {
    baseCheek = 0; basePucker = 0; puffDeltaCk = 0; puffDeltaPk = 0;
  }

  if (bigThr > 0) {                                // 계단의 금색 눈금(2칸 기준선) 위치도 되돌려 놓기
    jawThr2.style.left = Math.min(bigThr * 100, 98) + "%"; // 보이고 안 보이고는 applyMeters가 스테이지에 맞게 정함
  }
  // (나머지 판정선 눈금 — 줄다리기·하트·미소 — 은 게임 시작 때(startRun) 매번 다시 계산해서 표시하므로 여기선 할 일 없음)
}

// ── 이번 판 기록을 지금까지의 누적에 더하고, 더해진 누적값을 돌려주기 ──
// 한 판을 끝냈을 때(완료 카드가 뜨는 순간) 각 스테이지의 onOO Win 함수가 부릅니다.
//   sum  = 계속 더해 가는 값들 (예: 입 벌리기 횟수, 세트 수)
//   best = 가장 큰 값만 남기는 값들 (예: 가장 큰 미소 — 이건 더하면 안 되니까 따로)
// 스테이지마다 항목 이름이 달라서 "s0"~"s6" 칸에 각자 따로 쌓아 둡니다(과일 분류 = "s6").
function addRecord(sum, best) {
  const data = readStore(RECORD_KEY) || {};        // 지금까지 쌓인 기록 읽기(없으면 빈 덩어리부터)
  const key = "s" + currentStage;                  // 이 스테이지의 칸 이름(예: 계단 = "s0")
  let cur = data[key];                             // 이 스테이지에 쌓인 기록
  if (!cur || typeof cur !== "object") cur = {};   // 없거나 모양이 이상하면 빈 것부터 시작

  cur.plays = (cur.plays || 0) + 1;                // 완주한 판 수 +1
  for (const name in sum) {                        // 더해 가는 값들을 하나씩 보며
    cur[name] = (cur[name] || 0) + sum[name];      // 지금까지 값에 이번 판 값을 더함(처음이면 0에서 시작)
  }
  if (best) {                                      // 가장 큰 값만 남길 항목이 있다면
    for (const name in best) {                     // 하나씩 보며
      cur[name] = Math.max(cur[name] || 0, best[name]); // 지금까지 최고 기록과 견줘 더 큰 쪽만 남김
    }
  }

  data.v = 1;                                      // 저장 형식 번호
  data[key] = cur;                                 // 이 스테이지 칸을 갱신한 것으로 교체
  writeStore(RECORD_KEY, data);                    // 브라우저에 적어 두기
  return cur;                                      // 완료 카드에 "지금까지 …"로 보여주려고 누적값을 돌려줌
}

// ═══ 카드 맵(스테이지 선택) ═══
let cardIndex = 0;        // 지금 가운데에 보이는 카드 번호(0부터 시작)

// 카드들의 위치(가운데/왼쪽/오른쪽/숨김)와 점 표시를 현재 상태에 맞게 갱신
function renderCards() {
  for (let i = 0; i < cards.length; i++) {        // 카드를 하나씩 보며
    const card = cards[i];                        // i번째 카드
    card.classList.remove("pos-center", "pos-left", "pos-right", "pos-hidden"); // 이전 위치 표시 제거
    if (i === cardIndex)          card.classList.add("pos-center"); // 현재 카드 = 가운데 크게
    else if (i === cardIndex - 1) card.classList.add("pos-left");   // 바로 앞 카드 = 왼쪽에 살짝
    else if (i === cardIndex + 1) card.classList.add("pos-right");  // 바로 뒤 카드 = 오른쪽에 살짝
    else                          card.classList.add("pos-hidden"); // 그 외 = 숨김
  }
  let dots = "";                                  // 점 표시 문자열 만들기
  for (let i = 0; i < cards.length; i++) {        // 카드 수만큼
    dots += i === cardIndex ? "●" : "○";          // 현재 카드만 채운 점
  }
  cardDots.textContent = dots;                    // 화면에 반영
}

// ◀ ▶ 화살표: 카드 넘기기 (맨 끝에서는 더 안 넘어감)
cardPrev.addEventListener("click", () => { if (cardIndex > 0) { cardIndex--; renderCards(); } });
cardNext.addEventListener("click", () => { if (cardIndex < cards.length - 1) { cardIndex++; renderCards(); } });

// 카드 클릭: 옆 카드면 그 카드로 넘기고, 가운데 카드면 표지 열기(잠긴 카드는 반응 없음)
cards.forEach((card, i) => {                      // 모든 카드에 클릭 반응 달기
  card.addEventListener("click", () => {
    if (i !== cardIndex) {                        // 가운데가 아닌(옆에 살짝 보이는) 카드를 눌렀으면
      cardIndex = i;                              // 그 카드를 가운데로
      renderCards();                              // 화면 갱신
      return;                                     // 여기서 끝(표지는 안 엶)
    }
    if (card.classList.contains("locked")) return; // 잠긴 카드는 아직 열 수 없음
    openCover(i);                                 // 가운데의 열린 카드 → 그 스테이지의 표지 화면으로!
  });
});

// ── 이 스테이지의 기준값을 이미 쟀는가? (스테이지마다 재는 값이 다름) ──
function hasBaseline() {
  if (currentStage === 0) return bigThr > 0;      // 계단: 크게 벌림 기준값
  if (currentStage === 1) return pressMax > 0;    // 줄다리기: 꽉 다물기 기준값
  if (currentStage === 2) return puckerMax > 0;   // 뽀뽀 하트: 오므리기 기준값
  if (currentStage === 3) return puffDeltaCk > 0; // 복어 로켓: 연습에서 잰 "내 부풀림 변화량"이 있으면 바로 시작 가능
  if (currentStage === 4) return smileMax > 0;    // 미소 사진관: 연습에서 잰 "나의 활짝 미소" 기준값이 있으면 바로 시작 가능
  if (currentStage === 5) return tongueReady;     // 아이스크림 핥기: 기준값 대신 "연습을 마쳤는가"로 판단(고정 기준을 쓰는 게임이라서)
  return lrReady;                                 // 과일 분류: "나의 가운데"를 재 뒀는가 (기준값이 0일 수도 있어서 숫자 대신 이 표시로 판단)
}

// ── 표지 화면 열기 (idx = 스테이지 번호) ──
function openCover(idx) {
  currentStage = idx;                             // 지금부터 이 스테이지로 진행
  coverTitle.textContent = STAGES[idx].title;     // 표지 제목을 스테이지에 맞게
  coverDesc.innerHTML = STAGES[idx].desc;         // 표지 설명도(굵은 글씨가 있어서 innerHTML)
  mapScreen.hidden = true;                        // 카드 맵 숨기기
  coverScreen.hidden = false;                     // 표지 보이기
  screen = "cover";                               // 상태 갱신
  coverStartBtn.disabled = !hasBaseline();        // 기준값을 아직 안 쟀으면 "바로 시작" 잠금
  coverNote.textContent = hasBaseline()           // 상황에 맞는 안내 문구
    ? "기준을 이미 쟀어요 — 바로 시작할 수 있어요"
    : '처음에는 "연습하고 시작"으로 내 기준을 재요';
}

// ── 스테이지에 맞는 게이지만 보여주기 (계단 = 입 벌림 / 줄다리기 = 입 다물기 / 뽀뽀 하트 = 입술 오므림) ──
function applyMeters() {
  jawMeterBox.hidden = currentStage !== 0 && currentStage !== 5; // 입 벌림 게이지는 계단에서, 그리고 아이스크림 핥기 "연습" 화면에서
                                                  // (아이스크림 핥기는 입을 충분히 벌려야 혀가 인식돼서 연습 때 눈으로 확인하면 도움이 돼요.
                                                  //  게임이 시작되면 startRun에서 숨깁니다 — 전체 화면이라 글자와 겹치거든요)
  pressMeterBox.hidden = currentStage !== 1;      // 입 다물기 게이지는 줄다리기에서만
  puckerMeterBox.hidden = currentStage !== 2;     // 입술 오므림 게이지는 뽀뽀 하트에서만
  puffMeterBox.hidden = currentStage !== 3;       // 볼 부풀리기 값 상자는 복어 로켓에서만
  smileMeterBox.hidden = currentStage !== 4;      // 미소 게이지는 미소 사진관에서만
  lrMeterBox.hidden = currentStage !== 6;         // 혀 좌우 값 상자는 과일 분류에서만
  jawThr2.hidden = !(currentStage === 0 && bigThr > 0); // 금색 눈금(2칸 기준선)은 계단에서 기준을 이미 쟀을 때만
  // ↑ 저장된 기준값을 불러온 뒤에도 눈금이 제자리에 나오게, 그리고 아이스크림 핥기 연습 화면의 입 벌림 게이지에
  //   계단의 금색 눈금이 따라 나오지 않게 여기서 한 번에 정합니다
}

// ── 표지에서 돌아가기 ──
coverBackBtn.addEventListener("click", () => {
  coverScreen.hidden = true;                      // 표지 숨기기
  mapScreen.hidden = false;                       // 카드 맵 보이기
  screen = "map";                                 // 상태 갱신
});

// ═══ 카메라 켜기 & 게임 화면(분할) 전환 ═══
let cameraOn = false;                             // 카메라가 이미 켜져 있는가
let loopStarted = false;                          // 게임 루프가 이미 돌고 있는가

// 카메라가 안 켜져 있으면 켬(이미 켜져 있으면 그냥 통과)
async function ensureCamera() {
  if (cameraOn) return;                           // 이미 켜짐 → 할 일 없음
  coverNote.textContent = "카메라를 켜는 중…";     // 진행 상황 안내
  await startCamera(webcamEl);                    // 웹캠 + 얼굴 인식 준비(권한 팝업이 뜰 수 있음)
  cameraOn = true;                                // 켜짐 표시
}

// 좌우 분할 화면으로 전환하고 게임 루프 시작 (스테이지3은 분할 없이 카메라 전체 화면)
function showSplit() {
  coverScreen.hidden = true;                      // 표지 숨기기
  split.classList.toggle("cam-full", currentStage === 2 || currentStage === 5); // 뽀뽀 하트·아이스크림 핥기는 카메라 전체 화면 모드(각 스펙 §1 — 분할 없음)
  camBackBtn.hidden = currentStage !== 2 && currentStage !== 4 && currentStage !== 5 && currentStage !== 6; // 뽀뽀 하트·미소 사진관·아이스크림 핥기·과일 분류에서는 게임 도중에도 나갈 수 있게 돌아가기 버튼
  split.hidden = false;                           // 분할 화면 보이기
  resizeCanvas();                                 // 캔버스 크기 맞추기(보이기 전엔 크기가 0이라 꼭 여기서. 모드 전환 뒤에!)
  if (!loopStarted) {                             // 루프는 딱 한 번만 시작
    loopStarted = true;                           // 시작됨 표시
    requestAnimationFrame(loop);                  // 게임 루프 출발!
  }
}

// ── 연습 화면 준비(처음 상태로 되돌리고 보여줌) ──
function beginPractice() {
  practiceDone = 0;                               // 연습 횟수 0부터
  practiceGuide.innerHTML = STAGES[currentStage].guide; // 안내 문구를 스테이지에 맞게
  if (currentStage === 0) {                       // 계단(입 벌리기)이라면
    bigOpenBase = 0;                              // 크게 벌림 기준값 새로 잼
    bigThr = 0;                                   // 2칸 판정값도 초기화(연습 끝나면 다시 계산)
    jawThr2.hidden = true;                        // 금색 눈금도 숨김(다시 잰 후 표시)
  } else if (currentStage === 1) {                // 줄다리기(입 다물기)라면
    pressMax = 0;                                 // 꽉 다물기 기준값 새로 잼
    pressActive = false;                          // 힘주는 중 상태 초기화
    pressThr.hidden = true;                       // 판정선 눈금도 숨김(기준을 다시 잰 후 게임 시작 때 표시)
  } else if (currentStage === 2) {                // 뽀뽀 하트(입술 오므리기)라면
    puckerMax = 0;                                // 오므리기 기준값 새로 잼
    puckerActive = false;                         // 오므리는 중 상태 초기화
    puckerThr.hidden = true;                      // 판정선 눈금도 숨김(그리기 판정 단계에서 표시 예정)
  } else if (currentStage === 3) {                // 복어 로켓(볼 부풀리기)이라면
    baseCheek = 0; basePucker = 0;                // 평소 기준값 새로 잼
    baseSum = { ck: 0, pk: 0, n: 0 };             // 기준 재기 합계도 처음부터
    puffCalTime = 0;                              // 기준 재기 시간 0부터
    puffCalPhase = "base";                        // 연습은 "편안한 얼굴 기준 재기"부터 시작
    puffActive = false;                           // 부풀리는 중 상태 초기화
    gamePuffing = false;                          // 지난 판의 게임 판정 상태도 정리("편안한 얼굴" 안내 중에 "부풀리는 중!"이 남아 있지 않게 — 검증 확정)
    puffDeltaCk = 0; puffDeltaPk = 0;             // 내 변화량 기준값도 새로 잼
  } else if (currentStage === 4) {                // 미소 사진관(미소 짓기)이라면 (★ else로 두면 스테이지가 늘 때 엉뚱하게 걸림 — 번호를 꼭 적어 둠)
    smileBase = 0;                                // 평소 미소 기준값 새로 잼
    smileSum = { s: 0, n: 0 };                    // 기준 재기 합계도 처음부터
    smileCalTime = 0;                             // 기준 재기 시간 0부터
    smileCalPhase = "wait";                       // 연습은 "안내문 읽을 여유"부터 시작(2초 뒤 기준 재기 — 검증 확정)
    smileBaseRetried = false;                     // 기준 "다시 재기" 기회도 새로
    smileActive = false;                          // 웃는 중 상태 초기화
    smileBest = 0;                                // 연습 중 최대 누적도 처음부터
    smileMax = 0;                                 // 활짝 미소 기준값도 새로 잼
    calmN = 0; calmTime = 0;                      // "조용한 표정" 관찰(기준 자가 보정)도 처음부터
    smileThr.hidden = true;                       // 판정선 눈금도 숨김(게임 시작 때 다시 표시)
  } else if (currentStage === 5) {                // 아이스크림 핥기(혀 내밀기)라면
    tongueOutState = false;                       // "혀 내민 상태" 기억 처음으로(내민 채 들어와도 바로 1회로 세지 않게)
    tongueReady = false;                          // 3회를 다 채웠을 때만 다시 열림(중간에 나가면 "바로 시작" 잠김 유지 — 미소 사진관과 같은 방식)
    tongueScan = null;                            // 지난 검사 결과 지우기
    lastScanTime = -1;                            // 검사 시각 기억도 초기화
  } else if (currentStage === 6) {                // 과일 분류(혀 좌우)라면
    lrBase = 0;                                   // 가운데 기준값 새로 잼
    lrReady = false;                              // 2초를 다 채웠을 때만 다시 열림(중간에 나가면 "바로 시작" 잠김 유지)
    lrCalTime = 0;                                // 잰 시간 0부터
    lrSum = { b: 0, n: 0 };                       // 기준 재기 합계도 처음부터
    tongueScan = null;                            // 지난 검사 결과 지우기
    lastScanTime = -1;                            // 검사 시각 기억도 초기화
    lrSmoothBuf = [];                             // 부드럽게 하려고 쌓아둔 값도 비우기
  }
  practiceDotsBox.hidden = currentStage === 6;    // 과일 분류만 동그라미를 안 씀 — "3회 반복"이 아니라 "2초 유지"로 재거든요
  practiceDots.forEach((d) => {                   // 동그라미 3개를
    d.textContent = "○";                          // 빈 동그라미로 되돌리고
    d.classList.remove("done");                   // 연두색 표시도 제거
  });
  practiceMsg.textContent = "천천히, 본인 속도로 하시면 돼요"; // 안내 문구 초기화
  if (currentStage === 3) {                       // 복어 로켓은 연습 첫머리가 "평소 기준 재기"라 안내를 그에 맞게 바꿈
    practiceGuide.innerHTML = "먼저, <b>편안한 얼굴</b>로<br>잠깐 기다려 주세요";  // 기준 재는 동안의 안내(끝나면 부풀리기 안내로 바뀜)
    practiceMsg.textContent = "평소 얼굴 기준을 재는 중이에요…";                    // 진행 상황 문구
  }
  if (currentStage === 4) {                       // 미소 사진관도 연습 첫머리가 "평소 기준 재기"라 안내를 그에 맞게 바꿈
    practiceGuide.innerHTML = "먼저, <b>편안한 표정</b>으로<br>잠깐 기다려 주세요"; // 기준 재는 동안의 안내(끝나면 활짝 웃기 안내로 바뀜)
    practiceMsg.textContent = "천천히 읽고, 편안하게 계시면 돼요";                  // 여유 시간 문구(기준을 재기 시작하면 카운트다운으로 바뀜)
  }
  if (currentStage === 6) {                       // 과일 분류는 연습이 통째로 "가운데 기준 재기"라 안내를 그에 맞게 바꿈
    // ★ "혀를 쏙 내밀고"라고 하면 혀를 앞으로 빼서 기준이 흔들립니다(실측: 기준이 +0.01 → +0.10으로 튐).
    //   입 안에 둔 채로 재야 게임 중 자세와 같아져서 기준이 안정돼요.
    practiceGuide.innerHTML = "입을 <b>아~</b> 벌린 채<br>혀끝을 <b>입 한가운데</b>에 두세요"; // 무엇을 하면 되는지
    practiceMsg.textContent = "나의 '가운데'를 재는 중이에요…";                     // 진행 상황 문구(재기 시작하면 카운트다운으로 바뀜)
  }
  gameStartBtn.disabled = true;                   // 게임 시작 버튼 다시 잠금
  practicePanel.hidden = false;                   // 연습 카드 보이기
  applyMeters();                                  // 이 스테이지에 맞는 게이지만 표시
  screen = "practice";                            // 상태 갱신
}

// ── 게임 한 판 시작(그 스테이지의 세계·기록 초기화) ──
function startRun() {
  repCount = 0;                                   // 반복 횟수 0부터
  bigCount = 0;                                   // 크게 벌림 횟수 0부터
  if (currentStage === 0) {                       // 계단이라면
    resetStairs();                                // 토끼·계단·폭죽 처음 상태로
  } else if (currentStage === 1) {                // 줄다리기라면
    resetTug();                                   // 시합(세트·타이머) 처음 상태로
    tugHolding = false;                           // "버티는 중" 상태 기억도 처음부터
    thrTickSet = -1;                              // 게이지 눈금도 새로 그리게 초기화
    refreshHoldThr();                             // 1세트 판정선 계산 + 눈금 배치
    pressThr.hidden = false;                      // 판정선 눈금 보이기 ("이 선 위로 유지!")
  } else if (currentStage === 2) {                // 뽀뽀 하트(스테이지3)라면
    resetHeart();                                 // 하트 채움·세트·기록 몽땅 처음으로(새 판은 빈 하트 1세트부터)
    heartPuckering = false;                       // "오므린 중" 상태 기억도 처음부터
    drawThr = puckerMax * DRAW_RATIO;             // 그리기 판정선 = 내 기준값의 60%
    puckerThr.style.left = Math.min(drawThr * 100, 98) + "%"; // 게이지 위 눈금을 내 판정선 위치로 이동
    puckerThr.hidden = false;                     // 판정선 눈금 보이기 ("이 선을 넘게 오므리면 그려져요!")
  } else if (currentStage === 3) {                // 복어 로켓(스테이지4)이라면
    resetPuffer();                                // 바닷속·복어·발사 기록 처음 상태로
    gamePuffing = false;                          // "부풀리는 중" 상태 기억도 처음부터
    puffActive = false;                           // 연습용 상태도 정리 — 부풀린 채 "게임 시작"을 눌러도 "부풀리는 중!" 표시가 남지 않게(검증 확정)
    puffThrCk = puffDeltaCk * PUFF_THR_RATIO;     // 게임 판정선 = 연습에서 잰 내 볼 변화량의 60%
    puffThrPk = puffDeltaPk * PUFF_THR_RATIO;     // 게임 판정선 = 내 입술 변화량의 60%
  } else if (currentStage === 5) {                // 아이스크림 핥기(스테이지6)라면
    tongueOutState = false;                       // "혀 내민 상태" 기억 처음으로(내민 채 시작해도 첫 입이 바로 먹히지 않게)
    tongueReps = 0;                               // 혀 내밀기 횟수 기록도 0부터
    tongueScan = null;                            // 지난 판의 혀 검사 결과도 지움
    lastScanTime = -1;                            // 검사 시각 기억도 초기화(새 판에서 곧바로 검사되게)
    resetIcecream();                              // 아이스크림(남은 양·먹은 입 수·연출) 처음 상태로
  } else if (currentStage === 6) {                // 과일 분류(스테이지7)라면
    tongueScan = null;                            // 지난 판의 혀 검사 결과 지우기
    lastScanTime = -1;                            // 검사 시각 기억도 초기화(새 판에서 곧바로 검사되게)
    lrSmoothBuf = [];                             // 부드럽게 하려고 쌓아둔 값 비우기(지난 판 값이 이어지지 않게)
    lrArmed = false;                              // ★ 판정은 잠근 채 시작 — 혀가 중앙에 있는 걸 한 번 확인한 뒤부터 셉니다(스펙 4단계)
    lrLeftDone = 0;                               // 왼쪽으로 인정된 횟수 0부터
    lrRightDone = 0;                              // 오른쪽으로 인정된 횟수 0부터
    lrPopDir = 0;                                 // "✓ 인정!" 표시 기억도 지우고
    lrPopTime = 99;                               // 표시 시간도 "지나간 지 오래"로(지난 판의 표시가 새 판 첫 화면에 남지 않게)
    lrPopKind = "ok";                             // 표시 종류도 처음 값으로
    resetFruit();                                 // ★ 과일 10개(사과 5·포도 5 섞기)·좌우 더미·연출 처음 상태로(스펙 5단계)
  } else if (currentStage === 4) {                // 미소 사진관(스테이지5)이라면 (★ else로 두면 스테이지가 늘 때 엉뚱하게 걸림 — 번호를 꼭 적어 둠)
    smileThrGame = Math.max(smileMax * SMILE_THR_RATIO, smileBase + 0.10); // 찰칵 판정선 = 활짝 미소의 60%. 단 평소 표정보다 최소 +0.10은 되게(평소 얼굴만으로 찍히지 않게 — 스테이지1 bigThr와 같은 안전장치)
    smileThr.style.left = Math.min(smileThrGame * 100, 98) + "%"; // 게이지 위 눈금을 내 판정선 위치로 이동
    smileThr.hidden = false;                      // 판정선 눈금 보이기 ("이 선을 넘게 웃으면 찰칵!")
    gameSmiling = false;                          // "웃는 중" 상태 기억도 처음부터
    smileHoldTime = 0;                            // 유지 시간 0부터
    snapWait = 0;                                 // 촬영 대기 없음(첫 찰칵부터 바로 가능)
    snapArmed = true;                             // 첫 촬영은 바로 준비됨
    waitReleased = false;                         // 대기 중 풀기 기억도 처음부터
    snapCount = 0;                                // 찍은 사진 수 0부터
    smileMode = "shoot";                          // 촬영 중 상태부터(5장 완성 마무리 아님)
    smileDoneTime = 0;                            // 마무리 인사 시간 0부터
    gamePeakSmile = 0;                            // 가장 큰 미소 기록도 0부터
    resetSmile();                                 // 사진관 연출(플래시·찰칵 문구·사진·사진사 안내) 처음 상태로
  }
  applyMeters();                                  // 이 스테이지에 맞는 게이지만 표시
  if (currentStage === 5) jawMeterBox.hidden = true; // ★ 아이스크림 핥기 게임 중엔 입 벌림 게이지 숨김 — 전체 화면이라 위 글자와 겹침(뽀뽀 하트와 같은 이유). 게이지는 연습 화면에서만
  if (currentStage === 2) puckerMeterBox.hidden = true; // ★ 뽀뽀 하트 게임 중엔 게이지 숨김 — 전체 화면이라 위 HUD 글자와 정통으로 겹침(검증 확정, 사용자 선택). 오므림 피드백은 커서 색(금색)이 담당, 게이지는 연습 화면에서만
  saveBaseline();                                 // 이 판에 실제로 쓰는 기준값을 한 번 더 저장(미소 사진관은 연습 화면에서 기준이 스스로 조금 보정될 수 있어서)
  screen = "game";                                // 게임 시작!
}

// ── 표지: "연습하고 시작" 버튼 ──
coverPracticeBtn.addEventListener("click", async () => {
  try {
    await ensureCamera();                         // 카메라 준비(이미 켜져 있으면 즉시 통과)
    beginPractice();                              // 연습 카드 준비(모든 스테이지 공통 — 과일 분류의 [임시] 우회도 제거됨)
    showSplit();                                  // 분할 화면으로 전환
  } catch (e) {
    console.error(e);                             // 실패 원인 콘솔에 남기기
    coverNote.textContent = "⚠ 카메라를 켤 수 없어요. 주소창 오른쪽 카메라 아이콘에서 「허용」 후 다시 눌러주세요.";
  }
});

// ── 표지: "바로 시작" 버튼(연습을 이미 한 사람용) ──
coverStartBtn.addEventListener("click", async () => {
  try {
    await ensureCamera();                         // 카메라 준비
    practicePanel.hidden = true;                  // 연습 카드는 건너뜀
    startRun();                                   // 바로 게임 시작
    showSplit();                                  // 분할 화면으로 전환
  } catch (e) {
    console.error(e);                             // 실패 원인 콘솔에 남기기
    coverNote.textContent = "⚠ 카메라를 켤 수 없어요. 주소창 오른쪽 카메라 아이콘에서 「허용」 후 다시 눌러주세요.";
  }
});

loadBaseline();                                   // 지난번에 잰 기준값 불러오기(있으면 표지에서 "바로 시작"이 바로 열림)
renderCards();                                    // 첫 화면: 카드 위치·점 표시 그리기

// ── 캔버스 크기를 화면 오른쪽 절반에 딱 맞추기 ──
// (캔버스는 "보이는 크기"와 "실제 그림 크기"가 따로라서 맞춰줘야 선명함)
function resizeCanvas() {
  canvas.width  = canvas.clientWidth;             // 실제 그림 가로 = 화면에 보이는 가로
  canvas.height = canvas.clientHeight;            // 실제 그림 세로 = 화면에 보이는 세로
  camRope.width  = camRope.clientWidth;           // 웹캠 위 밧줄 그림판도 같은 방식으로 맞춤
  camRope.height = camRope.clientHeight;          // (안 맞추면 그림이 흐릿하거나 어긋남)
}
window.addEventListener("resize", resizeCanvas);  // 창 크기가 바뀌면 다시 맞춤

// ── 게임 루프: 매 프레임(초당 약 60번) 반복 실행 ──
let lastNow = 0;                                  // 지난 프레임의 시각 기억(시간 차 계산용)
function loop(now) {
  // dt = 지난 프레임 이후 흐른 시간(초). 애니메이션을 "화면 성능과 무관하게" 같은 속도로 만들려고 씀
  const dtRaw = (now - lastNow) / 1000;           // 실제로 흐른 시간(1000으로 나눠 초 단위로)
  const dt = Math.min(0.05, dtRaw);               // 애니메이션용: 너무 큰 값은 0.05초로 제한(첫 프레임·탭 복귀 대비)
  const dtClock = Math.min(0.25, dtRaw);          // 시계용: 5초 버티기는 "실제 시간"으로 재야 해서 제한을 느슨하게(느린 컴퓨터에서도 정확하게)
  lastNow = now;                                  // 이번 시각을 다음 프레임을 위해 기억

  updateFace(now);                                // ① 이번 프레임의 얼굴 상태 갱신(camera.js)
  updateStatus();                                 // ② 왼쪽 인식 상태 표시 갱신
  updateJawMeter();                               // ③ 입 벌림 게이지 갱신
  updatePressMeter();                             // ③-2 입 다물기 게이지 갱신(스테이지2용)
  updatePuckerMeter();                            // ③-3 입술 오므림 게이지 갱신(스테이지3용)
  updatePuffMeter();                              // ③-4 볼 부풀리기 값 상자 갱신(스테이지4용)
  updateSmileMeter();                             // ③-5 미소 게이지 갱신(스테이지5용)
  updateTongueScan();                             // ③-6 입 안 색을 보고 혀 찾기(스테이지6·7 공용 — 연습·게임 둘 다. 아래 판정들보다 먼저 해둠)
  updateLRMeter();                                // ③-7 혀 좌우 값 상자 갱신(스테이지7용 — 위 검사 결과를 그대로 씀)
  updateMouthCount();                             // ④ 벌렸다 다물면 1회 카운트 → 계단 오르기(스테이지1)
  updatePressPractice();                          // ④-2 줄다리기 연습(꽉 다물기) 판정(스테이지2)
  updatePuckerPractice();                         // ④-3 뽀뽀 하트 연습(오므리기) 판정(스테이지3)
  updatePuffPractice(dtClock);                    // ④-4 복어 로켓 연습(기준 재기+부풀리기) 판정(스테이지4 — 기준 재기 2초는 실제 시간으로)
  updateSmilePractice(dtClock);                   // ④-5 미소 사진관 연습(기준 재기+활짝 웃기) 판정(스테이지5 — 기준 재기 2초는 실제 시간으로)
  updateTonguePractice();                         // ④-6 아이스크림 핥기 연습(혀 내밀기) 판정(스테이지6)
  updateLRPractice(dtClock);                      // ④-7 과일 분류 연습(가운데 기준 2초 재기) 판정(스테이지7 — 2초는 실제 시간으로)
  if (currentStage === 0) {                       // ⑤ 지금 스테이지의 세계 움직임 갱신 — 계단이라면
    updateStairs(dt);                             //    계단 세계 움직이기
  } else if (currentStage === 1) {                //    또는 줄다리기라면
    if (screen === "game") refreshHoldThr();      //    현재 세트에 맞는 판정선 최신화(세트가 바뀌면 눈금도 이동)
    updateTug(dtClock, isTugPressing());          //    시합 갱신(버티기 타이머라 "실제 시간" + 지금 버티는 중인지 전달)
    if (screen === "game" && isTugWon()) onTugWin(); // 승리 연출(끌려옴+폭죽)이 끝났으면 완료 카드 열기
  } else if (currentStage === 2) {                //    또는 뽀뽀 하트(스테이지3)라면
    updateHeartDraw();                            //    오므린 채 하트 선 위를 지나면 그 부분 채우기
    if (screen === "game" || screen === "clear") updateHeart(dtClock); // 세트·완성 판정 갱신(축하 시간이라 "실제 시간"으로. 완료 카드 뒤에서도 폭죽이 계속 움직이게 clear에서도)
    if (screen === "game" && isHeartWon()) onHeartWin(); // 마지막 축하(폭죽)가 끝났으면 완료 카드 열기
  } else if (currentStage === 3) {                //    또는 복어 로켓(스테이지4)이라면
    updatePuffer(dt);                             //    바닷속(물거품·복어 잔동작) 움직이기
    if (screen === "game" || screen === "clear") updatePufferGame(dtClock, isPuffingGame()); // 모으기 타이머라 "실제 시간"으로. 완료 카드 뒤에서도 폭죽이 계속 움직이게 clear에서도
    if (screen === "game" && isPufferWon()) onPufferWin(); // 골인 연출(폭죽)이 끝났으면 완료 카드 열기
  } else if (currentStage === 4) {                //    또는 미소 사진관(스테이지5)이라면 (★ else로 두면 스테이지가 늘 때 엉뚱하게 걸림 — 번호를 꼭 적어 둠)
    updateSmile(dt);                              //    사진관 연출(플래시·찰칵 문구) 시간 흘리기
    updateSmileGame(dtClock);                     //    미소 유지 → 찰칵 판정("실제 시간"으로 — 0.5초 유지를 정확히 재려고)
  } else if (currentStage === 5) {                //    또는 아이스크림 핥기(스테이지6)라면
    updateIcecreamEat();                          //    혀를 내밀었으면 한 입 먹기(스펙 6단계)
    if (screen === "game" || screen === "clear") { //    완료 카드 뒤에서도 폭죽이 계속 움직이게 clear에서도 갱신
      updateIcecream(dtClock, isNearIcecream());  //    아이스크림 갱신(반짝임·물방울·세트 전환·폭죽 — "실제 시간"으로)
    }
    if (screen === "game" && isIcecreamWon()) onIcecreamWin(); // 폭죽 연출이 끝났으면 완료 카드 열기
  } else if (currentStage === 6) {                //    또는 과일 분류(스테이지7)라면 (★ else로 두면 스테이지가 늘 때 엉뚱하게 걸림 — 번호를 꼭 적어 둠)
    updateLRJudge(dt);                            //    좌우 판정 + 중앙 복귀 디바운스(스펙 4단계 — 결과 표시 시간도 여기서 흐름)
    updateFruit(dtClock);                         //    과일 줄·밀려나기·폭죽 움직이기("실제 시간"으로 — 축하 3초가 느린 컴퓨터에서도 정확하게. 완료 카드 뒤에서도 폭죽이 계속 움직이게 화면 구분 없이)
    if (screen === "game" && isFruitWon()) onFruitWin(); // 축하(폭죽 3초)가 끝났으면 완료 카드 열기(스펙 6단계)
  }
  drawGame();                                     // ⑥ 오른쪽 게임 화면 그리기
  drawCamOverlay();                               // ⑥-2 왼쪽 카메라 화면 위 밧줄 그리기(줄다리기 게임 중에만)
  requestAnimationFrame(loop);                    // 다음 프레임 예약(계속 반복)
}

// ── 입 벌리기 1회 감지(디바운스) — 스테이지 1(계단) 전용 ──
// "벌렸다(0.60 이상) → 다시 다물었다(0.25 이하)" 한 사이클을 완성해야 1회로 셈.
// 계속 벌리고만 있으면 상태만 '벌림'으로 유지되고 카운트는 늘지 않음.
function updateMouthCount() {
  if (currentStage !== 0) return;                 // 줄다리기에서는 입 벌리기 판정 안 함
  if (!face.visible) return;                      // 얼굴이 안 보일 땐 판정하지 않음(오작동 방지)
  const jaw = face.blend.jawOpen || 0;            // 현재 입 벌림 점수 읽기

  if (!mouthIsOpen && jaw >= OPEN_THR) {          // [다문 상태였는데] 기준 이상으로 벌렸다면
    mouthIsOpen = true;                           // "벌린 상태"로 기억 (아직 카운트 안 함)
    peakJaw = jaw;                                // 이번 벌림의 최댓값 기록 시작
  } else if (mouthIsOpen) {                       // [벌린 상태 유지 중이라면]
    peakJaw = Math.max(peakJaw, jaw);             // 지금까지 중 가장 크게 벌린 값 갱신
    if (jaw <= CLOSE_THR) {                       // 충분히 다시 다물었다면
      mouthIsOpen = false;                        // "다문 상태"로 되돌림
      onMouthRep(peakJaw);                        // 1회 완성! (얼마나 크게 벌렸는지도 같이 전달)
    }
  }
}

// ── 입 벌리기 1회가 "완성"됐을 때 — 화면에 따라 다른 일을 함 ──
function onMouthRep(peak) {                       // peak = 이번에 가장 크게 벌린 값
  if (screen === "practice") {                    // 연습 화면이라면
    onPracticeRep(peak);                          //   → 연습 1회로 기록
  } else if (screen === "game") {                 // 게임 중이라면 (도착 연출·완료 화면에서는 무시)
    repCount = repCount + 1;                      //   → 재활 반복 횟수 +1
    const isBig = bigThr > 0 && peak >= bigThr;   //   → 내 기준선(금색)을 넘게 크게 벌렸나?
    if (isBig) bigCount = bigCount + 1;           //   → 크게 벌린 횟수도 기록(동작의 질)
    stepUp(isBig ? 2 : 1);                        //   → 크게 벌렸으면 2칸, 아니면 1칸 (동작 크기 = 보상!)
    if (getSteps() >= MOON_STEP) onReachMoon();   //   → 20칸 도착! 달 도착 연출 시작
  }
}

// ── 달 도착! 축하 연출 순서: 마지막 점프 → 폭죽 → 완료 카드 ──
function onReachMoon() {
  screen = "arriving";                            // 연출 중에는 입력을 받지 않음
  setTimeout(() => {                              // 1.2초 뒤(토끼가 달에 올라선 다음)
    startFireworks(canvas.width, canvas.height);  // 폭죽 7발 발사!
    setTimeout(() => {                            // 다시 1.3초 뒤(폭죽 구경 후)
      clearMsg.textContent = "토끼가 달에 도착했어요!"; // 완료 카드의 축하 문구(스테이지1용)
      clearStats.textContent =                    // 이번 판 기록 채우기
        "입 벌리기 " + repCount + "회 (크게 벌림 " + bigCount + "회)";
      const tot = addRecord({ reps: repCount, big: bigCount }); // 이번 판을 누적에 더하고 누적값 받기
      clearTotal.textContent =                    // 지금까지 쌓인 운동량 한 줄 더
        "지금까지 " + tot.plays + "판 · 입 벌리기 " + tot.reps + "회";
      clearPanel.hidden = false;                  // 완료 카드 보여주기
      stage1Badge.hidden = false;                 // 카드 맵의 1번 카드에 "✅ 완료!" 배지 달기
      screen = "clear";                           // 완료 화면 상태로
    }, 1300);
  }, 1200);
}

// ── 줄다리기 승리! 완료 카드 열기(폭죽은 카드 뒤에서 계속 터짐) ──
function onTugWin() {
  const rec = getTugRecord();                     // 이번 판 기록 가져오기(세트 수·총 버티기 시간)
  clearMsg.textContent = "줄다리기에서 이겼어요!"; // 완료 카드의 축하 문구(스테이지2용)
  clearStats.textContent =                        // 이번 판 기록 채우기(재활량 데이터)
    "입술 꽉 다물기 " + rec.sets + "세트 성공 (총 버티기 " + rec.totalHold.toFixed(1) + "초)";
  const tot = addRecord({ sets: rec.sets, hold: rec.totalHold }); // 이번 판을 누적에 더하고 누적값 받기
  clearTotal.textContent =                        // 지금까지 쌓인 운동량 한 줄 더
    "지금까지 " + tot.plays + "판 · 꽉 다물기 " + tot.sets + "세트";
  clearPanel.hidden = false;                      // 완료 카드 보여주기
  stage2Badge.hidden = false;                     // 카드 맵의 2번 카드에 "✅ 완료!" 배지 달기
  screen = "clear";                               // 완료 화면 상태로(이 함수가 다시 불리지 않게)
}

// ── 뽀뽀 하트 3세트 완성! 완료 카드 열기(폭죽은 카드 뒤에서 계속 터짐) ──
function onHeartWin() {
  const rec = getHeartRecord();                   // 이번 판 기록 가져오기(완성한 하트 수·총 그린 시간)
  clearMsg.textContent = "하트를 모두 그렸어요!";  // 완료 카드의 축하 문구(스테이지3용)
  clearStats.textContent =                        // 이번 판 기록 채우기(재활량 데이터)
    "입술 오므리기 " + rec.hearts + "세트 완성 (총 그리기 " + rec.totalTime.toFixed(1) + "초)";
  const tot = addRecord({ hearts: rec.hearts, time: rec.totalTime }); // 이번 판을 누적에 더하고 누적값 받기
  clearTotal.textContent =                        // 지금까지 쌓인 운동량 한 줄 더
    "지금까지 " + tot.plays + "판 · 하트 " + tot.hearts + "개 완성";
  clearPanel.hidden = false;                      // 완료 카드 보여주기
  stage3Badge.hidden = false;                     // 카드 맵의 3번 카드에 "✅ 완료!" 배지 달기
  screen = "clear";                               // 완료 화면 상태로(이 함수가 다시 불리지 않게)
}

// ── 복어 로켓 골인! 완료 카드 열기(폭죽은 카드 뒤에서 계속 터짐) ──
function onPufferWin() {
  const rec = getPufferRecord();                  // 이번 판 기록 가져오기(발사 횟수·총 모은 시간)
  gamePuffing = false;                            // 골인 순간 부풀리고 있었어도 완료 화면에 "부풀리는 중!" 표시가 남지 않게(검증 확정)
  clearMsg.textContent = "복어가 보물상자에 도착했어요!"; // 완료 카드의 축하 문구(스테이지4용)
  clearStats.textContent =                        // 이번 판 기록 채우기(재활량 데이터)
    "볼 부풀리기 " + rec.launches + "회 발사 (총 모으기 " + rec.totalHold.toFixed(1) + "초)";
  const tot = addRecord({ launches: rec.launches, hold: rec.totalHold }); // 이번 판을 누적에 더하고 누적값 받기
  clearTotal.textContent =                        // 지금까지 쌓인 운동량 한 줄 더
    "지금까지 " + tot.plays + "판 · 볼 부풀리기 " + tot.launches + "회";
  clearPanel.hidden = false;                      // 완료 카드 보여주기
  stage4Badge.hidden = false;                     // 카드 맵의 4번 카드에 "✅ 완료!" 배지 달기
  screen = "clear";                               // 완료 화면 상태로(이 함수가 다시 불리지 않게)
}

// ── 아이스크림 2개 완식! 완료 카드 열기(폭죽은 카드 뒤에서 계속 터짐) ──
function onIcecreamWin() {
  const rec = getIceRecord();                     // 이번 판 기록 가져오기(아이스크림 개수·총 입 수)
  clearMsg.textContent = "아이스크림을 다 먹었어요!"; // 완료 카드의 축하 문구(스테이지6용)
  clearStats.textContent =                        // 이번 판 기록 채우기(재활량 데이터)
    "혀 내밀기 " + tongueReps + "회 (아이스크림 " + rec.cones + "개 · " + rec.bites + "입 완성)";
  const tot = addRecord({ reps: tongueReps, cones: rec.cones, bites: rec.bites }); // 이번 판을 누적에 더하고 누적값 받기
  clearTotal.textContent =                        // 지금까지 쌓인 운동량 한 줄 더
    "지금까지 " + tot.plays + "판 · 혀 내밀기 " + tot.reps + "회";
  clearPanel.hidden = false;                      // 완료 카드 보여주기
  stage6Badge.hidden = false;                     // 카드 맵의 6번 카드에 "✅ 완료!" 배지 달기
  screen = "clear";                               // 완료 화면 상태로(이 함수가 다시 불리지 않게)
}

// ── 과일을 다 나눴다! 완료 카드 열기(폭죽은 카드 뒤에서 계속 터짐 — 스펙 6단계) ──
function onFruitWin() {
  const st = getFruitStats();                     // 이번 판 결과(나눈 개수·좌우 더미·헷갈린 횟수)
  clearMsg.textContent = "과일을 모두 나눴어요!";  // 완료 카드의 축하 문구(스테이지7용)
  clearStats.textContent =                        // 이번 판 기록 채우기(재활량 데이터 — 좌우 왕복 운동량)
    "혀 좌우 운동 " + (lrLeftDone + lrRightDone) + "회 (왼쪽 " + lrLeftDone + " · 오른쪽 " + lrRightDone + ")";
  const tot = addRecord({ fruits: st.sorted, left: lrLeftDone, right: lrRightDone }); // 이번 판을 누적에 더하고 누적값 받기
                                                  //   (왼쪽/오른쪽을 따로 쌓아 두면 나중에 좌우 비대칭을 살펴볼 수 있음 — 스펙 §5)
  clearTotal.textContent =                        // 지금까지 쌓인 운동량 한 줄 더
    "지금까지 " + tot.plays + "판 · 과일 " + tot.fruits + "개 분류";
  clearPanel.hidden = false;                      // 완료 카드 보여주기
  stage7Badge.hidden = false;                     // 카드 맵의 7번 카드에 "✅ 완료!" 배지 달기
  screen = "clear";                               // 완료 화면 상태로(이 함수가 다시 불리지 않게)
}

// ── "다시 하기" 버튼: 처음부터 다시 한 판(연습은 다시 안 함, 기준값 그대로) ──
retryBtn.addEventListener("click", () => {
  clearPanel.hidden = true;                       // 완료 카드 숨기기
  clearPanel.classList.remove("album-low");       // 카드 위치를 원래(가운데)로 — 미소 사진관 엔딩에서만 아래로 내려가 있음
  startRun();                                     // 계단·기록 초기화하고 바로 게임
});

// ── "카드 고르기로" 버튼: 스테이지 선택 화면으로 돌아가기 ──
mapBtn.addEventListener("click", () => {
  clearPanel.hidden = true;                       // 완료 카드 숨기기
  clearPanel.classList.remove("album-low");       // 카드 위치를 원래(가운데)로 — 미소 사진관 엔딩에서만 아래로 내려가 있음
  split.hidden = true;                            // 분할 화면 숨기기(카메라는 계속 켜둠)
  mapScreen.hidden = false;                       // 카드 맵 보이기
  screen = "map";                                 // 상태 갱신
});

// ── [스테이지3·5] 왼쪽 위의 "카드 고르기로" 버튼 — 완료 카드 전에도 나갈 수 있게(둘 다 정식 — 사용자 확정) ──
camBackBtn.addEventListener("click", () => {
  practicePanel.hidden = true;                    // 혹시 떠 있던 연습 카드 숨기기
  clearPanel.hidden = true;                       // 혹시 떠 있던 완료 카드 숨기기
  clearPanel.classList.remove("album-low");       // 카드 위치도 원래(가운데)로 — 미소 사진관 엔딩에서만 아래로 내려가 있음
  split.hidden = true;                            // 전체 화면 숨기기(카메라는 계속 켜둠)
  mapScreen.hidden = false;                       // 카드 맵 보이기
  screen = "map";                                 // 상태 갱신
});

// ── 연습 1회 완료 처리(캘리브레이션 — 두 스테이지 공용) ──
function onPracticeRep(peak) {
  practiceDone = practiceDone + 1;                // 연습 횟수 +1
  if (currentStage === 0) {                       // 계단: 크게 벌림 기준값 갱신
    bigOpenBase = Math.max(bigOpenBase, peak);    // 3번 중 가장 큰 값을 저장
  } else if (currentStage === 1) {                // 줄다리기: 꽉 다물기 기준값 갱신
    pressMax = Math.max(pressMax, peak);          // 3번 중 가장 큰 값을 저장
  } else if (currentStage === 2) {                // 뽀뽀 하트: 오므리기 기준값 갱신
    puckerMax = Math.max(puckerMax, peak);        // 3번 중 가장 큰 값을 저장
  } else if (currentStage === 4) {                // 미소 사진관: 활짝 미소 누적값 갱신
    smileBest = Math.max(smileBest, peak);        // 3번 중 가장 큰 값을 모아둠(smileMax 확정은 3회를 다 채웠을 때 — 검증 확정: 중간에 나가면 "바로 시작"이 안 풀리게)
  }                                               // (복어 로켓은 볼·입술 두 변화량을 updatePuffPractice가 이미 저장해서 여기선 할 일 없음)

  // 완료한 만큼 동그라미를 ●(연두색)로 채우기
  for (let i = 0; i < practiceDots.length; i++) { // 동그라미 3개를 하나씩 보며
    if (i < practiceDone) {                       // 완료한 번호까지는
      practiceDots[i].textContent = "●";          // 채워진 동그라미로
      practiceDots[i].classList.add("done");      // 연두색 표시(css의 .done)
    }
  }

  if (practiceDone === 1) {                       // 1번째 완료
    practiceMsg.textContent = "잘했어요! 두 번만 더 해볼까요?";
  } else if (practiceDone === 2) {                // 2번째 완료
    practiceMsg.textContent = "좋아요! 마지막 한 번!";
  } else if (practiceDone >= 3) {                 // 3번째 완료 → 측정 끝!
    gameStartBtn.disabled = false;                // "게임 시작" 버튼 켜기

    if (currentStage === 0) {                     // ── 계단: 2칸 점프 기준 확정 ──
      practiceMsg.textContent = "참 잘했어요! 👏 (나의 크게 벌림 점수: " + bigOpenBase.toFixed(2) + ")";
      // 내 기준값의 90% 지점. 단 1칸 기준(0.60)과 너무 붙지 않게 최소 간격 확보
      bigThr = Math.max(bigOpenBase * BIG_OPEN_RATIO, OPEN_THR + 0.05); // 둘 중 큰 값 사용
      jawThr2.style.left = Math.min(bigThr * 100, 98) + "%"; // 게이지 위 금색 눈금을 내 기준 위치로 이동
      jawThr2.hidden = false;                     // 금색 눈금 보이기 ("여기 넘으면 2칸!")
    } else if (currentStage === 1) {              // ── 줄다리기: 꽉 다물기 기준 확정 ──
      practiceMsg.textContent = "참 잘했어요! 👏 (나의 꽉 다물기 점수: " + pressMax.toFixed(2) + ")";
      // 세트별 판정선(45%→50%→55%)은 게임에서 pressMax로 그때그때 계산함
    } else if (currentStage === 2) {              // ── 뽀뽀 하트: 오므리기 기준 확정 ──
      practiceMsg.textContent = "참 잘했어요! 👏 (나의 오므리기 점수: " + puckerMax.toFixed(2) + ")";
      // 그리기 판정선(내 기준값의 일정 비율)은 따라 그리기 단계(스펙 5단계)에서 계산 예정
    } else if (currentStage === 3) {              // ── 복어 로켓: 부풀림 변화량 확정 ──
      practiceMsg.textContent = "참 잘했어요! 👏 (나의 부풀림: 볼 +" + puffDeltaCk.toFixed(3) + " · 입술 +" + puffDeltaPk.toFixed(2) + ")";
      // 게임 판정선(내 변화량의 60% — PUFF_THR_RATIO)은 게임 시작 때 계산(스펙 3단계에서 사용)
    } else if (currentStage === 4) {              // ── 미소 사진관: 활짝 미소 기준 확정 ── (★ else 금지 — 스테이지가 늘 때 엉뚱하게 걸림)
      smileMax = smileBest;                       // ★ 3회를 다 채운 지금에야 personal_max 확정(스펙 §2 — 스테이지1의 bigThr 확정과 같은 방식)
      practiceMsg.textContent = "참 잘했어요! 👏 (나의 활짝 미소 점수: " + smileMax.toFixed(2) + ")";
      // 찰칵 판정선(내 기준값의 일정 비율)은 찰칵 판정 단계(스펙 3단계)에서 계산 예정
    } else if (currentStage === 5) {              // ── 아이스크림 핥기: 동작을 다 익혔음 ──
      tongueReady = true;                         // 3회를 다 채운 지금에야 "바로 시작"이 열림(중간 이탈 시엔 잠김 유지)
      practiceMsg.textContent = "참 잘했어요! 👏 이제 아이스크림을 먹으러 가요!";
      // 이 게임은 개인 기준값을 재지 않아요(혀 비율 0.35·입 벌림 0.55 고정) — 연습은 동작을 익히는 시간
    }

    saveBaseline();                               // ★ 방금 잰 기준값을 브라우저에 저장 — 다음에 켤 때 연습 없이 "바로 시작"
  }
}

// ── 줄다리기 연습 판정: "힘껏 다물었다(0.08↑) → 풀었다(0.05↓)" 한 번 = 연습 1회 ──
function updatePressPractice() {
  if (screen !== "practice" || currentStage !== 1) return; // 줄다리기 연습 화면에서만 동작
  if (!face.visible) return;                      // 얼굴이 안 보일 땐 판정하지 않음
  const p = pressStrength();                      // 현재 입 다물기 세기 읽기

  if (!pressActive && p >= PRESS_DETECT) {        // [쉬는 상태였는데] 힘을 주기 시작했다면
    pressActive = true;                           // "힘주는 중"으로 기억
    pressPeak = p;                                // 이번 힘주기의 최댓값 기록 시작
  } else if (pressActive) {                       // [힘주는 중이라면]
    pressPeak = Math.max(pressPeak, p);           // 지금까지 중 가장 센 값 갱신
    if (p <= PRESS_RELEASE) {                     // 힘을 풀었다면
      pressActive = false;                        // "쉬는 상태"로 되돌림
      onPracticeRep(pressPeak);                   // 연습 1회 완성! (얼마나 셌는지 전달)
    }
  }
}

// ── 뽀뽀 하트 연습 판정: "오므렸다(0.08↑) → 풀었다(0.05↓)" 한 번 = 연습 1회 ──
function updatePuckerPractice() {
  if (screen !== "practice" || currentStage !== 2) return; // 뽀뽀 하트 연습 화면에서만 동작
  if (!face.visible) return;                      // 얼굴이 안 보일 땐 판정하지 않음
  const p = puckerStrength();                     // 현재 오므림 세기 읽기

  if (!puckerActive && p >= PUCKER_DETECT) {      // [쉬는 상태였는데] 오므리기 시작했다면
    puckerActive = true;                          // "오므리는 중"으로 기억
    puckerPeak = p;                               // 이번 오므림의 최댓값 기록 시작
  } else if (puckerActive) {                      // [오므리는 중이라면]
    puckerPeak = Math.max(puckerPeak, p);         // 지금까지 중 가장 센 값 갱신
    if (p <= PUCKER_RELEASE) {                    // 입술을 풀었다면
      puckerActive = false;                       // "쉬는 상태"로 되돌림
      onPracticeRep(puckerPeak);                  // 연습 1회 완성! (얼마나 오므렸는지 전달)
    }
  }
}

// ── 복어 로켓 연습(캘리브레이션): ① 편안한 얼굴 기준 2초 → ② "부풀렸다(볼+입술 동시)→풀었다" 한 번 = 연습 1회 ──
function updatePuffPractice(dt) {
  if (screen !== "practice" || currentStage !== 3) return; // 복어 로켓 연습 화면에서만 동작
  if (!face.visible) return;                      // 얼굴이 안 보일 땐 판정하지 않음(기준 재기도 멈춤)

  if (puffCalPhase === "base") {                  // ── ① 평소(편안한 얼굴) 기준 재는 중 ──
    baseSum.ck += face.cheek;                     // 볼 너비 값 쌓기
    baseSum.pk += (face.blend.mouthPucker || 0);  // 입술 모음 값 쌓기
    baseSum.n += 1;                               // 몇 번 쌓았는지 세기(평균용)
    puffCalTime += dt;                            // 잰 시간 누적
    if (puffCalTime >= PUFF_BASE_SEC && baseSum.n > 0) { // 2초를 다 쟀다면
      baseCheek = baseSum.ck / baseSum.n;         // 평소 볼 너비 = 평균값
      basePucker = baseSum.pk / baseSum.n;        // 평소 입술 모음 = 평균값
      puffCalPhase = "puff";                      // 다음: 부풀리기 연습으로!
      practiceGuide.innerHTML = STAGES[3].guide;  // 안내를 "볼을 빵빵 부풀렸다가 풀어 보세요"로 교체
      practiceMsg.textContent = "기준 완료! 이제 볼을 빵빵 부풀려 보세요"; // 다음 할 일 안내
    }
    return;                                       // 기준 재는 동안엔 부풀림 판정 안 함
  }

  // ── ② 부풀리기 연습(3회) — 기준 대비 "변화량"으로 판정 ──
  const dCk = face.cheek - baseCheek;             // 볼 너비가 평소보다 얼마나 커졌나
  const dPk = (face.blend.mouthPucker || 0) - basePucker; // 입술 모음이 평소보다 얼마나 커졌나
  if (!puffActive && dCk > PUFF_DETECT_CK && dPk > PUFF_DETECT_PK) { // [쉬는 상태였는데] 볼·입술이 같이 커졌다면
    puffActive = true;                            // "부풀리는 중"으로 기억
    puffPeakCk = dCk;                             // 이번 부풀림의 볼 변화 기록 시작
    puffPeakPk = dPk;                             // 입술 변화도 기록 시작
  } else if (puffActive) {                        // [부풀리는 중이라면]
    puffPeakCk = Math.max(puffPeakCk, dCk);       // 지금까지 중 가장 큰 볼 변화 갱신
    puffPeakPk = Math.max(puffPeakPk, dPk);       // 가장 큰 입술 변화 갱신
    if (dPk < PUFF_RELEASE_PK) {                  // 입술이 평소 근처로 풀렸다면
      puffActive = false;                         // "쉬는 상태"로 되돌림
      puffDeltaCk = Math.max(puffDeltaCk, puffPeakCk); // 내 볼 변화량 기준 갱신(3회 중 최대)
      puffDeltaPk = Math.max(puffDeltaPk, puffPeakPk); // 내 입술 변화량 기준 갱신
      onPracticeRep(0);                           // 연습 1회 완성! (변화량은 위에서 저장했으니 값은 안 넘김)
    }
  }
}

// ── 미소 사진관 연습(캘리브레이션): ⓪ 안내 읽을 여유 2초 → ① 편안한 표정 기준 2초 → ② "활짝 웃었다→풀었다" 한 번 = 연습 1회 ──
function updateSmilePractice(dt) {
  if (screen !== "practice" || currentStage !== 4) return; // 미소 사진관 연습 화면에서만 동작
  if (!face.visible) return;                      // 얼굴이 안 보일 땐 판정하지 않음(여유·기준 재기도 멈춤)

  if (smileCalPhase === "wait") {                 // ── ⓪ 안내문을 읽을 여유 시간(검증 확정: 안내 읽는 동안의 표정이 기준으로 잡히지 않게) ──
    smileCalTime += dt;                           // 여유 시간 누적
    if (smileCalTime >= SMILE_WAIT_SEC) {         // 여유가 끝났다면
      smileCalTime = 0;                           // 시간을 0부터 다시(이제 기준 재기용)
      smileCalPhase = "base";                     // 다음: 평소 표정 기준 재기로!
    }
    return;                                       // 여유 시간엔 아무것도 재지 않음
  }

  if (smileCalPhase === "base") {                 // ── ① 평소(편한 표정) 기준 재는 중 ──
    smileSum.s += smileStrength();                // 미소 값 쌓기
    smileSum.n += 1;                              // 몇 번 쌓았는지 세기(평균용)
    smileCalTime += dt;                           // 잰 시간 누적
    practiceMsg.textContent =                     // 카운트다운 표시(검증 확정: 언제 끝나는지 보이게. 다시 재는 중이면 문구도 그에 맞게)
      (smileBaseRetried ? "조금 더 편안한 표정으로~ 다시 재는 중… " : "평소 표정을 재는 중… ")
      + Math.max(1, Math.ceil(SMILE_BASE_SEC - smileCalTime));
    if (smileCalTime >= SMILE_BASE_SEC && smileSum.n > 0) { // 2초를 다 쟀다면
      smileBase = smileSum.s / smileSum.n;        // 평소 미소 = 평균값
      if (smileBase >= SMILE_BASE_HIGH && !smileBaseRetried) { // ★ 기준이 수상하게 높다 = 재는 동안 웃고 있었을 수 있음(검증 확정 대응)
        smileBaseRetried = true;                  // 다시 재기는 딱 한 번만(원래 표정이 높은 분 배려)
        smileSum = { s: 0, n: 0 };                // 합계 처음부터
        smileCalTime = 0;                         // 시간도 처음부터
        smileCalPhase = "wait";                   // ★ 바로 다시 재지 않고 여유부터 — 표정을 풀 시간을 드림(검증 확정: 문구가 뜨자마자 재면 웃음이 또 담김)
        practiceMsg.textContent = "조금 더 편안한 표정으로~ 잠깐 쉬었다가 다시 재볼게요"; // 다시 재기 예고(여유 동안 그대로 보임)
        return;                                   // 여유가 끝나면 위 wait → base 흐름을 다시 탐
      }
      smileCalPhase = "smile";                    // 다음: 활짝 웃기 연습으로!
      practiceGuide.innerHTML = STAGES[4].guide;  // 안내를 "활짝 웃었다가 표정을 풀어 보세요"로 교체
      practiceMsg.textContent = "기준 완료! 이제 활짝 웃어 보세요"; // 다음 할 일 안내
    }
    return;                                       // 기준 재는 동안엔 웃음 판정 안 함
  }

  // ── ② 활짝 웃기 연습(3회) — 판정은 전부 "기준 대비 변화량"으로(들어감 +0.15 / 풀림 +0.08, 항상 일정한 폭) ──
  const s = smileStrength();                      // 현재 미소 세기 읽기

  // ★ 기준 자가 보정: "조용한 표정"(출렁임 0.08 이하)이 2초 이어지고 그 평균이 기준보다 확실히 낮으면 → 그게 진짜 평소 표정
  //   (기준 재는 동안 웃고 있었어도, 나중에 편안해지면 기준이 저절로 맞춰짐. 말하기는 값이 출렁여서, 삼킴은 짧아서 여기 안 걸림 — 검증에서 확정된 이전 방식(순간값 추종)의 오염 결함을 시간·안정 조건으로 막음)
  if (!smileActive) {                             // 웃는 중이 아닐 때만 관찰(웃음을 기준으로 착각하지 않게)
    if (calmN === 0 || Math.max(calmMax, s) - Math.min(calmMin, s) > SMILE_CALM_RANGE) { // 관찰 전이거나 표정이 출렁였다면
      calmMin = s; calmMax = s; calmSum = s; calmN = 1; calmTime = 0; // 지금부터 다시 관찰 시작
    } else {                                      // 조용한 표정이 이어지는 중이라면
      calmMin = Math.min(calmMin, s);             // 구간 최소 갱신
      calmMax = Math.max(calmMax, s);             // 구간 최대 갱신
      calmSum += s; calmN += 1;                   // 평균용 합계 누적
      calmTime += dt;                             // 조용한 시간 누적
      if (calmTime >= SMILE_CALM_SEC && calmSum / calmN < smileBase - SMILE_CALM_DROP) { // 2초간 조용히, 기준보다 확실히 낮게 머물렀다면
        smileBase = calmSum / calmN;              // 기준을 그 평균으로 보정(내려가는 쪽만 — 진짜 평소 표정)
        calmN = 0; calmTime = 0;                  // 관찰 다시 시작
      }
    }
  }

  const dS = s - smileBase;                       // 미소가 평소보다 얼마나 커졌나
  if (!smileActive && dS >= SMILE_DETECT) {       // [쉬는 상태였는데] 평소보다 확 커졌다면
    smileActive = true;                           // "웃는 중"으로 기억
    smilePeak = s;                                // 이번 웃음의 최댓값 기록 시작(절대값 — personal_max용)
    calmN = 0; calmTime = 0;                      // 조용한 표정 관찰은 중단(웃는 중이니까)
  } else if (smileActive) {                       // [웃는 중이라면]
    smilePeak = Math.max(smilePeak, s);           // 지금까지 중 가장 큰 미소 갱신
    if (dS <= SMILE_RELEASE) {                    // 표정을 풀었다면(기준 근처까지 내려옴)
      smileActive = false;                        // "쉬는 상태"로 되돌림
      onPracticeRep(smilePeak);                   // 연습 1회 완성! (얼마나 활짝 웃었는지 전달)
    }
  }
}

// ── 찰칵 순간의 웹캠 화면을 사진으로 캡처(스펙 4단계 — 이 게임의 핵심 기술) ──
// 화면에 보이는 거울 모드 그대로, 가운데를 정사각형으로 잘라 작은 캔버스에 담아 돌려줌
function captureSmilePhoto() {
  const vw = webcamEl.videoWidth;                 // 웹캠 영상의 원래 가로 크기
  const vh = webcamEl.videoHeight;                // 웹캠 영상의 원래 세로 크기
  if (!vw || !vh) return null;                    // 영상이 아직 준비 전이면 캡처 불가(조용히 건너뜀)
  const size = Math.min(vw, vh);                  // 정사각형 한 변 = 가로·세로 중 짧은 쪽
  const sx = (vw - size) / 2;                     // 가로 가운데를 자르기 위한 시작점
  const sy = (vh - size) / 2;                     // 세로 가운데를 자르기 위한 시작점
  const photo = document.createElement("canvas"); // 사진을 담을 새 캔버스(화면에는 안 붙임)
  photo.width = 320;                              // 사진 크기(폴라로이드 표시용으로 충분)
  photo.height = 320;
  const pctx = photo.getContext("2d");            // 사진 캔버스의 붓
  pctx.translate(320, 0);                         // 좌우 반전 준비(기준점을 오른쪽 끝으로)
  pctx.scale(-1, 1);                              // 거울 모드 — 화면에서 보던 내 모습 그대로 찍히게
  pctx.drawImage(webcamEl, sx, sy, size, size, 0, 0, 320, 320); // 영상 가운데 정사각형을 사진에 옮겨 담기
  return photo;                                   // 완성된 사진 돌려주기
}

// ── 미소 사진관 게임 판정: 판정선 이상 미소를 0.5초 유지 → 찰칵! (스펙 3단계) ──
function updateSmileGame(dt) {
  if (screen !== "game" || currentStage !== 4) return; // 미소 사진관 게임 중일 때만
  if (snapWait > 0) {                             // 찰칵 직후의 대기(연출) 시간이라면
    snapWait -= dt;                               // 대기 시간 줄이기
    gameSmiling = false;                          // 대기가 끝나면 웃음을 처음부터 다시 감지(연속 오촬영 방지)
    smileHoldTime = 0;                            // 유지 시간도 0부터
    if (face.visible && smileStrength() < Math.max(smileThrGame * SMILE_KEEP_RATIO, smileBase + 0.05)) {
      waitReleased = true;                        // 대기 중에 표정을 풀었다면 기억해 둠(찰칵 반사로 풀었다가 칭찬 보고 다시 웃는 자연스러운 반응 — 검증 확정)
    }
    if (snapWait <= 0) {                          // 대기가 막 끝났다면
      if (snapCount >= SNAP_GOAL) {               // 5장을 다 찍었다면
        smileMode = "done";                       // 마무리 인사("와~ 다 찍었어요")로 넘어감
      } else if (waitReleased) {                  // 대기 중 이미 표정을 풀었었다면
        snapArmed = true;                         // 또 풀라고 하지 않고 바로 다음 촬영 준비
        restartCue();                             // 사진사 안내도 처음부터("자~ 웃으세요")
      } else {                                    // 대기 내내 미소를 유지했다면
        snapArmed = false;                        // ★ 표정을 한 번 풀어야 다음 촬영 준비(연속 오촬영 방지 — 사용자 확정. 사진사 안내는 풀리는 순간 다시 시작)
      }
    }
    return;                                       // 대기 중엔 판정하지 않음
  }
  if (smileMode === "done") {                     // ── 5장 완성! 마무리 인사 중 ──
    smileDoneTime += dt;                          // 인사 보여준 시간 누적
    if (smileDoneTime >= SMILE_DONE_SEC) {        // 잠깐 인사가 끝났다면
      smileMode = "album";                        // 감성 엔딩(앨범)으로!
      startAlbum();                               // 앨범 연출 시작(사진들이 한 줄로 모이고 "오늘의 미소"가 떠오름 — smile.js)
    }
    return;                                       // 마무리 중엔 판정하지 않음
  }
  if (smileMode === "album") {                    // ── 감성 엔딩(앨범) 감상 중 ──
    if (getAlbumTime() >= ALBUM_SEC) onSmileWin(); // 충분히 감상한 뒤 아래쪽 완료 카드 열기(onSmileWin이 screen을 바꿔 다시 안 옴. 앨범은 카드 뒤에 계속 보임)
    return;                                       // 감상 중엔 판정하지 않음
  }
  if (!face.visible) return;                      // 얼굴이 안 보일 땐 판정 잠깐 멈춤(상태는 보존 — 다시 보이면 이어짐)
  const s = smileStrength();                      // 현재 미소 세기 읽기
  const releaseLine = Math.max(smileThrGame * SMILE_KEEP_RATIO, smileBase + 0.05); // 해제선 = "웃음이 풀렸다"고 보는 선(판정선의 75%, 단 평소 표정+0.05 아래로는 안 내려감 — 검증 확정)
  if (!snapArmed) {                               // [찰칵 후 아직 표정을 안 풀었다면] — 다음 촬영 준비 전
    if (s < releaseLine) {                        // 표정을 풀었다면
      snapArmed = true;                           // 다음 촬영 준비 완료!
      restartCue();                               // 사진사 안내도 이 순간부터 처음부터("자~ 웃으세요" — 문구가 카운트 중간으로 튀지 않게, 사용자 확정)
    }
    return;                                       // 풀기 전까지는 감지 시작 안 함(웃음을 계속 유지하는 건 자유 — 실패 아님, 화면이 "풀었다가~" 안내)
  }
  if (!gameSmiling) {                             // [아직 웃는 중이 아니라면]
    if (s >= smileThrGame) {                      // 판정선을 넘게 웃었다면
      gameSmiling = true;                         // "웃는 중" 시작!
      smileHoldTime = 0;                          // 유지 시간 재기 시작
    }
  } else {                                        // [웃는 중이라면]
    gamePeakSmile = Math.max(gamePeakSmile, s);   // 게임 중 가장 큰 미소 갱신(재활 기록 — 미소 강도)
    if (s < releaseLine) {                        // 해제선 아래로 떨어졌다면(유지 중 살짝 떨리는 건 판정선~해제선 사이라 봐줌)
      gameSmiling = false;                        // 웃음이 풀렸다 — 처음부터 다시
      smileHoldTime = 0;                          // 유지 시간도 다시 0부터(실패 아님, 천천히 다시 웃으면 됨)
      restartCue();                               // 사진사 안내도 리듬 처음부터(웃다 말았을 때 "둘!" 같은 카운트 중간으로 문구가 튀지 않게 — 사용자 확정)
    } else {                                      // 여전히 웃는 중이라면
      smileHoldTime += dt;                        // 유지 시간 누적
      if (smileHoldTime >= SMILE_HOLD_SEC) {      // 0.5초를 채웠다면 — 찰칵! 📸
        snapCount = snapCount + 1;                // 찍은 사진 수 +1(재활 기록)
        addSnapPhoto(captureSmilePhoto());        // ★ 이 순간의 웹캠 화면을 캡처해서 폴라로이드로 빨랫줄에 걸기(스펙 4단계)
        snapEffect();                             // 플래시·"찰칵!" 연출 시작(smile.js)
        snapWait = SNAP_WAIT_SEC;                 // 다음 촬영까지 대기(연출 시간)
        waitReleased = false;                     // 이번 대기 동안 표정을 푸는지 새로 지켜봄
        gameSmiling = false;                      // 웃음 상태 초기화
        smileHoldTime = 0;                        // 유지 시간 초기화
      }
    }
  }
}

// ── 미소 사진관 5장 완성! 아래쪽 완료 카드 열기(앨범은 카드 뒤에 계속 보임) ──
function onSmileWin() {
  clearMsg.textContent = "미소 사진 다섯 장을 모두 찍었어요!"; // 완료 카드의 축하 문구(스테이지5용)
  clearStats.textContent =                        // 이번 판 기록 채우기(재활량 데이터 — 스펙 §5 미소 횟수·강도)
    "활짝 미소 " + snapCount + "장 촬영 (가장 큰 미소 " + gamePeakSmile.toFixed(2) + ")";
  const tot = addRecord({ photos: snapCount }, { peak: gamePeakSmile }); // 사진 수는 더하고, 가장 큰 미소는 최고 기록만 남김
  clearTotal.textContent =                        // 지금까지 쌓인 운동량 한 줄 더
    "지금까지 " + tot.plays + "판 · 미소 사진 " + tot.photos + "장";
  clearPanel.classList.add("album-low");          // ★ 이 스테이지만 카드를 아래쪽에 작게 — 위의 앨범(사진 5장)을 가리지 않게(사용자 확정)
  clearPanel.hidden = false;                      // 완료 카드 보여주기
  stage5Badge.hidden = false;                     // 카드 맵의 5번 카드에 "✅ 완료!" 배지 달기
  screen = "clear";                               // 완료 화면 상태로(이 함수가 다시 불리지 않게)
}

// ── "게임 시작" 버튼: 연습 카드를 닫고 무한계단으로 ──
gameStartBtn.addEventListener("click", () => {
  practicePanel.hidden = true;                    // 연습 카드 숨기기
  startRun();                                     // 계단·기록 초기화하고 게임 시작
});

// (여기 있던 [임시] 키보드 대체 입력 — Space·Shift+Space = 계단 한 칸/두 칸, P키 = 줄다리기 —
//  은 카메라 없이 흐름을 시험하려고 두었던 것이라 마무리하며 걷어냈습니다. 이제 모든 판정은 얼굴 인식으로만 합니다)

// ── 입 벌림 게이지 갱신(웹캠 위쪽) ──
function updateJawMeter() {
  const jaw = face.blend.jawOpen || 0;            // 입 벌림 점수 읽기(없으면 0). 범위는 0(다뭄)~1(최대)
  jawValue.textContent = jaw.toFixed(2);          // 소수점 둘째 자리까지 숫자로 표시 (예: 0.37)
  jawFill.style.width = (jaw * 100) + "%";        // 게이지 막대를 값의 비율만큼 채움 (0.37 → 37%)
}

// ── 입 다물기(입술 힘) 값 읽기 — 스테이지2 줄다리기의 핵심 값 ──
// 왼쪽·오른쪽 입술 누름 점수의 평균 = 입술을 얼마나 꽉 다물고 있는가 (0~1)
function pressStrength() {
  const l = face.blend.mouthPressLeft || 0;       // 왼쪽 입술 누름 점수(없으면 0)
  const r = face.blend.mouthPressRight || 0;      // 오른쪽 입술 누름 점수(없으면 0)
  return (l + r) / 2;                             // 둘의 평균을 돌려줌
}

// ── 현재 세트에 맞는 판정선 최신화(세트가 바뀌면 게이지 눈금도 옮김) ──
function refreshHoldThr() {
  const s = getTugSet();                          // 지금 몇 세트인가(0부터)
  holdThr = pressMax * SET_RATIOS[s];             // 판정선 = 내 기준값 × 이번 세트 비율(45%→50%→55%)
  if (thrTickSet !== s) {                         // 세트가 바뀌어 눈금을 옮겨야 할 때만
    pressThr.style.left = Math.min(holdThr * 100, 98) + "%"; // 눈금을 새 판정선 위치로 이동
    thrTickSet = s;                               // 어느 세트 기준인지 기억
    tugHolding = false;                           // ★ 새 세트는 새(더 높은) 판정선을 한 번 넘어야 시작 — 지난 세트의 "버티는 중"이 이월되면 세트별 강도 상승이 무의미해짐
  }
}

// ── 영상 속 한 점(0~1)을 카메라 화면 좌표로 바꾸기(거울 반전 + 꽉 채움 잘림 보정) ──
// 얼굴 점은 "영상 기준 0~1" 좌표로 오는데, 화면에는 확대·잘림·거울 반전이 적용돼 있어서 그대로 쓰면 어긋납니다.
function pointOnPanel(nx, ny) {
  const pw = camRope.width;                       // 밧줄 그림판의 가로 크기
  const ph = camRope.height;                      // 밧줄 그림판의 세로 크기
  const vw = webcamEl.videoWidth || 640;          // 웹캠 영상의 원래 가로(아직 모르면 640)
  const vh = webcamEl.videoHeight || 480;         // 웹캠 영상의 원래 세로(아직 모르면 480)
  const scale = Math.max(pw / vw, ph / vh);       // 화면을 꽉 채우는 배율(CSS의 object-fit: cover와 같은 계산)
  const ox = (pw - vw * scale) / 2;               // 확대로 잘려나간 가로 여백(음수 = 좌우가 잘림)
  const oy = (ph - vh * scale) / 2;               // 확대로 잘려나간 세로 여백
  const x = ox + nx * vw * scale;                 // 영상 속 위치 → 화면 위치(가로)
  const y = oy + ny * vh * scale;                 // 영상 속 위치 → 화면 위치(세로)
  return { x: pw - x, y: y };                     // 웹캠이 거울 모드(좌우 반전)라 가로만 뒤집어서 돌려줌
}

// ── 입 중심 위치를 카메라 화면 좌표로 (위 변환을 그대로 씀) ──
function mouthOnPanel() {
  if (!face.mouth.has) return null;               // 아직 한 번도 입을 못 찾았을 때만 위치 없음(잠깐 끊겨도 마지막 위치를 계속 씀)
  return pointOnPanel(face.mouth.x, face.mouth.y); // 영상 좌표 → 화면 좌표
}

// ── [스테이지6] 매 프레임 입 안 색을 검사해서 혀 픽셀 찾기(스펙 2단계) ──
function updateTongueScan() {
  if (currentStage !== 5 && currentStage !== 6) return; // 혀를 쓰는 두 게임(아이스크림 핥기·과일 분류)에서만 검사(다른 게임에서는 낭비)
  if ((screen !== "game" && screen !== "practice") || !face.visible || !face.hasLip) { // 연습·게임 화면이 아니거나 얼굴·입을 못 찾았으면
    tongueScan = null;                            // 지난 결과를 지우고(옛 그림이 남아 있지 않게)
    lastScanTime = -1;                            // 기억해 둔 영상 시각도 지움(다시 켜면 곧바로 검사되게)
    lrSmoothBuf = [];                             // 부드럽게 하려고 쌓아둔 값도 비움(옛 값이 섞이지 않게)
    return;                                       // 검사하지 않음
  }
  // 웹캠은 보통 초당 30장인데 화면은 초당 60번 그려요. 같은 영상을 두 번 검사하면 헛일이라 건너뜁니다
  if (webcamEl.currentTime === lastScanTime) return; // 아직 새 영상이 안 왔으면 지난 결과를 그대로 씀
  lastScanTime = webcamEl.currentTime;            // 이번에 검사한 영상 시각 기억
  tongueScan = scanTongue(webcamEl, face.innerLip, false); // 웹캠 그림의 입 안을 들여다보기(결과 = 혀 비율·좌우 점 수 등.
                                                  //   세 번째 값 false = 색칠 그림은 안 만듦 — 진단할 때만 true로, 위 import 주석 참고)
  if (currentStage === 6) lrPushSmooth();         // 과일 분류: 새 영상이 왔으니 이번 값을 평균용으로 하나 쌓기
}

// ── [스테이지7] 지금 혀가 어느 쪽에 있나? (balance 값 계산) ──
// balance = (왼쪽 혀 점 − 오른쪽 혀 점) ÷ (좌+우 혀 점의 합)
//   +1에 가까울수록 내 몸 기준 왼쪽 / −1에 가까울수록 오른쪽 / 0 근처면 가운데
// ★ 좌우가 뒤집히지 않게 맞추는 일은 tongue.js의 MIRROR_LR이 담당합니다(웹캠 원본은 거울이 아니라서).
function lrBalance() {
  if (lrSmoothBuf.length === 0) return 0;         // 쌓인 값이 없으면 0(가운데)
  let s = 0;                                      // 합계를 담을 자리
  for (const v of lrSmoothBuf) s += v;            // 담아둔 값을 모두 더해서
  return s / lrSmoothBuf.length;                  // 개수로 나누면 평균 = 부드러워진 값
}

// ── [스테이지7] 새 웹캠 영상이 올 때마다 이번 값을 하나 쌓기(평균용) ──
// ★ 화면은 초당 60번 그리는데 웹캠은 초당 30장이라, "영상이 새로 올 때만" 쌓아야
//   정확히 4장 분량의 평균이 됩니다(같은 그림을 두 번 쌓으면 평균이 왜곡돼요).
function lrPushSmooth() {
  const sum = tongueScan ? (tongueScan.leftCount + tongueScan.rightCount) : 0; // 이번 장의 혀 점 수
  if (!tongueScan || sum < LR_MIN_PIX) {          // 혀가 안 보이거나 너무 조금 잡혔으면
    lrSmoothBuf = [];                             // 믿을 수 없는 값이라 쌓아둔 것을 비움(다시 처음부터)
    return;                                       // 이번 장은 넘어감
  }
  lrSmoothBuf.push((tongueScan.leftCount - tongueScan.rightCount) / sum); // 이번 장의 치우침을 쌓고
  if (lrSmoothBuf.length > LR_SMOOTH_N) lrSmoothBuf.shift(); // 정해진 개수보다 많아지면 오래된 것부터 버림
}

// ── [스테이지7] 지금 입을 충분히 벌려서 "잴 수 있는 상태"인가? ──
function lrCanSee() {
  return face.visible && (face.blend.jawOpen || 0) >= LR_JAW_MIN; // 얼굴이 보이고 입도 세로로 충분히 벌렸을 때만
}

// ── [스테이지7] 혀가 충분히 보이는가? (몇 점 안 잡혔을 땐 좌우 비율이 잡음이라 안 씀) ──
function lrEnoughTongue() {
  if (!tongueScan) return false;                  // 검사 결과가 없으면 아님
  if (lrSmoothBuf.length < LR_SMOOTH_N) return false; // ★ 평균할 4장이 다 쌓이기 전에는 안 믿음(검증 확정 수정)
                                                  //   버퍼가 비워진 직후엔 1장짜리 "생값"이 평균 행세를 하는데,
                                                  //   그 생값은 판정선 근처에서 떨려서 이중 카운트·오카운트의 구멍이 됐어요.
                                                  //   4장(약 0.13초)이 다시 쌓일 때까지 판정·재무장을 잠깐 보류합니다.
  return (tongueScan.leftCount + tongueScan.rightCount) >= LR_MIN_PIX; // 좌우를 합쳐 최소 점 수를 넘겨야 인정
}

// ── [스테이지7] ★ 판정에 실제로 쓰는 값 = 지금 balance − 내 가운데 기준 ──
// 연습을 안 했으면 lrBase가 0이라 balance 그대로입니다.
function lrValue() {
  return lrBalance() - lrBase;                    // 내 0점을 뺀 "치우침"
}

// ── [스테이지7] 지금 혀가 어느 쪽인가? (+1 = 왼쪽 / 0 = 중앙 / −1 = 오른쪽) ──
function lrDir() {
  if (!lrCanSee() || !lrEnoughTongue()) return 0; // 잴 수 없는 상태면 중앙으로 봄(오작동 방지)
  const v = lrValue();                            // 기준을 뺀 값
  if (v > LR_THR) return 1;                       // 기준보다 이만큼 왼쪽이면 왼쪽
  if (v < -LR_THR) return -1;                     // 반대면 오른쪽
  return 0;                                       // 사이는 중앙(스펙 §2의 중립 구간)
}

// ── [스테이지7] ★ 게임 판정(디바운스) — 스펙 4단계 ──
// 좌/우 판정이 한 번 인정되면 잠그고, 혀가 "중앙"으로 돌아와야(|판정값| < 0.07) 다음 판정을 인정합니다.
// ★ 중앙 복귀 확인은 "잴 수 있는 상태에서 값이 중앙"일 때만 합니다 — lrDir()은 입을 덜 벌리거나
//   혀가 잠깐 안 보여도 0(중앙)을 돌려주는데, 그것까지 복귀로 치면 혀를 왼쪽에 계속 둔 채
//   입 벌림만 흔들려도 판정이 또 나오는 구멍이 생겨서요(스펙이 막으라는 바로 그 사고).
function updateLRJudge(dt) {
  if (currentStage !== 6) return;                 // 과일 분류에서만 동작
  lrPopTime += dt;                                // "✓ 인정!" 표시 시간 흘리기(0.9초 지나면 사라짐)
  if (screen !== "game") return;                  // 판정은 게임 중에만(연습·완료 화면에서는 세지 않음)
  const d = lrDir();                              // 지금 방향(+1 왼쪽 / 0 중앙 / −1 오른쪽)
  if (d === 0) {                                  // 중앙이거나 잴 수 없는 상태라면
    if (lrCanSee() && lrEnoughTongue()) lrArmed = true; // 진짜 중앙을 눈으로 확인했을 때만 다음 판정 준비 완료
    return;                                       // 셀 것은 없으니 끝
  }
  if (!lrArmed) return;                           // 중앙을 안 거쳤으면 무시 — 이 한 줄이 "주르륵 사고"를 막습니다
  lrArmed = false;                                // 이번 판정을 썼으니 잠금(중앙을 거쳐야 다시 열림)
  if (d > 0) lrLeftDone += 1;                     // 왼쪽으로 1회 인정
  else lrRightDone += 1;                          // 오른쪽으로 1회 인정
  const res = onFruitDir(d);                      // ★ 앞 과일에게 알리기(스펙 5단계): 정답이면 옆 더미로 밀려나고, 틀리면 도리도리
  if (res === "idle") return;                     // 나눌 과일이 없으면(다 나눈 뒤 움직임) 표시 없이 끝(운동 횟수는 위에서 이미 셌음)
  lrPopKind = res;                                // 화면에 보여줄 결과("ok" = ✓ 인정 / "wrong" = 다시 해볼까요)
  lrPopDir = d;                                   // 방금 인정된 방향 기억(화면 표시용)
  lrPopTime = 0;                                  // 결과 표시 시작
}

// ── [스테이지7] 연습(캘리브레이션): 혀를 내밀고 "가운데"에 2초 → 그 평균이 나의 0점 ──
// ★ 관대형: 혀가 들어가거나 입이 다물리면 시간을 되돌리지 않고 그냥 "멈춰서 기다립니다"(재활 원칙 = 실패 없음).
//   제대로 하고 있는 프레임만 평균에 넣기 때문에, 중간에 쉬었다 다시 해도 기준이 오염되지 않아요.
function updateLRPractice(dt) {
  if (screen !== "practice" || currentStage !== 6) return; // 과일 분류 연습 화면에서만 동작
  if (lrReady) return;                            // 이미 다 쟀으면 더 재지 않음(게임 시작을 누를 때까지 값이 계속 바뀌지 않게)

  if (!lrCanSee()) {                              // 입을 덜 벌렸거나 얼굴이 안 보이면
    practiceMsg.textContent = "입을 아~ 크게 벌려 주세요"; // 무엇부터 하면 되는지 안내
    return;                                       // 시간을 쌓지 않고 기다림
  }
  if (!lrEnoughTongue()) {                        // 입은 벌렸는데 혀가 아직 잘 안 보이면
    practiceMsg.textContent = "혀끝을 입 한가운데에 두세요"; // 다음에 할 일만 안내(한 번에 하나씩)
    return;                                       // 역시 기다림
  }

  lrSum.b += lrBalance();                         // 지금 balance 값을 쌓고
  lrSum.n += 1;                                   // 몇 번 쌓았는지 세기(평균용)
  lrCalTime += dt;                                // 제대로 하고 있는 시간만 누적
  practiceMsg.textContent = "좋아요! 그대로… " + Math.max(1, Math.ceil(LR_BASE_SEC - lrCalTime)); // 남은 시간 카운트다운

  if (lrCalTime >= LR_BASE_SEC && lrSum.n > 0) {  // 2초를 다 쟀다면
    lrBase = lrSum.b / lrSum.n;                   // ★ 나의 가운데 기준 = 그동안의 평균
    lrReady = true;                               // 다 쟀다고 표시 → "바로 시작"도 열림
    gameStartBtn.disabled = false;                // "게임 시작" 버튼 켜기
    practiceMsg.textContent = "참 잘했어요! 👏 (나의 가운데 기준: " + fmtSign(lrBase) + ")"; // 잰 값 보여주기
    saveBaseline();                               // 브라우저에 저장(다음에 켜면 연습 없이 바로 시작)
  }
}

// ── 숫자 앞에 +/− 기호를 붙여 문자로 (혀 좌우 값은 부호가 방향이라 꼭 보이게) ──
function fmtSign(x) {
  return (x >= 0 ? "+" : "") + x.toFixed(2);      // 0 이상이면 + 를 직접 붙임(음수는 자동으로 −가 붙음)
}

// ── 가운데 정렬 글자를 "화면 폭에 맞춰" 그리기 — 넘치면 크기를 줄여 잘리지 않게 ──
// (검증 확정 수정: 좁은 분할 화면에서 긴 안내 문구의 앞뒤가 잘려 읽을 수 없었음)
// ctx2 = 붓, text = 문구, x·y = 가운데 기준 위치, size = 원하는 크기(px), color = 글자 색,
// maxW = 허용 폭(px), bold = 굵게 여부. 테두리 색·두께는 부르기 전에 정해 둔 값을 그대로 씁니다.
function drawFitCenter(ctx2, text, x, y, size, color, maxW, bold) {
  const weight = bold ? "bold " : "";             // 굵기 접두어(큰 안내만 굵게)
  let s = size;                                   // 일단 원하는 크기로 시작
  ctx2.font = weight + s + "px 'Malgun Gothic', sans-serif"; // 이 크기로 글꼴을 정해서
  const tw = ctx2.measureText(text).width;        // 실제 글자 폭을 재보고
  if (tw > maxW) {                                // 허용 폭을 넘치면
    s = Math.max(14, Math.floor(s * maxW / tw));  // 넘친 비율만큼 줄임(너무 작아지진 않게 최소 14px)
    ctx2.font = weight + s + "px 'Malgun Gothic', sans-serif"; // 줄인 크기로 다시 정함
  }
  ctx2.strokeText(text, x, y);                    // 흰 테두리 먼저
  ctx2.fillStyle = color;                         // 본 글자 색
  ctx2.fillText(text, x, y);                      // 본 글자
}

// ── [스테이지7] 혀 좌우 값 상자 갱신 (스펙 1단계 = 값부터 눈으로 확인) ──
function updateLRMeter() {
  if (currentStage !== 6) return;                 // 과일 분류에서만 갱신(다른 게임에서는 상자가 숨겨져 있음)
  const jaw = face.blend.jawOpen || 0;            // 지금 입 벌림 정도
  const left = tongueScan ? tongueScan.leftCount : 0;   // 몸 기준 왼쪽에서 잡힌 혀 점 수
  const right = tongueScan ? tongueScan.rightCount : 0; // 몸 기준 오른쪽에서 잡힌 혀 점 수

  lrLeftEl.textContent = left;                    // 왼쪽 점 수 표시
  lrRightEl.textContent = right;                  // 오른쪽 점 수 표시
  lrJawEl.textContent = jaw.toFixed(2);           // 입 벌림 값 표시(왜 판정이 멈췄는지 보이게)
  lrBaseEl.textContent = fmtSign(lrBase);         // 연습에서 잰 가운데 기준 표시
  lrBalanceEl.textContent = fmtSign(lrValue());   // ★ 판정에 실제로 쓰는 값(기준을 뺀 값)

  if (!lrCanSee()) {                              // 입을 덜 벌렸거나 얼굴이 안 보이면
    lrStateEl.textContent = "입을 아~ 벌려요";     // 판정 대신 무엇을 해야 하는지 안내(스펙 §3)
    return;                                       // 좌우 판정은 하지 않음
  }
  if (!lrEnoughTongue()) {                        // 혀가 아직 충분히 안 보이면
    lrStateEl.textContent = "혀가 보이게 두세요";  // 게임 화면 큰 글자와 같은 문구로 통일(검증 확정 수정)
                                                  //   ("혀를 내밀어요"는 앞으로 쭉 빼는 동작을 유도해 좌우 값을 죽였음 — §17.3 교훈)
    return;                                       // 역시 판정하지 않음
  }
  const d = lrDir();                              // 지금 방향(+1 왼쪽 / 0 중앙 / −1 오른쪽)
  if (d > 0) lrStateEl.textContent = "◀ 왼쪽";     // 왼쪽으로 치우쳤으면
  else if (d < 0) lrStateEl.textContent = "오른쪽 ▶"; // 오른쪽으로 치우쳤으면
  else lrStateEl.textContent = "중앙";             // 사이면 가운데
}

// ── [스테이지6] 연습: "혀를 내밀었다 넣기" 한 번 = 연습 1회 ──
// 다른 게임과 달리 개인 기준값을 재지 않습니다(혀 비율·입 벌림 기준이 고정값이라서).
// 대신 게임 전에 동작을 익히고, 인식이 잘 되는지 확인하는 시간이에요.
function updateTonguePractice() {
  if (screen !== "practice" || currentStage !== 5) return; // 아이스크림 핥기 연습 화면에서만 동작
  const ratio = tongueScan ? tongueScan.ratio : 0;         // 지금 입 안이 혀로 얼마나 찼나
  const canSee = face.visible && (face.blend.jawOpen || 0) >= TONGUE_JAW_MIN; // 얼굴이 보이고 입도 충분히 벌렸나

  if (!tongueOutState) {                          // [혀를 넣고 있던 상태라면]
    if (canSee && ratio > TONGUE_RATIO_THR) {     // 방금 혀를 내밀었다면
      tongueOutState = true;                      // "내민 상태"로 기억(한 번만 세려고)
      onPracticeRep(0);                           // 연습 1회 완료!(기준값은 안 재므로 값은 쓰지 않음)
    }
  } else {                                        // [혀를 내민 상태라면]
    if (!canSee || ratio < TONGUE_RATIO_OFF) {    // 혀를 넣었거나 입을 다물었으면
      tongueOutState = false;                     // 다음 한 번을 받을 준비
    }
  }
}

// ── [스테이지6 6단계] 혀를 내밀었다 넣는 한 번마다 아이스크림 한 입 먹기 ──
// "내미는 순간" 먹습니다(핥는 느낌이 바로 오게). 계속 내밀고 있으면 한 입만 — 넣었다 다시 내밀어야 다음 입.
function updateIcecreamEat() {
  if (screen !== "game" || currentStage !== 5) return; // 아이스크림 핥기 게임 중일 때만
  const ratio = tongueScan ? tongueScan.ratio : 0;     // 지금 입 안이 혀로 얼마나 찼나
  const canSee = face.visible && (face.blend.jawOpen || 0) >= TONGUE_JAW_MIN; // 얼굴이 보이고 입도 충분히 벌렸나

  if (!tongueOutState) {                          // [혀를 넣고 있던 상태라면]
    if (canSee && ratio > TONGUE_RATIO_THR) {     // 방금 혀를 내밀었다면
      tongueOutState = true;                      // "내민 상태"로 기억(한 번만 세려고)
      tongueReps++;                               // 혀 내밀기 총 횟수 +1(재활 반복량)
      if (isNearIcecream() && !isAllEaten()) {    // 아이스크림에 닿아 있고 아직 다 안 먹었으면
        eatBite(canvas.width, canvas.height);      // ★ 한 입 먹기! ("냠!" 연출도 같이 시작됨)
      }
    }
  } else {                                        // [혀를 내민 상태라면]
    if (!canSee || ratio < TONGUE_RATIO_OFF) {    // 혀를 넣었거나 입을 다물었으면
      tongueOutState = false;                     // 다음 한 입을 받을 준비
    }
  }
}

// ── [스테이지6 5단계] 입이 아이스크림에 닿을 만큼 가까운가? ──
function isNearIcecream() {
  if (screen !== "game" || currentStage !== 5) return false; // 아이스크림 핥기 게임 중일 때만
  const m = mouthOnPanel();                       // 입의 화면 위치(거울 반전·잘림 보정 포함)
  if (!m) return false;                           // 아직 입을 못 찾았으면 아님
  return isMouthNear(m.x, m.y, canvas.width, canvas.height); // 아이스크림 핥는 지점과의 거리로 판정
}

// ── [스테이지6 4단계] 지금 혀를 내밀고 있는가? (혀 비율 + 입 벌림 두 조건을 모두 만족해야 함) ──
function isTongueOut() {
  if (screen !== "game" || currentStage !== 5) return false; // 아이스크림 핥기 게임 중일 때만 판정
  if (!face.visible) return false;                // 얼굴이 안 보이면 판정하지 않음(오작동 방지)
  if ((face.blend.jawOpen || 0) < TONGUE_JAW_MIN) return false; // 입을 충분히 벌리지 않았으면 판정 안 함(치아 오인식 방지)
  if (!tongueScan) return false;                  // 아직 검사 결과가 없으면 아님
  return tongueScan.ratio > TONGUE_RATIO_THR;     // 입 안이 혀로 충분히 찼으면 "혀 내밀기!"
}

// ── 카메라 화면 위 그리기(스테이지2 = 밧줄 / 스테이지3 = 입술 위치 점) ──
// (2026-08-03 제거) 과일 분류의 [임시] 진단 그림(drawLRDebug — 혀 색칠·중앙선·검사 영역)은 7단계에서 걷어냄.
//   다시 필요하면 HANDOFF2.md §17.6의 방법대로 scanTongue의 색칠 그림(paint)을 이 캔버스에 겹치면 됩니다.
function drawCamOverlay() {
  camCtx.clearRect(0, 0, camRope.width, camRope.height); // 지난 프레임 그림 지우기
  if (currentStage === 1) {                              // ═ 줄다리기: 입이 문 밧줄 ═
    if (screen !== "game" && screen !== "clear") return; // 게임 중 + 완료 카드 화면에서만(완료 순간 밧줄이 뚝 사라지지 않게 카드 뒤에서도 유지)
    drawCamRope(camCtx, camRope.width, camRope.height, mouthOnPanel(), isTugPressing()); // 입까지 밧줄 그리기
    return;                                              // 밧줄만 그리고 끝
  }
  if (currentStage === 4 && screen === "game") {         // ═ 미소 사진관: 찰칵 순간 카메라 플래시 ═
    const flash = getFlashAlpha();                       // 지금 플래시가 얼마나 밝아야 하는지(0이면 없음)
    if (flash > 0) {                                     // 플래시가 켜져 있는 동안
      camCtx.fillStyle = "rgba(255,255,255," + flash + ")"; // 반투명 흰색(점점 옅어짐)
      camCtx.fillRect(0, 0, camRope.width, camRope.height); // 웹캠 화면 전체를 번쩍!
    }
    return;                                              // 플래시만 그리고 끝
  }
  // (아이스크림 핥기(스테이지6)는 카메라 화면 위에 따로 그리는 게 없어요 —
  //  만들 때 쓰던 입 안 영역 선·혀 색칠 표시는 사용자 확인 후 걷어냈습니다)
  if (currentStage === 2 && screen === "game") {         // ═ 뽀뽀 하트: 입술 위치 커서 ═
    const m = mouthOnPanel();                            // 입 중심의 화면 위치(거울 반전·꽉 채움 잘림 보정 포함)
    if (!m) return;                                      // 아직 입을 한 번도 못 찾았으면 안 그림
    const drawing = heartPuckering && face.visible;      // 지금 "오므린 채 그리는 중"인가(스펙 §3 — 오므리면 커서가 바뀌게)
    if (drawing) {                                       // 그리는 중 = 작은 하트 모양 커서(7단계 다듬기, 사용자 확정)
      heartCursorPath(camCtx, m.x, m.y, 13);             // 입 위치에 하트 모양 경로 만들기
      camCtx.fillStyle = "#ffd54a";                      // 금색 채움(1단계 "크게 벌림"과 같은 보상색)
      camCtx.fill();                                     // 칠하기
      camCtx.strokeStyle = "#ff2d6f";                    // 진분홍 테두리(채워지는 선과 같은 색)
      camCtx.lineWidth = 3;                              // 테두리 두께
      camCtx.stroke();                                   // 테두리 긋기
    } else {                                             // 평소 = 분홍 점(위치 확인용 — 1단계부터 쓰던 모양 그대로)
      camCtx.beginPath();                                // 그리기 시작
      camCtx.arc(m.x, m.y, 10, 0, Math.PI * 2);          // 입 위치에 동그란 점
      camCtx.fillStyle = "#ff5c8a";                      // 분홍 채움
      camCtx.fill();                                     // 칠하기
      camCtx.strokeStyle = "#fff";                       // 흰 테두리
      camCtx.lineWidth = 3;                              // 테두리 두께
      camCtx.stroke();                                   // 테두리 긋기
    }
  }
}

// ── 작은 하트 모양 경로 만들기(그리는 중 커서용 — x·y = 가운데, s = 크기) ──
function heartCursorPath(ctx, x, y, s) {
  ctx.beginPath();                                // 새 경로 시작
  ctx.moveTo(x, y + s * 0.75);                    // 하트 아래 뾰족한 끝에서 출발
  ctx.bezierCurveTo(x - s * 1.1, y + s * 0.05, x - s * 0.95, y - s * 0.85, x, y - s * 0.3); // 왼쪽 볼록한 반쪽(곡선)
  ctx.bezierCurveTo(x + s * 0.95, y - s * 0.85, x + s * 1.1, y + s * 0.05, x, y + s * 0.75); // 오른쪽 볼록한 반쪽(대칭)
  ctx.closePath();                                // 경로 닫기(테두리가 매끈하게 이어지게)
}

// ── 줄다리기 게임 판정: 지금 "버티는 중"인가? (이중 기준 — 판정선을 넘으면 시작, 75% 아래로 떨어져야 풀림) ──
function isTugPressing() {
  if (screen !== "game" || currentStage !== 1) return false; // 줄다리기 게임 중일 때만 판정
  if (!face.visible) return false;                // 얼굴이 안 보이면 일단 멈춤(버티기 상태 기억은 남겨 둠 — 다시 보이면 이어짐)
  const p = pressStrength();                      // 현재 입 다물기 세기 읽기
  if (!tugHolding) {                              // [아직 버티는 중이 아니라면]
    if (p >= holdThr) tugHolding = true;          // 판정선을 넘는 순간 "버티는 중" 시작!
  } else {                                        // [이미 버티는 중이라면]
    if (p < holdThr * HOLD_KEEP_RATIO) tugHolding = false; // 판정선의 75% 아래로 완전히 떨어져야 "풀렸다"(유지 중 살짝 떨리는 건 봐줌)
  }
  return tugHolding;                              // 지금 버티는 중인지 알려줌
}

// ── 입 다물기 게이지 갱신(입 벌림 게이지 아래) ──
function updatePressMeter() {
  const press = pressStrength();                  // 현재 입 다물기 세기 읽기
  pressValue.textContent = press.toFixed(2);      // 소수점 둘째 자리 숫자로 표시
  pressFill.style.width = (press * 100) + "%";    // 막대를 값의 비율만큼 채움
}

// ── 입술 오므림 세기 읽기 — 스테이지3 뽀뽀 하트의 핵심 값 ──
// ★ mouthFunnel(입술 앞으로 내밀기)을 씀. 실측 비교로 확정(2026-07-15):
//   mouthPucker는 평소부터 0.70~0.89로 높고 오므리면 1.00에 붙어(천장) 구분 불가.
//   mouthFunnel은 평소 0.01 / 오므림 0.33 / 입 벌림 0.03 — 구분 압도적 + 입 벌려도 안 속음.
function puckerStrength() {
  return face.blend.mouthFunnel || 0;             // 현재 오므림 세기(없으면 0). 범위 0~1
}

// ── 뽀뽀 하트 게임 판정: 지금 "오므린 중"인가? (이중 기준 — 판정선을 넘으면 시작, 입술을 정말 펴야 풀림) ──
function isHeartPuckering() {
  const p = puckerStrength();                     // 현재 오므림 세기 읽기
  if (!heartPuckering) {                          // [아직 오므린 중이 아니라면]
    if (p >= drawThr) heartPuckering = true;      // 판정선을 넘는 순간 "오므린 중" 시작!
  } else {                                        // [이미 오므린 중이라면]
    if (p <= PUCKER_RELEASE) heartPuckering = false; // 입술을 편 수준(0.05, 평소 0.01 바로 위)까지 내려와야 "풀렸다" — 고개를 들어 값이 내려가는 건(0.05 위) 계속 그리는 중으로 봐줌
  }
  return heartPuckering;                          // 지금 오므린 중인지 알려줌
}

// ── 뽀뽀 하트 그리기 판정: 오므린 채(판정) + 입술 위치가 선 근처(위치) → 그 부분 채움 ──
function updateHeartDraw() {
  if (screen !== "game" || currentStage !== 2) return; // 뽀뽀 하트 게임 중일 때만
  if (!face.visible) return;                      // 얼굴이 안 보이면 판정·채움 중단(마지막 입 위치에 잘못 그려지는 것 방지. 상태 기억은 남음)
  if (!isHeartPuckering()) return;                // 오므린 중이 아니면 그냥 이동만(스펙 §2 — 그려지지 않음. 상태 기억은 여기서 계속 갱신됨)
  if (getHeartMode() !== "draw") return;          // 축하·폭죽 장면에서는 채우지 않음(쉬는 시간)
  const m = mouthOnPanel();                       // 입 중심의 화면 위치(거울 반전·꽉 채움 잘림 보정 포함)
  if (!m) return;                                 // 아직 입을 한 번도 못 찾았으면 채울 수 없음
  paintHeartAt(m.x, m.y, canvas.width, canvas.height); // 입술 근처의 하트 점들을 채움(게임 캔버스와 카메라 캔버스는 전체 화면 모드에서 같은 크기 = 좌표 그대로 씀)
}

// ── 입술 오므림 게이지 갱신(스테이지3 뽀뽀 하트) ──
function updatePuckerMeter() {
  const pucker = puckerStrength();                // 현재 오므림 세기 읽기
  puckerValue.textContent = pucker.toFixed(2);    // 소수점 둘째 자리 숫자로 표시
  puckerFill.style.width = (pucker * 100) + "%";  // 막대를 값의 비율만큼 채움
}

// ── 복어 로켓 게임 판정: 지금 "부풀리는 중"인가? (이중 기준 — 내 변화량의 60%를 넘으면 시작, 입술이 평소 근처로 돌아와야 풀림) ──
function isPuffingGame() {
  if (screen !== "game" || currentStage !== 3) return false; // 복어 로켓 게임 중일 때만 판정
  if (!face.visible) return gamePuffing;          // 얼굴을 잠깐 놓쳐도 마지막 상태 유지(놓친 걸 "풀었다=발사"로 오인하지 않게)
  const dCk = face.cheek - baseCheek;             // 볼 너비가 평소보다 얼마나 커졌나
  const dPk = (face.blend.mouthPucker || 0) - basePucker; // 입술 모음이 평소보다 얼마나 커졌나
  if (!gamePuffing) {                             // [아직 부풀리는 중이 아니라면]
    if (dCk > puffThrCk && dPk > puffThrPk) gamePuffing = true; // 볼·입술 둘 다 내 판정선을 넘으면 "부풀리는 중" 시작!
  } else {                                        // [이미 부풀리는 중이라면]
    if (dPk < PUFF_RELEASE_PK) gamePuffing = false; // 입술이 평소 근처(변화 0.06 미만)로 돌아와야 "풀었다" = 발사
  }
  return gamePuffing;                             // 지금 부풀리는 중인지 알려줌
}

// ── 볼 부풀리기 값 상자 갱신(스테이지4 복어 로켓 — 값 + 평소 대비 변화량 + 인식 상태) ──
function updatePuffMeter() {
  cheekValue.textContent = face.cheek.toFixed(3);  // 볼 너비 점수(변화량 단위가 작아서 셋째 자리까지 표시)
  puffpkValue.textContent = (face.blend.mouthPucker || 0).toFixed(2); // 입술 모음(mouthPucker) 점수
  if (baseCheek > 0) {                             // 평소 기준을 잰 뒤에는 "평소보다 얼마나 커졌나"(진짜 판정 신호)도 표시
    const dCk = face.cheek - baseCheek;            // 볼 너비 변화량
    const dPk = (face.blend.mouthPucker || 0) - basePucker; // 입술 모음 변화량
    cheekDelta.textContent = (dCk >= 0 ? "+" : "") + dCk.toFixed(3);  // +0.017 처럼 부호 붙여 표시
    puffpkDelta.textContent = (dPk >= 0 ? "+" : "") + dPk.toFixed(2); // +0.40 처럼 부호 붙여 표시
  } else {                                         // 아직 기준을 안 쟀으면
    cheekDelta.textContent = "";                   // 변화량 표시는 비워둠
    puffpkDelta.textContent = "";                  // (기준 재기가 끝나면 나타남)
  }
  puffState.classList.toggle("on", puffActive || gamePuffing); // 부풀림으로 인식되는 동안만 "💨 부풀리는 중!"이 보임(연습·게임 공통. 자리는 항상 차지 — 상자 높이가 덜컹이지 않게)
}

// ── 미소 세기 읽기 — 스테이지5 미소 사진관의 핵심 값 ──
// 왼쪽·오른쪽 입꼬리 올라감 점수의 평균 (스펙 §2 — 데스크톱 stage_game.py에서 검증된 계산과 같음.
//  안면마비로 한쪽 입꼬리만 올라가도 평균이라 어느 정도 커버됨)
function smileStrength() {
  const l = face.blend.mouthSmileLeft || 0;       // 왼쪽 입꼬리 올라감 점수(없으면 0)
  const r = face.blend.mouthSmileRight || 0;      // 오른쪽 입꼬리 올라감 점수(없으면 0)
  return (l + r) / 2;                             // 둘의 평균을 돌려줌
}

// ── 미소 게이지 갱신(스테이지5 미소 사진관) ──
function updateSmileMeter() {
  const s = smileStrength();                      // 현재 미소 세기 읽기
  smileValue.textContent = s.toFixed(2);          // 소수점 둘째 자리 숫자로 표시
  smileFill.style.width = (s * 100) + "%";        // 막대를 값의 비율만큼 채움
}

// ── 얼굴 인식 상태 표시 갱신(웹캠 아래 알약 모양 표시줄) ──
function updateStatus() {
  if (face.visible) {                             // 얼굴이 보이면
    faceDot.style.color = "#2ecc71";              // 점을 초록색으로
    faceText.textContent = "얼굴이 잘 보여요";      // 안심 문구
  } else {                                        // 얼굴이 안 보이면
    faceDot.style.color = "#95a5a6";              // 점을 회색으로
    faceText.textContent = "얼굴을 찾는 중…";      // 대기 문구
  }
}

// ── 게임 화면 그리기 ──
function drawGame() {
  if (currentStage === 2) {                       // ═ 뽀뽀 하트(스테이지 3)라면 — 배경을 칠하지 않음(밑의 카메라가 그대로 보이게) ═
    ctx.clearRect(0, 0, canvas.width, canvas.height); // 지난 프레임 그림만 지움(투명 캔버스)
    if (screen !== "game" && screen !== "clear") return; // 게임 중 + 완료 카드 뒤에서만 그림(연습 때는 투명 그대로)
    drawHeartGuide(ctx, canvas.width, canvas.height); // 하트 그리기(연분홍 가이드 + 입술이 지나간 진분홍 채움)
    drawHeartFx(ctx, canvas.width, canvas.height);    // 축하 효과(완성 하트 반짝임 + 폭죽 — 완료 카드 뒤에서도 계속 보이게)
    if (screen === "game") {                      // 게임 중일 때만(완료 화면에서는 카드가 안내 담당)
      drawHeartHud(ctx, canvas.width, canvas.height); // 세트·진행률·축하 글자 그리기
    }
    return;                                       // 아래 줄다리기·계단 그리기는 건너뜀
  }

  if (currentStage === 3) {                       // ═ 복어 로켓(스테이지 4)라면 ═
    drawPufferBg(ctx, canvas.width, canvas.height); // 바닷속 배경 그리기(연습 중에도 뒤에 비침)
    if (screen === "game" || screen === "clear") { // 게임 중 + 완료 카드 뒤(복어·보물상자·폭죽이 계속 보이게)
      drawPufferGame(ctx, canvas.width, canvas.height, screen === "game"); // 마지막 인자 = HUD 글자·게이지도 그릴지(완료 화면에서는 끔)
    }
    return;                                       // 아래 줄다리기·계단 그리기는 건너뜀
  }

  if (currentStage === 4) {                       // ═ 미소 사진관(스테이지 5)라면 ═
    drawSmileBg(ctx, canvas.width, canvas.height); // 따뜻한 크림·살구빛 사진관 배경 그리기
    if (screen !== "game" && screen !== "clear") return; // 게임 중 + 완료 카드 뒤에서만 그림(연습 때는 배경만)
    if (isAlbumOn()) {                            // 감성 엔딩(앨범) 중이거나 그 뒤(완료 카드)라면: 제목·안내 글자 없이 앨범만
      drawSmileGame(ctx, canvas.width, canvas.height, snapCount, false, false, true, false, false); // 앨범 연출(사진 5장+오늘의 미소)만 그림
      return;                                     // 여기까지(카드가 떠도 앨범이 뒤에 계속 보임)
    }
    if (screen === "clear") {                     // (혹시 앨범 없이 완료 카드가 뜬 경우) 걸린 사진들만 보여줌
      drawSmileGame(ctx, canvas.width, canvas.height, snapCount, false, false, true, false, false); // showHud=false — 빨랫줄+사진만
      return;                                     // 카드 뒤 배경은 여기까지
    }
    ctx.textAlign = "center";                     // 글자를 가로 가운데 기준으로 쓰기
    ctx.strokeStyle = "rgba(255,255,255,0.85)";   // 글자 뒤 흰 테두리(배경 위에서 잘 보이게)
    ctx.lineWidth = 6;                            // 테두리 두께
    ctx.font = "bold 38px 'Malgun Gothic', sans-serif"; // 큼직한 제목 글자
    ctx.strokeText("📸 미소 사진관", canvas.width / 2, 64); // 흰 테두리 먼저
    ctx.fillStyle = "#b3541e";                    // 글자색: 따뜻한 갈주황(테마색)
    ctx.fillText("📸 미소 사진관", canvas.width / 2, 64);   // 본 글자
    const smileGuide = snapArmed                  // 아래 안내 문구 — 지금 상태에 맞게(검증 확정: 풀기 대기 중에 "웃으면 찍혀요"는 모순)
      ? "활짝 웃으면 찰칵! 사진이 찍혀요"          // 촬영 준비됨: 웃으면 찍힘
      : "표정을 풀면 다음 사진이 준비돼요";        // 풀기 대기 중: 중앙 안내와 같은 방향
    ctx.font = "24px 'Malgun Gothic', sans-serif"; // 안내 글자 크기
    ctx.strokeText(smileGuide, canvas.width / 2, canvas.height - 28); // 테두리(문구는 좁은 창에서도 잘리지 않게 짧게 — 검증 확정)
    ctx.fillStyle = "#8a5a2b";                    // 안내 글자색: 부드러운 갈색
    ctx.fillText(smileGuide, canvas.width / 2, canvas.height - 28);   // 본 글자
    drawSmileGame(ctx, canvas.width, canvas.height, snapCount, gameSmiling, snapWait > 0, smileMode === "done", !snapArmed, true); // 빨랫줄·사진·진행·사진사 안내·"찰칵!"·플래시(맨 위에 겹치게 마지막에)
    return;                                       // 아래 줄다리기·계단 그리기는 건너뜀
  }

  if (currentStage === 5) {                       // ═ 아이스크림 핥기(스테이지 6)라면 — 배경을 칠하지 않음(밑의 카메라가 그대로 보이게) ═
    ctx.clearRect(0, 0, canvas.width, canvas.height); // 지난 프레임 그림만 지움(투명 캔버스)
    if (screen !== "game" && screen !== "clear") return; // 게임 중 + 완료 카드 뒤에서만 그림(연습 때는 투명 그대로)
    if (screen === "clear") {                     // 완료 화면이면 아이스크림·폭죽만(안내 글자는 카드가 담당)
      drawIcecream(ctx, canvas.width, canvas.height); // 카드 뒤에서 폭죽이 계속 터지게
      return;                                     // 아래 HUD 글자는 건너뜀
    }
    const jaw = face.blend.jawOpen || 0;          // 지금 입을 얼마나 벌렸는지(0~1) — 판정은 0.55 이상일 때만
    const near = isNearIcecream();                // 입이 아이스크림에 닿을 만큼 가까운가
    const iceMode = getMode();                    // 지금 장면("eat" 먹는 중 / "coneDone" 한 개 완식 축하 / "victory" 전부 완식)

    // ① 아이스크림 먼저 그리기(글자가 그 위에 오도록)
    drawIcecream(ctx, canvas.width, canvas.height); // 3색 소프트콘 + 물방울 + 반짝임 + "냠!" + 폭죽

    ctx.textAlign = "center";                     // 글자를 가로 가운데 기준으로 쓰기
    ctx.strokeStyle = "rgba(255,255,255,0.9)";    // 글자 뒤 흰 테두리(어떤 배경에서도 잘 보이게)
    ctx.lineWidth = 6;                            // 테두리 두께

    // ② 제목 + 진행 표시(몇 번째 아이스크림인지 + 몇 입 먹었는지)
    ctx.font = "bold 32px 'Malgun Gothic', sans-serif"; // 큼직한 제목 글자
    ctx.strokeText("🍦 아이스크림 핥기", canvas.width / 2, 52); // 흰 테두리 먼저
    ctx.fillStyle = "#d81b60";                    // 글자색: 진한 딸기 분홍(테마색)
    ctx.fillText("🍦 아이스크림 핥기", canvas.width / 2, 52);   // 본 글자
    ctx.font = "bold 26px 'Malgun Gothic', sans-serif"; // 진행 표시 글자
    const eaten = "아이스크림 " + Math.min(getConeNo() + 1, TOTAL_CONES) + " / " + TOTAL_CONES
                + "   ·   " + getBites() + " / " + TOTAL_BITES + " 입"; // 몇 개째 · 몇 입(재활 반복량)
    ctx.strokeText(eaten, canvas.width / 2, 88);  // 테두리
    ctx.fillStyle = "#8a5a2b";                    // 부드러운 갈색
    ctx.fillText(eaten, canvas.width / 2, 88);    // 본 글자

    // ③ ★ 지금 무엇을 하면 되는지 — 한 번에 하나만, 크고 분명하게(노인 친화)
    let judge = "아이스크림에 입을 가까이 대주세요"; // ① 아직 멀 때
    let judgeColor = "#1a5fb4";                   // 안내 색: 파랑
    if (iceMode === "victory") {                  // 두 개 다 먹었으면(폭죽 터지는 중)
      judge = "🎉 아이스크림을 다 먹었어요!";      // 성공 표시
      judgeColor = "#1b7f3b";                     // 초록
    } else if (iceMode === "coneDone") {          // 한 개를 다 먹은 축하(=쉬는 시간)
      judge = "🍦 하나 다 먹었어요! 잠깐 쉬세요";  // 축하 + 곧 새 아이스크림이 나온다는 안내
      judgeColor = "#1b7f3b";                     // 초록
    } else if (near) {                            // 가까워졌으면
      judge = "입을 조금 더 아~ 벌려주세요";       // ② 입을 덜 벌렸을 때(스펙 §3의 안내)
      judgeColor = "#e07b00";                     // 주황
      if (jaw >= TONGUE_JAW_MIN) {                // 입도 충분히 벌렸으면
        judge = "혀를 쏙 내밀어 보세요";          // ③ 이제 혀만 내밀면 됨
        judgeColor = "#8a5a2b";                   // 차분한 갈색
        if (isTongueOut()) {                      // 혀까지 내밀었으면
          judge = "👅 잘하고 있어요!";            // ④ 먹는 중
          judgeColor = "#1b7f3b";                 // 초록(잘하고 있다는 색)
        }
      }
    }
    ctx.font = "bold 38px 'Malgun Gothic', sans-serif"; // 크게
    ctx.lineWidth = 8;                            // 테두리도 두껍게(글자가 커졌으니)
    ctx.strokeText(judge, canvas.width / 2, 140);  // 흰 테두리 먼저
    ctx.fillStyle = judgeColor;                   // 상태에 맞는 색
    ctx.fillText(judge, canvas.width / 2, 140);    // 본 글자
    ctx.lineWidth = 6;                            // 테두리 두께 원래대로

    ctx.font = "23px 'Malgun Gothic', sans-serif"; // 안내 글자 크기
    const tip = "혀를 내밀었다 넣으면 한 입씩 먹어요"; // 이번 단계(스펙 6단계)에서 확인할 것
    ctx.strokeText(tip, canvas.width / 2, canvas.height - 84); // 테두리(아래 얼굴 상태 알약과 겹치지 않게 위로 올림)
    ctx.fillStyle = "#33566b";                    // 안내 글자색: 짙은 청회색
    ctx.fillText(tip, canvas.width / 2, canvas.height - 84);   // 본 글자
    return;                                       // 아래 줄다리기·계단 그리기는 건너뜀
  }

  if (currentStage === 6) {                       // ═ 과일 분류(스테이지 7)라면 ═
    drawFruitBg(ctx, canvas.width, canvas.height); // 나무 좌판 배경 그리기(연습 중에도 뒤에 비침)
    if (screen !== "game" && screen !== "clear") return; // 연습 때는 배경만
    drawFruitGame(ctx, canvas.width, canvas.height); // ⓪ 세로 통로·과일 줄·좌우 더미·폭죽(글자보다 먼저 그려 글자가 위에 오게)
    if (screen !== "game") return;                // 완료 카드 뒤에서는 장면(폭죽)만 계속 — 글자는 게임 중에만

    ctx.textAlign = "center";                     // 글자를 가로 가운데 기준으로 쓰기
    ctx.strokeStyle = "rgba(255,255,255,0.9)";    // 글자 뒤 흰 테두리(미색 배경에서도 또렷하게)
    ctx.lineWidth = 6;                            // 테두리 두께

    // ① 제목
    ctx.font = "bold 34px 'Malgun Gothic', sans-serif"; // 큼직한 제목 글자
    ctx.strokeText("🍎 과일 분류", canvas.width / 2, 56); // 흰 테두리 먼저
    ctx.fillStyle = "#8a5a33";                    // 글자색: 진한 나무 갈색(테마색)
    ctx.fillText("🍎 과일 분류", canvas.width / 2, 56);   // 본 글자

    // ② ★ 위쪽 상태 띠(제목 아래 y112) — 방금 판정 결과("✓ 인정/다시 해볼까요") 또는 지금 혀 상태
    //    (★ 세로 통로 배치라 화면 가운데는 과일 줄 자리 — 글자는 위 띠에 모아 시선이 흩어지지 않게.
    //     "다 나눴어요"만 통로가 비어 있는 한가운데에 크게. 남은 개수·방향 라벨은 fruit.js가 아래쪽에 그림)
    let msg = "입을 아~ 크게 벌려요";              // 아직 잴 수 없을 때의 안내(스펙 §3)
    let msgColor = "#e07b00";                     // 안내 색: 주황
    let msgSize = 36;                             // 위 띠 기본 글자 크기
    let msgY = 112;                               // 위 띠 높이(제목 y56 아래)
    const popDur = lrPopKind === "wrong" ? LR_WRONG_SEC : LR_POP_SEC; // 결과 표시를 보여줄 시간
    if (isFruitDone()) {                          // 과일을 다 나눴다면(폭죽은 fruit.js가 터뜨리고 3초 뒤 onFruitWin이 완료 카드를 엶)
      msg = "와~ 과일을 모두 나눴어요!";           // 다 했다는 칭찬
      msgColor = "#f59f00";                       // 금색
      msgSize = 44;                               // 특별히 크게
      msgY = canvas.height * 0.42;                // 통로가 비었으니 화면 한가운데에
    } else if (lrPopTime < popDur) {              // ★ 방금 판정 결과가 있다면(스펙 4단계)
      if (lrPopKind === "wrong") {                // 방향을 헷갈렸다면
        msg = "다시 해볼까요?";                    // 부드럽게 다시(감점·실패 없음 — 스펙 §5)
        msgColor = "#e07b00";                     // 주황(혼내는 색이 아니라 안내 색)
        msgSize = 38;                             // 살짝 크게
      } else {                                    // 정답이었다면
        msg = lrPopDir > 0 ? "✓ 왼쪽!" : "✓ 오른쪽!"; // 인정 축하 표시(어느 쪽으로 세졌는지)
        msgColor = "#f59f00";                     // 금색(계단의 "+2칸" 보상과 같은 색)
        msgSize = 40;                             // 축하니까 조금 더 크게
      }
    } else if (lrCanSee() && !lrEnoughTongue()) { // 입은 벌렸는데 혀가 아직 잘 안 보이면
      msg = "혀가 보이게 두세요";                 // 다음에 할 일만 안내(한 번에 하나씩 — 노인 친화)
      msgColor = "#e07b00";                       // 주황
    } else if (lrCanSee()) {                      // 잴 수 있는 상태라면
      const d = lrDir();                          // 지금 방향(+1 왼쪽 / 0 중앙 / −1 오른쪽)
      if (d > 0) {                                // 왼쪽으로 치우쳤으면
        msg = "◀ 왼쪽";                           // 방향 표시
        msgColor = "#1b7f3b";                     // 초록
      } else if (d < 0) {                         // 오른쪽으로 치우쳤으면
        msg = "오른쪽 ▶";                         // 방향 표시
        msgColor = "#1b7f3b";                     // 초록
      } else {                                    // 사이면
        msg = "중앙";                             // 가운데
        msgColor = "#33566b";                     // 짙은 청회색
      }
    }
    ctx.lineWidth = 8;                            // 도톰한 테두리
    drawFitCenter(ctx, msg, canvas.width / 2, msgY, msgSize, msgColor, canvas.width - 28, true); // 폭이 넘치면 자동 축소(좁은 분할 화면 잘림 방지 — 검증 확정)

    // ③ 중앙 복귀 안내(스펙 §2 — 사용자가 복귀를 알 수 있게) — 인정된 뒤에도 같은 쪽에 머물러 있으면 알려줌
    //    (통로 시작(y170) 바로 위 y152에 — 과일 줄과 겹치지 않게)
    if (!isFruitDone() && lrCanSee() && lrEnoughTongue() && lrDir() !== 0 && !lrArmed) { // 좌/우에 있는데 판정이 잠겨 있다면
      ctx.lineWidth = 5;                          // 테두리 두께
      drawFitCenter(ctx, "혀를 가운데로 돌아와 주세요", canvas.width / 2, 152, 24, "#e07b00", canvas.width - 24, true); // 다음 판정을 여는 방법 안내(주황 = 해야 할 일 색)
    }
    if (isFruitDone()) {                          // 다 나눈 뒤에는 칭찬 한 마디(축하 폭죽과 함께 3초 동안 보임)
      ctx.lineWidth = 6;                          // 테두리 두께
      drawFitCenter(ctx, "참 잘했어요! 👏", canvas.width / 2, canvas.height * 0.42 + 54, 30, "#8a5a33", canvas.width - 24, true); // 큰 글자 아래에
    }

    // ④ (2026-08-03 제거) [임시] "값 재보기" 표는 7단계에서 걷어냄 — 수치 확정 + 사용자 테스트 통과.
    //    판정값·기준은 왼쪽 웹캠 위 값 상자(#lr-meter)에 계속 보입니다.

    // ⑤ 아래 안내 — 이번 단계에서 무엇을 해보면 되는지
    // ★ 안내 문구가 곧 판정 성공률입니다 — "혀를 좌우로"라고만 하면 앞으로 빼면서 옆으로 향해 값이 안 변합니다
    //   (한 줄로는 좁은 분할 화면에서 앞뒤가 잘려 핵심 동작 설명이 사라졌음 → 두 줄로 나눔 — 검증 확정.
    //    fruit.js가 그리는 "◀ 포도 · 남은 개수 · 사과 ▶" 줄과 겹치지 않게 맨 아래에 붙임)
    ctx.lineWidth = 6;                            // 테두리 두께 원래대로
    const rowY2 = canvas.height * 0.72 + Math.max(18, canvas.height * 0.045) + 30; // fruit.js 아래 안내 줄과 같은 높이 계산
    if ((canvas.height - 54) - rowY2 < 28) {      // ★ 낮은 창이라 두 줄 쓸 자리가 없으면(검증 확정: "남은 과일" 줄과 겹쳤음)
      drawFitCenter(ctx, "혀를 앞으로 빼지 말고, 혀끝을 왼쪽·오른쪽 입꼬리에 콕 대보세요", canvas.width / 2, canvas.height - 26, 23, "#6b4a2a", canvas.width - 24, false); // 한 줄로 합침(폭이 넘치면 자동 축소)
    } else {                                      // 자리가 넉넉하면 읽기 좋은 두 줄로
      drawFitCenter(ctx, "혀를 앞으로 빼지 말고,", canvas.width / 2, canvas.height - 54, 23, "#6b4a2a", canvas.width - 24, false); // 윗줄
      drawFitCenter(ctx, "혀끝을 왼쪽·오른쪽 입꼬리에 콕 대보세요", canvas.width / 2, canvas.height - 26, 23, "#6b4a2a", canvas.width - 24, false); // 아랫줄(핵심 동작)
    }
    return;                                       // 아래 줄다리기·계단 그리기는 건너뜀
  }

  if (currentStage === 1) {                       // ═ 줄다리기(스테이지 2)라면 ═
    drawTug(ctx, canvas.width, canvas.height);    // 운동장 경기장 그리기(연습 중에도 배경으로 비침)
    if (screen === "game" || screen === "clear") { // 게임 중 + 완료 카드 뒤 배경(끌려온 선수·폭죽이 계속 보이게)
      drawTugMatch(ctx, canvas.width, canvas.height); // 상대 씨름 선수들·밧줄·폭죽(시합 요소) 그리기
    }
    if (screen === "game") {                      // 게임 중일 때만(연습·완료 화면에서는 카드가 안내 담당)
      drawTugHud(ctx, canvas.width, canvas.height);   // 버티기 타이머(글자+막대) 그리기
    }
    return;                                       // 아래 계단용 그리기는 건너뜀
  }

  drawStairs(ctx, canvas.width, canvas.height);   // 계단 세계(하늘·구름·풀숲·계단·토끼) 그리기
                                                  // (연습 중에도 뒤에 그려져서 토끼가 기다리는 모습이 비침)
  if (screen !== "game") return;                  // 연습 화면에서는 아래 글자들을 그리지 않음(카드가 안내 담당)

  ctx.textAlign = "center";                       // 글자를 가로 가운데 기준으로 쓰기
  ctx.strokeStyle = "rgba(255,255,255,0.85)";     // 글자 뒤 흰 테두리(밤하늘에서도 잘 보이게)
  ctx.lineWidth = 6;                              // 테두리 두께

  ctx.font = "bold 38px 'Malgun Gothic', sans-serif"; // 큼직한 글자
  ctx.strokeText("오른 계단: " + getSteps() + "칸", canvas.width / 2, 64); // 흰 테두리 먼저
  ctx.fillStyle = "#1f5e8a";                      // 글자색: 진한 파랑
  ctx.fillText("오른 계단: " + getSteps() + "칸", canvas.width / 2, 64);   // 본 글자

  ctx.font = "24px 'Malgun Gothic', sans-serif";  // 안내 글자 크기
  ctx.strokeText("입을 크게 아~ 벌렸다가 다물면 한 칸씩 올라가요", canvas.width / 2, canvas.height - 28); // 테두리
  ctx.fillStyle = "#33566b";                      // 안내 글자색: 짙은 청회색
  ctx.fillText("입을 크게 아~ 벌렸다가 다물면 한 칸씩 올라가요", canvas.width / 2, canvas.height - 28);   // 본 글자
}
