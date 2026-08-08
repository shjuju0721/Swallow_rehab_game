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
import { loadUDModel, resetUD, updateUDScan, udDir, getUDInfo } from "./updown.js"; // 혀 위아래 판정 도구(스테이지 8 러너 — 옛 3D판에서 검증된 tfjs 모델을 그대로 이식)
import { drawRunnerBg, drawRunnerGame, resetRunner, updateRunner, getRunnerState, runnerAct, isRunnerDone, isRunnerWon } from "./runner.js"; // 러너 그림·달리기(스테이지 8: 달리기·장애물 10개·혀 판정으로 점프/숙이기·골인 — 스펙 6단계)
import { startMic, updateMic, getMicInfo, resetMic, takeCough, takeReject, setCoughThresholds } from "./mic.js"; // ★마이크 소리 크기 재기 + 기침 판정 + 판정 문턱 교체(스테이지 9 기침 볼링 — 이 프로젝트에서 소리를 쓰는 첫 게임)
import { drawBowlingScene, updateBowling, rollBall, resetBowling, getBowlingInfo, isBowlingWon, isBowlingDone, getBowlingRecord } from "./bowling.js"; // 볼링장 세계(스테이지 9: 핀·공·쓰러짐 + ★3프레임·쉬기·클리어 — 스펙 6단계)
import { resetIcecream, updateIcecream, drawIcecream, isMouthNear, eatBite, getBites, getConeNo, getMode, isAllEaten, isIcecreamWon, getIceRecord, TOTAL_BITES, TOTAL_CONES } from "./icecream.js"; // 아이스크림 그림·위치 판정·먹기·세트·완료 가져오기(스테이지 6)
import { resetFeeding, updateFeeding, drawFeedingHud, drawFeedingArm, feedingStepDone, getFeedingInfo, setFeedingMic, isFeedingWon, isFeedingDone, getFeedingRecord, FEED_HOLD_SHOW_SEC } from "./feeding.js"; // ★떠먹여주기(스테이지 10, 마지막): 다섯 동작 상태 머신 + 표시줄 + ★판정 접수 통로(스펙 3~4단계)
import { listPatients, addPatient, findPatientById, saveSession, flushPending } from "./db.js"; // ★Supabase(클라우드 저장) 창구 — 환자 별명 목록·등록·확인. ⚠여기 함수들은 실패해도 오류를 던지지 않고 { ok:false }만 돌려줍니다(게임을 막지 않으려고)

// ── 화면 요소들을 미리 찾아 변수에 담아두기 ──
// ★ 환자(별명) 선택 화면 — Supabase 3단계
const whoScreen    = document.getElementById("who-screen");    // "누가 운동할까요?" 화면 전체
const whoList      = document.getElementById("who-list");      // 등록된 별명 버튼들이 놓이는 자리
const whoNewBtn    = document.getElementById("who-new-btn");   // "＋ 새로 등록" 버튼
const whoNewBox    = document.getElementById("who-new-box");   // 새 별명 입력 칸 묶음(처음엔 접혀 있음)
const whoInput     = document.getElementById("who-input");     // 별명 입력 칸
const whoSaveBtn   = document.getElementById("who-save-btn");  // "등록하고 시작" 버튼
const whoCancelBtn = document.getElementById("who-cancel-btn"); // 입력 취소 버튼
const whoMsg       = document.getElementById("who-msg");       // 상태·오류 안내 문구
const whoSkipBtn   = document.getElementById("who-skip-btn");  // "기록 없이 시작하기"(연결이 안 될 때의 탈출구)
const whoBarName   = document.getElementById("who-bar-name");  // 카드 맵 오른쪽 위 알약 안의 별명 글자(알약 자체는 늘 보이므로 따로 잡아둘 필요 없음)
const whoChangeBtn = document.getElementById("who-change-btn"); // 그 알약 안의 "바꾸기" 버튼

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
const stage8Badge   = document.getElementById("stage8-badge");   // 8번 카드의 "✅ 완료!" 배지(깃발에 도착하면 표시 예정 — 스펙 6단계)
const stage9Badge   = document.getElementById("stage9-badge");   // 9번 카드의 "✅ 완료!" 배지(볼링 3프레임을 마치면 표시 예정 — 스펙 6단계)
const stage10Badge  = document.getElementById("stage10-badge");  // 10번 카드의 "✅ 완료!" 배지(다섯 술을 다 먹으면 — 스펙 7단계)
const clearTip      = document.getElementById("clear-tip");      // 완료 카드 안의 임상 안내 상자(스테이지10 전용 — 스펙 "생략 금지")
const micMeterBox   = document.getElementById("mic-meter");   // 마이크 소리 게이지 상자(스테이지9 — 스테이지별로 켜고 끔)
const micValueEl    = document.getElementById("mic-value");   // 소리 크기 숫자(0~100) 표시 자리
const micFillEl     = document.getElementById("mic-fill");    // 소리 크기만큼 채워지는 막대
const micPeakEl     = document.getElementById("mic-peak");    // 최근 가장 컸던 소리 자리의 흰 눈금
const micMsgEl      = document.getElementById("mic-msg");     // 마이크 상태·원본 값 안내 줄
const micThrEl      = document.getElementById("mic-thr");     // 기침 "인정선" 금색 눈금(캘리브레이션 후 내 기준 위치에 표시)
const lrMeterBox    = document.getElementById("lr-meter");    // 혀 좌우 값 상자(스테이지7 — 스테이지별로 켜고 끔)
const lrBalanceEl   = document.getElementById("lr-balance");  // balance 숫자 표시 자리(+면 왼쪽, −면 오른쪽)
const lrLeftEl      = document.getElementById("lr-left");     // 몸 기준 왼쪽 혀 점 수 표시 자리
const lrRightEl     = document.getElementById("lr-right");    // 몸 기준 오른쪽 혀 점 수 표시 자리
const lrJawEl       = document.getElementById("lr-jaw");      // 입 벌림 값 표시 자리(왜 판정이 멈췄는지 눈에 보이게)
const lrBaseEl      = document.getElementById("lr-basev");    // 연습에서 잰 "나의 가운데 기준" 표시 자리
const lrStateEl     = document.getElementById("lr-state");    // "왼쪽 / 중앙 / 오른쪽" 상태 글자 자리
const udMeterBox    = document.getElementById("ud-meter");    // 혀 위아래 값 상자(스테이지8 러너 — 스테이지별로 켜고 끔)
const udStateEl     = document.getElementById("ud-state");    // 최종 판정(위/아래/중립) 표시 자리 — 게임이 실제로 쓰는 값
const udConfEl      = document.getElementById("ud-conf");     // 모델 확신도(%) 표시 자리
const udCropEl      = document.getElementById("ud-crop");     // 크롭 원본 크기(px) 표시 자리 — 작으면 "가까이 오세요" 안내 근거
const udJawEl       = document.getElementById("ud-jaw");      // 입 벌림 값 표시 자리(참고용)
const udMsgEl       = document.getElementById("ud-msg");      // 모델이 방금 말한 원문·준비 상태 표시 자리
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
let gamePeakJaw = 0;      // ★이 판(게임) 전체에서 가장 크게 벌린 값 — 클라우드 저장의 max_effort("그날의 능력")로 씀
                          //   연습에서 잰 값을 베끼면 "바로 시작"한 날마다 같은 값이 반복돼 회복 추이가 왜곡됩니다(사용자 확정 2026-08-08)
let repCount    = 0;      // 입 벌리기를 완성한 횟수 (벌렸다 다물면 +1) = 재활 반복량
let bigCount    = 0;      // 그중 "크게 벌림"(2칸 점프)의 횟수 — 동작의 질 기록

// ── 화면 상태와 연습(캘리브레이션) 기록 (5단계) ──
let screen = "map";       // 지금 어느 화면인가: "map"(카드 선택) → "cover"(표지) → "practice"(연습) → "game"(무한계단)
let runRecorded = false;  // ★ 이번 판의 운동 기록을 이미 남겼는가 — 완주 저장과 "도중에 나가기" 저장이 겹쳐 두 번 쌓이는 것을 막습니다(startRun이 false로 되돌림)
let runStartMs = 0;       // 이번 판이 시작된 시각(밀리초) — 클라우드에 남길 "걸린 시간(초)"을 재는 기준. startRun이 채웁니다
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
  { // 스테이지 8: 점프! 숙여! 러너(혀 위아래) — 혀를 위로 = 점프, 아래로 = 숙이기
    title: "🏃 점프! 숙여! 러너",                                        // 표지 제목
    desc: "혀를 <b>위로</b> 하면 폴짝! <b>아래로</b> 하면 쏙!<br>장애물을 넘어 깃발까지 달려가요!", // 표지 설명
    guide: "입을 <b>아~</b> 벌리고<br>혀끝을 <b>입천장</b>에 콕 대보세요", // 연습 1부(위로) 안내 — 2부에서 "아래로"로 바뀜(★게임 중 문구와 같게 = 문구가 곧 인식률)
  },
  { // 스테이지 9: 기침 볼링(기침하기) — ★얼굴이 아니라 "소리(마이크)"로 판정하는 첫 게임
    title: "🎳 기침 볼링",                                              // 표지 제목
    desc: "<b>기침</b>을 콜록! 하면<br>볼링공이 굴러가 핀이 쾅 쓰러져요!", // 표지 설명
    guide: "이제 <b>콜록!</b> 하고<br>시원하게 기침해 보세요",            // 연습 2단계(기침 재기) 안내 — 1단계(조용히 소음 재기) 문구는 beginPractice가 넣음
  },
  { // 스테이지 10(마지막): 떠먹여주기 — ★1~9에서 따로 익힌 동작을 "한 술을 안전하게 삼키는 순서"로 합치는 마무리
    //   이 순서는 실제 연하재활 기법인 성문 위 삼킴법(supraglottic swallow)입니다(자세한 설명은 feeding.js 머리말)
    title: "🥄 떠먹여주기",                                              // 표지 제목
    desc: "한 술을 <b>안전하게</b> 삼키는 순서를<br>다섯 동작으로 따라 해봐요!", // 표지 설명
    guide: "다섯 동작을 <b>순서대로</b><br>천천히 따라 해보세요",          // 연습 안내(정식 캘리브레이션은 스펙 8단계)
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
let tonguePracNoteT = 0;    // 연습 칭찬 문구를 지켜 주는 남은 시간(초) — 상태 안내가 칭찬을 1프레임 만에 덮지 않게(기침 연습의 micPracNoteT와 같은 방식)

// 혀 내밀기 판정 기준 (사용자 실측: 입만 벌림 0.04 / 혀 내밀기 0.93 — 0.35면 여유 충분)
const TONGUE_RATIO_THR = 0.35; // 입 안이 이만큼 혀로 차면 "혀를 내밀었다"(원본 파이썬과 같은 값)
const TONGUE_RATIO_OFF = 0.20; // 이 아래로 내려와야 "혀를 넣었다" = 다음 한 입 준비
                               //   (기준을 하나만 두면 0.35 근처에서 값이 파르르 떨릴 때 여러 번 먹힌 것으로 셀 수 있어서,
                               //    다른 게임들처럼 넣을 때 기준을 따로 둡니다 — 이중 기준)
const TONGUE_JAW_MIN   = 0.55; // ★ 입을 이만큼 세로로 벌려야 판정함 — 안전장치라 없애면 안 됨!
                               //   "이~" 하고 가로로 벌리면 하얀 치아가 백태(흰 혀)로 오인돼요. 세로로 벌려야만 재게 해서 막습니다.
const TONGUE_JAW_OFF   = 0.40; // ★ 입 벌림에도 "넣을 때 기준"을 따로 둡니다(혀 비율의 0.35/0.20과 같은 이중 기준 — 검증 확정 2026-08-08)
                               //   예전엔 넣기 판정도 0.55 하나로만 봐서, 혀를 그대로 내민 채 턱만 0.55 아래로 잠깐 내렸다 올리면
                               //   "혀를 다시 내밀었다"로 새로 세어져 한 입이 또 먹혔어요(입을 0.55 근처로 벌린 분은 떨림만으로도 발생).
                               //   내밀기를 인정하는 문턱은 0.55 그대로 두고, 푸는 문턱만 낮춰서 "정말 다물어야" 다음 한 입을 받게 합니다.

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

// ── 스테이지 8(점프! 숙여! 러너) 혀 위아래 판정 ──
// 판정 자체는 js/updown.js(옛 3D판에서 검증된 tfjs 모델)가 맡고, 여기는 게임 쪽 상태만 둡니다.
let udReady = false;      // 연습(워밍업: 위로 3번+아래로 3번)을 마쳤는가 — "바로 시작" 버튼을 열지 판단(저장돼서 다음에도 유지)
let runnerHintT = 0;      // "앗! 반대예요~" 안내가 남아 있는 시간(초) — 틀린 방향 직후 잠깐 보여줌(스펙 4단계)
// ── 스테이지9(기침 볼링) 화면 표시 상태 ──
let coughPopT = 0;        // "콜록! ✓" 인정 표시가 남은 시간(초)
let coughPopInfo = null;  // 그때 인정된 기침 정보(몇 번째·얼마나 컸는지)
let rejectPopT = 0;       // "왜 안 세졌는지" 안내가 남은 시간(초) — 사용자 확정 2026-08-05
let rejectPopKind = "";   // 그 이유 종류("long"=말소리 / "weak"=작음 / "short"=딸깍 / "rest"=쉬는 중)

// ── 스테이지9(기침 볼링) 캘리브레이션(스펙 3단계) — 배경 소음 + 나의 기침 세기를 재서 판정 문턱을 개인화 ──
// 지난 테스트의 "작게 기침하면 안 세짐"(고정 문턱 65의 한계)이 여기서 해결됩니다 — 문턱이 내 기침에 맞춰지니까요.
let coughReady = false;   // 기침 연습(캘리브레이션)을 마쳤는가 — "바로 시작"을 열지 판단(저장돼서 다음에도 유지)
let micNoise = 0;         // 연습에서 잰 배경 소음(0~100점. 조용한 방이면 0에 가까움 — 0도 정상 값)
let micCoughMax = 0;      // 연습에서 잰 "나의 기침 세기"(인정된 기침들 중 가장 컸던 최고점)
let micCalPhase = "wait"; // 연습 진행 단계: "wait"(안내 읽을 여유) → "noise"(소음 재기) → "cough"(기침 2번) → "done"
let micCalTime = 0;       // 지금 단계에서 흐른 시간(초)
let micNoiseBuf = [];     // 소음을 재는 동안 모은 소리 크기 표본들
let micNoiseRetried = false; // 시끄러워서 소음을 한 번 다시 쟀는가 — ★기회는 한 번만(정말 시끄러운 방이면
                          //   다음 값을 그대로 받아들여야 진행이 됩니다. 문턱이 그 위로 잡히니 괜찮아요 — 스펙 §2 "소음 적응")
let coughPeaks = [];      // 연습에서 인정된 기침들의 최고점(개인 기준 계산용)
let micPracNoteT = 0;     // 연습 중 칭찬·안내("왜 안 셌는지" 등)가 진행 문구를 덮고 있는 남은 시간(초)
const COUGH_PRAC_REPS = 2;    // 연습 기침 횟수 — 사용자 확정 2026-08-06(스펙 "2~3회" 중 2회: 게임에서도 3~9번 기침해야 해서
                              //   연습은 최소로 = 임상 안전(총 10회 이내, 스펙 §5). 진행 동그라미도 2개만 보여줌)
const COUGH_THR_RATIO = 0.50; // 인정 문턱 = 내 기침 세기의 50% — 사용자 확정 2026-08-06("더 관대": 약한 기침도 웬만하면 인정.
                              //   복어·미소의 60%보다 낮음 = 재활 격려 우선. 대신 배경 소음 위로는 항상 잡아 오인정을 막음)
const MIC_WAIT_SEC = 2.0;     // 연습 첫머리, 안내문을 읽을 여유(초) — 미소 사진관의 "wait" 단계와 같은 방식
                              //   (★"연습하고 시작" 버튼 누르는 소리·말소리가 소음 측정에 섞이지 않게 하는 역할도 해요)
const MIC_NOISE_SEC = 2.0;    // 배경 소음을 재는 시간(초) — 다른 게임들의 "기준 재기 2초"와 같은 길이
const COUGH_LV3_T = 0.70;     // "세게!!" 기준 = 내 범위(인정선~내 기침 세기)의 70% 지점 — 사용자 확정 2026-08-06
                              //   ("연습 때만큼 시원하게 하면 대체로 세게" — 노력하면 닿는 위치. 5단계에서 스트라이크가 될 등급)
const COUGH_LV2_T = 0.35;     // "보통!" 기준 = 세게 기준의 절반 지점(자동 계산 규칙 — 사용자 고지됨)
let coughLvN = { soft: 0, mid: 0, hard: 0 }; // 이번 판 세기별 기침 횟수(살살/보통/세게) — 6단계 완료 카드·기록(s8)에서 쓸 예정

let runUpCount = 0;       // 이번 판(게임)에서 "위"로 접수된 혀 운동 횟수(정답·오답 모두 — 실제 혀를 움직인 재활량, 스펙 §5)
let runDownCount = 0;     // 이번 판(게임)에서 "아래"로 접수된 횟수(위/아래를 따로 쌓으면 상하 비대칭을 살펴볼 수 있음)
let udArmed = false;      // ★ 판정 잠금(연습·게임이 같이 쓰지만 규칙이 다름 — 2026-08-05 사용자 피드백으로 게임만 완화):
                          //   · 연습 = 1회 인정마다 잠그고 "입 벌린 채 가운데 0.5초"를 봐야 재무장(위→중립→위 왕복 연습이 목적)
                          //   · 게임 = 오답 접수 때만 잠그고, 중립을 스치거나 장애물을 통과하면 기다림 없이 바로 풀림
                          //     ("혀를 꼭 중간에 뒀다가 움직여야 해서 불편" — 가운데 확인 조건을 게임에서 뺌)
let udPhase = "up";       // 연습(워밍업) 진행 부: "up"(위로 3번) → "down"(아래로 3번)
let udUpDone = 0;         // 연습에서 "위로"가 인정된 횟수
let udDownDone = 0;       // 연습에서 "아래로"가 인정된 횟수
let udPracNotice = "";    // 연습 화면의 상태 안내가 지금 뭘 덮고 있나("load"=모델 준비 중 / "jaw"=입 다묾 / "far"=카메라 멂 / ""=없음)
                          //   — 안내가 걷힐 때 진행 문구로 되돌리기 위한 기억(안 하면 옛 안내가 화면에 계속 남음)
let udPracHoldT = 0;      // 연습에서 판정이 잠긴 채 혀가 위/아래에 머문 시간(초) — 1.5초 넘으면 "가운데로" 안내(검증 확정:
                          //   안내 없이 "위로 N번 더!"만 보이면 혀를 계속 대고 있는 분이 왜 안 세지는지 알 수 없었음)
let udPracFar = false;    // 카메라 거리 안내가 켜져 있는가 — ★이중 기준(들어올 때 128 미만/나갈 때 140 이상)으로
                          //   경계 거리에서 문구가 프레임마다 깜빡이는 것을 방지(이 코드베이스의 다른 감지들과 같은 방식)
const UD_PRAC_REPS = 3;   // 연습 반복 횟수(방향별) — 사용자 확정 2026-08-04(스펙 §2의 "각 2~3회" 중 3회, 다른 카드들과 통일)
const UD_JAW_MIN = 0.55;  // ★ 입을 이만큼 벌려야 혀 위아래 판정을 받음(사용자 지적 2026-08-04: "입을 안 벌린 상태에서도
                          //   판정이 되어 캐릭터가 움직인다" → 다문 입에서 나온 모델 출력은 전부 무시).
                          //   스테이지6·7의 같은 안전장치(0.55, ★제거 금지)와 값 통일 — 필요하면 튜닝 가능
// ★ 판정 조건(2026-08-04 "차분 판정 세트"에서 출발 → 2026-08-05 두 차례 완화로 지금 모습):
//   updown.js의 7회 중 5표 다수결에 더해, "같은 방향 0.3초 유지"까지 통과해야 접수됩니다.
//   "가운데 0.5초 연속" 조건(UD_NEUTRAL_SEC)은 게임·연습 모두에서 제거됨 — 사용자 피드백
//   ("혀를 꼭 중간에 뒀다가 움직여야 해서 불편" / 연습 횟수가 안 세짐). 지금은 가운데를 스치기만 하면 잠금이 풀림.
const UD_DIR_SEC = 0.3;     // 위/아래가 이만큼 이어져야 접수 — 깜빡 스친 방향 판정은 접수 안 됨
let udDirT = 0;           // 같은 방향(위/아래)이 이어진 시간(초)
let udDirLast = 0;        // 지금 이어지고 있는 방향(+1 위 / −1 아래 / 0 = 없음)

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
  } else if (currentStage === 7) {                 // 점프! 숙여! 러너(혀 위아래)
    data.udReady = udReady;                        // 워밍업을 마쳤는가(모델 판정이라 재는 기준값이 없음 — 아이스크림과 같은 참/거짓)
  } else if (currentStage === 8) {                 // 기침 볼링(기침하기)
    data.micNoise = micNoise;                      // 연습에서 잰 배경 소음(0~100점)
    data.micCoughMax = micCoughMax;                // 나의 기침 세기(연습 중 가장 컸던 최고점)
    data.coughReady = coughReady;                  // 캘리브레이션을 마쳤는가(참/거짓)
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
  udReady     = data.udReady === true;             // 스테이지8 러너: 워밍업을 마쳤는가(참/거짓)
  micNoise    = safeNum(data.micNoise);            // 스테이지9 기침 볼링: 배경 소음(조용한 방이면 0 — 0도 정상 값)
  micCoughMax = safeNum(data.micCoughMax);         // 나의 기침 세기(연습에서 잰 최고점)
  coughReady  = data.coughReady === true;          // 캘리브레이션을 마쳤는가(참/거짓)

  // 복어 로켓은 "평소 값 + 변화량"이 한 벌로 움직여요 — 하나라도 빠져 있으면 전부 안 잰 것으로 되돌림
  // (반쪽짜리 기준으로 게임하면 평소 얼굴인데도 "부풀리는 중"으로 잡히는 등 판정이 엉뚱해집니다)
  if (baseCheek <= 0 || puffDeltaCk <= 0 || puffDeltaPk <= 0) {
    baseCheek = 0; basePucker = 0; puffDeltaCk = 0; puffDeltaPk = 0;
  }
  // 기침 볼링도 "마침 표시 + 기침 세기"가 한 벌 — 세기 없이 표시만 남아 있으면 안 잰 것으로 되돌림(복어와 같은 안전장치)
  if (micCoughMax <= 0) coughReady = false;        // 기침 세기 0으로는 인정선을 잡을 수 없어요
  if (coughReady) applyCoughCalib();               // ★ 잰 값으로 기침 판정 문턱을 "내 기준"으로 + 금색 눈금(인정선) 위치 잡기

  if (bigThr > 0) {                                // 계단의 금색 눈금(2칸 기준선) 위치도 되돌려 놓기
    jawThr2.style.left = Math.min(bigThr * 100, 98) + "%"; // 보이고 안 보이고는 applyMeters가 스테이지에 맞게 정함
  }
  // (나머지 판정선 눈금 — 줄다리기·하트·미소 — 은 게임 시작 때(startRun) 매번 다시 계산해서 표시하므로 여기선 할 일 없음)
}

// ── ★ 카드10(떠먹여주기)이 빌려 쓸 기침 기준을 저장소에서 되살리기 (검증 확정 2026-08-08) ──
// 카드9의 연습을 "다시 눌렀다가 도중에" 그만두면 beginPractice가 메모리의 coughReady·micCoughMax를 지웁니다
// (그건 카드9의 "바로 시작"을 잠그려는 정상 설계 — §16.1). 그런데 그 바람에 카드10의 applyCoughCalib()이 항상
// 조기 반환돼, 저장소에는 개인 기준이 멀쩡히 있는데도 기본 문턱(65)으로 판정하고 표지에도 "먼저 9번에서 연습을…"이 떴습니다.
// 그래서 카드10 쪽에서만 저장된 값을 한 번 되읽습니다. 카드9 자신의 잠금 설계는 건드리지 않습니다.
function restoreCoughCalib() {
  if (coughReady && micCoughMax > 0) return;      // 메모리에 이미 있으면 할 일 없음
  const d = readStore(BASELINE_KEY);              // 저장된 기준값 덩어리 읽기
  if (!d || d.v !== 1) return;                    // 저장된 게 없거나 형식이 다르면 그대로
  if (d.coughReady !== true || safeNum(d.micCoughMax) <= 0) return; // "한 벌"이 아니면 안 쓰기(loadBaseline과 같은 안전장치)
  micNoise = safeNum(d.micNoise);                 // 배경 소음(조용한 방이면 0 — 0도 정상 값)
  micCoughMax = safeNum(d.micCoughMax);           // 나의 기침 세기
  coughReady = true;                              // 기준을 되찾음
}

// ── ★ [스테이지9 3단계] 연습에서 잰 값(배경 소음·나의 기침 세기)으로 기침 판정 문턱을 "내 기준"으로 바꾸기 ──
// 판정 흐름 자체("짧게 터진 소리만 인정" — mic.js)는 그대로 두고, "얼마나 커야 하나"의 세 문턱만 개인 값으로 바꿉니다.
// 연습 완료 때(onMicPractice 쪽)와, 저장된 값을 불러올 때(loadBaseline) 두 곳에서 부릅니다.
function applyCoughCalib() {
  if (!(coughReady && micCoughMax > 0)) return;   // 잰 값이 없으면 기본값 그대로(안전)
  // 인정선 = 내 기침 세기의 50%(사용자 확정 "더 관대"). 단 배경 소음 +12보다는 위로(부스럭 소리가 안 세지게), 최소 20은 넘게
  let peakMin = Math.max(micNoise + 12, micCoughMax * COUGH_THR_RATIO, 20);
  if (peakMin > micCoughMax - 5) {                // 인정선이 내 기침 세기에 너무 붙었다면(기침이 배경 소음보다 살짝만 큰 환경)
    peakMin = Math.max(micCoughMax - 5, 20);      //   내 기침이 항상 통과하게 인정선을 그 아래로 내림(실패 없음 원칙 — 인식이 우선)
  }
  const onset = Math.max(micNoise + 8, peakMin - 10, 18); // "폭발 시작" 문턱 — 인정선보다 조금 아래(작게 시작한 기침도 지켜보게)
  const end   = Math.max(micNoise + 4, onset - 10, 14);   // "폭발 끝" 문턱 — 시작보다 아래(들어올 때·나갈 때 이중 문턱 = 떨림 방지)
  setCoughThresholds({                            // mic.js의 판정 문턱 세 개를 내 값으로 교체
    onset: Math.round(onset),                     // 폭발 시작
    end: Math.round(end),                         // 폭발 끝
    peakMin: Math.round(peakMin),                 // 기침 인정선
  });
  micThrEl.style.left = Math.min(Math.round(peakMin), 98) + "%"; // 값 상자 막대의 금색 눈금도 내 인정선 위치로(보임/숨김은 applyMeters가 정함)
}

// ── ★ [스테이지9 4단계] 기침 세기 등급 매기기(1=살살 / 2=보통 / 3=세게) ──
// 내 범위 = 인정선(캘리브레이션으로 잡힌 내 기준)부터 "나의 기침 세기"(연습 최고점)까지.
// 그 범위의 35% 미만 = 살살, 35~70% = 보통, 70% 이상 = 세게(사용자 확정 2026-08-06 — 5단계에서 스트라이크가 될 등급).
function coughLevel(peak) {
  const floor = getMicInfo().peakMin;             // 인정선(개인화된 값 — 여기 못 미치는 소리는 애초에 인정이 안 됨)
  const range = Math.max(1, micCoughMax - floor); // 내 범위 폭(0으로 나누지 않게 최소 1)
  const t = Math.max(0, Math.min(1, (peak - floor) / range)); // 범위 안 위치(0~1. 연습 때보다 세게 하면 1로 침)
  if (t >= COUGH_LV3_T) return 3;                 // 세게!!
  if (t >= COUGH_LV2_T) return 2;                 // 보통!
  return 1;                                       // 살살
}

// ── 이번 판 기록을 지금까지의 누적에 더하고, 더해진 누적값을 돌려주기 ──
// 한 판을 끝냈을 때(완료 카드가 뜨는 순간) 각 스테이지의 onOO Win 함수가 부릅니다.
//   sum  = 계속 더해 가는 값들 (예: 입 벌리기 횟수, 세트 수)
//   best = 가장 큰 값만 남기는 값들 (예: 가장 큰 미소 — 이건 더하면 안 되니까 따로)
// 스테이지마다 항목 이름이 달라서 "s0"~"s9" 칸에 각자 따로 쌓아 둡니다(과일 분류 = "s6").
//   partial = 참이면 "끝까지 못 하고 도중에 나감" — 운동량은 그대로 쌓되 완주 판 수(plays)는 올리지 않습니다(사용자 확정 2026-08-08)
function addRecord(sum, best, partial) {
  const data = readStore(RECORD_KEY) || {};        // 지금까지 쌓인 기록 읽기(없으면 빈 덩어리부터)
  const key = "s" + currentStage;                  // 이 스테이지의 칸 이름(예: 계단 = "s0")
  let cur = data[key];                             // 이 스테이지에 쌓인 기록
  if (!cur || typeof cur !== "object") cur = {};   // 없거나 모양이 이상하면 빈 것부터 시작

  if (partial) {                                   // ── 도중에 나간 판이라면 ──
    cur.quits = (cur.quits || 0) + 1;              // "도중에 그만둔 횟수"만 따로 셈 — 화면에는 안 보이고 저장만 해 둡니다
  } else {                                         //   (완료 카드의 "지금까지 N판"이 계속 "끝까지 마친 판"을 뜻하게 하려고 나눠 셉니다)
    cur.plays = (cur.plays || 0) + 1;              // ── 끝까지 마친 판이면 완주한 판 수 +1 ──
  }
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
  runRecorded = true;                              // ★ 이번 판은 기록을 남겼음(나가면서 한 번 더 쌓이지 않게)
  saveSessionToCloud(sum, best, partial);          // ★ 같은 내용을 클라우드(Supabase)에도 보냄 — 대시보드의 재료(4단계)
  return cur;                                      // 완료 카드에 "지금까지 …"로 보여주려고 누적값을 돌려줌
}

// ═══════════════════════════════════════════════
// ★ 이 판에서 낸 "동작 최대치" 모아 재기 — Supabase 5단계 (max_effort)
//
// ★사용자 확정(2026-08-08): **연습에서 잰 값을 베끼지 않습니다.**
//   연습을 건너뛰고 "바로 시작"하면 예전 값이 그대로 복사돼, 실제로 재지 않은 값이 날마다 반복되고
//   회복 추이가 왜곡되기 때문입니다. 그래서 **게임 중 실제로 낸 최대치**만 씁니다.
//   최대치를 정의하기 애매한 게임은 아예 비워 둡니다(가짜 값을 넣지 않음).
//
// 매 프레임 한 번, 게임 화면에서만 부릅니다(연습·완료 화면 값이 섞이지 않게).
// ═══════════════════════════════════════════════
let gamePeakPress  = 0;   // 카드2 줄다리기: 입술 다무는 힘의 최대
let gamePeakPucker = 0;   // 카드3 뽀뽀 하트: 입술 오므린 정도의 최대
let gamePeakPuffCk = 0;   // 카드4 복어 로켓: ★볼 너비 변화량의 최대 — 이 게임의 임상 목적이 "볼(협근) 훈련"이라 이게 동작의 본체(사용자 확정 2026-08-08)
let gamePeakPuffPk = 0;   // 카드4 복어 로켓: 입술 변화량의 최대 — 보조. 볼은 실측 +0.017로 작아 잡음에 묻힐 수 있어서, 크고 안정적인 이 값을 같이 남깁니다
let gamePeakLeft   = 0;   // 카드7 과일 분류: 혀를 왼쪽으로 뻗은 최대 거리
let gamePeakRight  = 0;   // 카드7 과일 분류: 오른쪽으로 뻗은 최대 거리 (★좌우를 따로 재야 비대칭이 보임 — 사용자 확정)
let gamePeakCough  = 0;   // 카드9 기침 볼링: 기침 최고 세기(0~100점)
let gamePeakTuck   = 0;   // 카드10 떠먹여주기: 턱을 당긴 각도의 최대(도)

function trackGamePeaks() {
  if (screen !== "game") return;                  // 게임 중에만(연습에서 잰 값이 섞이면 안 됨)
  if (!face.visible && currentStage !== 8) return; // 얼굴이 안 보이면 얼굴 값은 못 믿음(기침은 소리라 예외)

  if (currentStage === 1) {                       // 줄다리기 — 다무는 힘
    gamePeakPress = Math.max(gamePeakPress, pressStrength());
  } else if (currentStage === 2) {                // 뽀뽀 하트 — 오므린 정도
    gamePeakPucker = Math.max(gamePeakPucker, puckerStrength());
  } else if (currentStage === 3) {                // 복어 로켓 — 평소 얼굴 대비 얼마나 부풀렸나(볼·입술 둘 다)
    if (baseCheek > 0) {                          //   ★볼: 평소 기준을 안 쟀으면(연습 전) 변화량을 셀 수 없음
      gamePeakPuffCk = Math.max(gamePeakPuffCk, (face.cheek || 0) - baseCheek);
    }
    if (basePucker > 0) {                         //   입술: 보조 지표(같은 이유로 기준이 있어야 함)
      gamePeakPuffPk = Math.max(gamePeakPuffPk, (face.blend.mouthPucker || 0) - basePucker);
    }
  } else if (currentStage === 6) {                // 과일 분류 — 혀를 좌·우로 뻗은 거리(따로)
    if (lrEnoughTongue()) {                       //   혀가 충분히 보일 때만(적게 잡히면 값이 못 믿을 만함)
      const v = lrValue();                        //   내 가운데를 뺀 값. 양수 = 왼쪽 / 음수 = 오른쪽
      if (v > 0) gamePeakLeft = Math.max(gamePeakLeft, v);
      else gamePeakRight = Math.max(gamePeakRight, -v); // 오른쪽은 부호를 뒤집어 "거리"로 저장
    }
  }
  // (카드1 입 벌림·카드5 미소·카드9 기침·카드10 턱 당기기는 각자 판정하는 자리에서 이미 재고 있어 여기서 할 일이 없습니다)
}

// ═══════════════════════════════════════════════
// ★ 게임 한 판을 클라우드에 남기기 — Supabase 4단계
//
// 이 컴퓨터의 누적 기록(localStorage)은 **그대로 둡니다.** 완료 카드의 "지금까지 N판" 줄은
// 인터넷 없이도 즉시 떠야 하거든요. 클라우드 저장은 대시보드용으로 **따로 한 벌 더** 보내는 것입니다.
//
// ★약속 세 가지:
//   ① 기다리지 않습니다(await 안 함) — 인터넷이 느려도 완료 카드가 늦게 뜨지 않게.
//   ② 실패해도 아무 일도 안 일어납니다 — 콘솔 경고만.
//   ③ 환자를 안 고른 상태("기록 없이 시작")면 아예 보내지 않습니다.
// ═══════════════════════════════════════════════

// ── 이 스테이지가 클라우드에 남길 칸들을 만들기 ──
// 아직 연결하지 않은 스테이지는 null을 돌려줍니다(5단계에서 하나씩 채웁니다).
//   sum/best = addRecord가 받은 이번 판 기록 / partial = 도중에 나갔는가
// ★max_effort 규칙(사용자 확정 2026-08-08): **게임 중 실제로 낸 최대치만.** 연습 값을 베끼지 않습니다.
//   0이면(한 번도 못 냈으면) null로 보냅니다 — 0을 넣으면 그래프에서 "능력이 0"으로 보여 회복 곡선이 망가집니다.
const orNull = (v) => (v > 0 ? v : null);         // 짧게 쓰려고 만든 도우미
function sessionColumnsFor(sum, best, partial) {
  if (currentStage === 0) {                       // ── 1번 풀숲과 구름(입 벌리기) ──
    return { rep_count: sum.reps || 0, max_effort: orNull(gamePeakJaw) };
  } else if (currentStage === 1) {                // ── 2번 줄다리기(입 다물기 버티기) ──
    return {
      rep_count: sum.sets || 0,                   // 성공한 세트 수 = 반복량
      hold_sec: sum.hold || 0,                    // 총 버틴 시간(초) — 이 게임의 핵심 운동량
      max_effort: orNull(gamePeakPress),          // 게임 중 가장 세게 다문 힘
    };
  } else if (currentStage === 2) {                // ── 3번 뽀뽀 하트(입술 오므리기) ──
    return {
      rep_count: sum.hearts || 0,                 // 완성한 하트 수
      hold_sec: sum.time || 0,                    // 오므린 채 그린 시간 합계(초)
      max_effort: orNull(gamePeakPucker),         // 게임 중 가장 많이 오므린 정도
    };
  } else if (currentStage === 3) {                // ── 4번 복어 로켓(볼 부풀리기) ──
    return {
      rep_count: sum.launches || 0,               // 발사 횟수 = 모았다 푼 사이클 수
      hold_sec: sum.hold || 0,                    // 총 모은(버틴) 시간(초)
      max_effort: orNull(gamePeakPuffCk),         // ★볼 너비 변화량 = 이 게임의 임상 목적(볼·협근 훈련)이라 이게 본체
      max_effort_lip: orNull(gamePeakPuffPk),     // 입술 변화량 = 보조(볼 값이 작아 잡음에 묻힐 때 대신 읽을 지표)
    };
  } else if (currentStage === 4) {                // ── 5번 미소 사진관(미소 짓기) ──
    return {
      rep_count: sum.photos || 0,                 // 찍은 사진 수 = 미소 반복량
      max_effort: orNull(gamePeakSmile),          // 게임 중 가장 컸던 미소(이 게임은 예전부터 재고 있었음)
    };
  } else if (currentStage === 5) {                // ── 6번 아이스크림 핥기(혀 내밀기) ──
    return {
      rep_count: sum.reps || 0,                   // 혀 내밀기 횟수(아이스크림에 안 닿은 것도 포함 — 운동량 기준)
      max_effort: null,                           // ⚠보류: "혀 돌출 거리"는 별도 작업(HANDOFF2 §23.6). 가짜 값을 넣지 않습니다
    };
  } else if (currentStage === 6) {                // ── 7번 과일 분류(혀 좌우) ──
    return {
      rep_count: (sum.left || 0) + (sum.right || 0), // 좌우 왕복 총 횟수 = 운동량
      left_count: sum.left || 0,                  // 왼쪽으로 인정된 횟수
      right_count: sum.right || 0,                // 오른쪽으로 인정된 횟수
      max_effort_left: orNull(gamePeakLeft),      // ★왼쪽으로 뻗은 최대 거리
      max_effort_right: orNull(gamePeakRight),    // ★오른쪽으로 뻗은 최대 거리 (좌우를 따로 남겨야 "한쪽만 안 넘어가는" 비대칭이 보임)
    };
  } else if (currentStage === 7) {                // ── 8번 점프! 숙여! 러너(혀 위아래) ──
    return {
      rep_count: (sum.ups || 0) + (sum.downs || 0), // 위아래 총 횟수 = 운동량
      up_count: sum.ups || 0,                     // 위로 접수된 횟수
      down_count: sum.downs || 0,                 // 아래로 접수된 횟수
      max_effort: null,                           // ★이 게임만 최대치가 없음 — 위/아래 "어느 쪽"만 판정하고 크기 개념이 없습니다(사용자 확정)
    };
  } else if (currentStage === 8) {                // ── 9번 기침 볼링(기침하기) ──
    return {
      rep_count: sum.coughs || 0,                 // 총 기침 횟수
      cough_soft: sum.soft || 0,                  // 살살 몇 번
      cough_mid: sum.mid || 0,                    // 보통 몇 번
      cough_hard: sum.hard || 0,                  // 세게 몇 번 (★셋을 따로 남겨야 "요즘 세게가 늘었다"가 그래프에 보임)
      max_effort: orNull(gamePeakCough),          // 게임 중 가장 센 기침(0~100점)
    };
  } else if (currentStage === 9) {                // ── 10번 떠먹여주기(안전한 삼킴) ──
    const rec = getFeedingRecord();               // 막힌 지점을 여기서 한 번 더 받아옵니다
    return {
      rep_count: sum.spoons || 0,                 // 다 먹은 술 수
      max_effort: orNull(gamePeakTuck),           // 턱을 가장 많이 당긴 각도(도). 각도를 못 받는 기기면 null
      stuck_step: rec.stuckStep,                  // 다섯 동작 중 가장 오래 걸린 것(3초 미만이면 null)
    };
  }
  return null;                                    // 여기 올 스테이지는 없지만 안전하게(새 게임을 만들면 위에 분기를 꼭 추가할 것)
}

function saveSessionToCloud(sum, best, partial) {
  if (!currentPatient) return;                    // "기록 없이 시작"이면 보낼 곳이 없음
  const cols = sessionColumnsFor(sum, best, partial); // 이 스테이지가 남길 칸들
  if (!cols) return;                              // 아직 연결 안 한 스테이지

  const row = {
    patient_id: currentPatient.id,                // 누가
    stage: currentStage + 1,                      // ★어느 게임인가 — 표는 1~10, 코드의 currentStage는 0~9라 +1
    // ★"언제 했나"를 여기서 못 박습니다. 안 적어 보내면 서버가 "받은 시각"을 넣는데,
    //   인터넷이 끊겨 나중에 다시 보내는 판은 **며칠 뒤 시각으로 찍혀** 날짜별 추이·순응도 달력이 어긋납니다.
    played_at: new Date().toISOString(),          //   (이 컴퓨터 시계를 믿는 대신, 실제로 운동한 시각이 남습니다)
    completed: !partial,                          // 끝까지 마쳤나(도중에 나갔으면 false — 사용자 확정 2026-08-08)
    duration_sec: runStartMs > 0                  // 이 판에 걸린 시간(초)
      ? Math.max(0, Math.round((performance.now() - runStartMs) / 1000))
      : null,
    ...cols,                                      // 스테이지별 칸들을 여기에 펼쳐 넣음
  };
  saveSession(row);                               // ★기다리지 않고 던져 놓기 — 게임은 곧바로 계속됩니다
}

// ═══════════════════════════════════════════════
// ★ 환자(별명) 선택 — Supabase 3단계
//
// 비밀번호·로그인 없이 "별명 버튼 한 번"으로 시작합니다(노인 친화, 스펙 §2·§5).
// 사용자 확정(2026-08-08): **개인이 집에서 혼자 쓰는 상황** → 한 번 고르면 이 컴퓨터가 기억해서
// 다음부터는 안 물어보고, 카드 맵 오른쪽 위에 "지금 누구인지"만 작게 보여 줍니다.
//
// ★가장 중요한 원칙: **저장이 게임을 막지 않는다.**
//   인터넷이 끊겼거나 Supabase 설정이 없어도 "기록 없이 시작하기"로 게임은 그대로 할 수 있습니다.
// ═══════════════════════════════════════════════
const PATIENT_KEY = "swallow_rehab_patient_v1";   // 고른 환자를 이 컴퓨터에 기억해 둘 이름표
let currentPatient = null;                        // 지금 고른 환자 { id, nickname }. null이면 "기록 없이" 상태

// ── 지금 누구인지 화면에 반영하기(카드 맵 오른쪽 위 알약) ──
function refreshWhoBar() {
  whoBarName.textContent = currentPatient ? currentPatient.nickname : "기록 없이 하는 중";
  whoChangeBtn.textContent = currentPatient ? "바꾸기" : "이름 정하기"; // 상황에 맞는 말로
}

// ── 환자 선택 화면 보이기 ──
function showWhoScreen() {
  mapScreen.hidden = true;                        // 카드 맵 감추고
  whoScreen.hidden = false;                       // 선택 화면 보이기
  whoNewBox.hidden = true;                        // 입력 칸은 접어 둔 채로 시작
  whoNewBtn.hidden = false;                       // "새로 등록" 버튼은 보이게
  screen = "who";                                 // 상태 갱신(게임 루프는 아직 시작 전이라 영향 없음)
  refreshWhoList();                               // 별명 목록 불러오기(시간이 걸리므로 결과는 나중에 채워짐)
}

// ── 카드 맵 보이기(환자를 정했거나 건너뛴 뒤) ──
function showMapScreen() {
  whoScreen.hidden = true;                        // 선택 화면 감추고
  mapScreen.hidden = false;                       // 카드 맵 보이기
  screen = "map";                                 // 상태 갱신
  refreshWhoBar();                                // 오른쪽 위에 지금 누구인지 표시
  renderCards();                                  // 카드 위치·점 표시 그리기(숨김 상태에서 그리면 안 되므로 여기서)
}

// ── 등록된 별명 목록을 버튼으로 그리기 ──
async function refreshWhoList() {
  whoList.innerHTML = "";                         // 지난 버튼들 비우기
  whoMsg.textContent = "불러오는 중…";             // 기다리는 동안 안내(빈 화면이면 고장난 줄 압니다)

  const r = await listPatients();                 // 클라우드에서 별명 목록 받아오기
  if (!r.ok) {                                    // 인터넷이 끊겼거나 설정이 없으면
    whoMsg.textContent = "⚠ 지금은 기록 서버에 연결할 수 없어요 — 아래 「기록 없이 시작하기」로 게임은 할 수 있어요";
    return;                                       // ★막지 않습니다(스펙 §5)
  }

  whoMsg.textContent = r.list.length ? "" : "아직 등록된 별명이 없어요 — 아래에서 만들어 주세요";
  for (const p of r.list) {                       // 별명 하나마다 큰 버튼 하나
    const b = document.createElement("button");   // 버튼 만들기
    b.className = "who-btn";                      // 큰 별명 버튼 모양
    b.textContent = p.nickname;                   // 별명을 글자로
    b.addEventListener("click", () => pickPatient(p)); // 누르면 그 사람으로 시작
    whoList.appendChild(b);                       // 화면에 붙이기
  }
}

// ── 환자 한 명을 골라 시작하기 ──
function pickPatient(p) {
  currentPatient = { id: p.id, nickname: p.nickname }; // 지금 환자로 기억
  writeStore(PATIENT_KEY, currentPatient);        // 이 컴퓨터에도 저장(다음에 켜면 안 물어봄)
  showMapScreen();                                // 카드 맵으로
}

// ── "새로 등록" 버튼: 입력 칸 열기 ──
whoNewBtn.addEventListener("click", () => {
  whoNewBox.hidden = false;                       // 입력 칸 보이기
  whoNewBtn.hidden = true;                        // 중복돼 보이지 않게 "새로 등록" 버튼은 감춤
  whoMsg.textContent = "";                        // 지난 안내 지우기
  whoInput.value = "";                            // 입력 칸 비우고
  whoInput.focus();                               // 바로 타자를 칠 수 있게
});

// ── "취소" 버튼: 입력 칸 접기 ──
whoCancelBtn.addEventListener("click", () => {
  whoNewBox.hidden = true;                        // 입력 칸 감추고
  whoNewBtn.hidden = false;                       // "새로 등록" 버튼 되살리기
  whoMsg.textContent = "";                        // 안내도 지우기
});

// ── "등록하고 시작" 버튼: 새 별명 만들기 ──
async function submitNewPatient() {
  const name = whoInput.value.trim();             // 입력한 별명(앞뒤 공백 제거)
  if (!name) { whoMsg.textContent = "별명을 입력해주세요"; whoInput.focus(); return; }

  whoSaveBtn.disabled = true;                     // 두 번 눌려 두 명이 만들어지지 않게 잠시 잠금
  whoMsg.textContent = "등록하는 중…";
  const r = await addPatient(name);               // 클라우드에 등록
  whoSaveBtn.disabled = false;                    // 잠금 해제

  if (!r.ok) {                                    // 실패하면
    whoMsg.textContent = "⚠ 등록하지 못했어요 — 「기록 없이 시작하기」로 게임은 할 수 있어요";
    return;                                       // ★막지 않습니다
  }
  pickPatient(r.patient);                         // 성공(이미 있던 별명이면 그 사람) → 바로 시작
}
whoSaveBtn.addEventListener("click", submitNewPatient);
whoInput.addEventListener("keydown", (e) => {     // 엔터로도 등록되게(타자에 익숙한 분 배려)
  if (e.key === "Enter") submitNewPatient();
});

// ── "기록 없이 시작하기": 환자를 안 정하고 그냥 게임하기 ──
// 인터넷이 안 되는 상황에서도 재활 운동 자체는 막지 않기 위한 탈출구입니다(스펙 §5).
whoSkipBtn.addEventListener("click", () => {
  currentPatient = null;                          // 아무도 아님 = 클라우드 저장은 건너뜀
  writeStore(PATIENT_KEY, { skipped: true });     // "이 사람은 건너뛰기를 골랐다"고 기억(다음에 또 안 물어봄)
  showMapScreen();                                // 카드 맵으로
});

// ── 카드 맵 오른쪽 위 "바꾸기": 다시 고르기 ──
whoChangeBtn.addEventListener("click", showWhoScreen);

// ── 앱을 켤 때 한 번: 누구로 시작할지 정하기 ──
async function startApp() {
  flushPending();                                 // ★앱을 켤 때, 지난번에 못 보낸 기록이 있으면 조용히 다시 보내기
  const saved = readStore(PATIENT_KEY);           // 이 컴퓨터가 기억한 환자
  if (saved && saved.skipped === true) {          // 지난번에 "기록 없이"를 골랐다면
    currentPatient = null;
    showMapScreen();                              // 묻지 않고 바로 카드 맵
    return;
  }
  if (saved && saved.id && saved.nickname) {      // 기억된 환자가 있다면
    currentPatient = { id: saved.id, nickname: saved.nickname };
    showMapScreen();                              // ★기다리지 않고 곧바로 카드 맵(인터넷을 기다리느라 흰 화면이 되면 안 됨)
    // 그 사람이 클라우드에 아직 있는지는 뒤에서 조용히 확인합니다.
    // (Supabase 화면에서 지웠을 수 있어요. 그 상태로 두면 저장이 계속 실패하거든요)
    const chk = await findPatientById(saved.id);
    if (!chk.ok && chk.reason === "없는 환자") {   // 정말 없어진 경우에만 다시 고르게 함
      currentPatient = null;                      // (인터넷이 끊긴 경우는 reason이 달라서 여기 안 걸립니다 — 그냥 계속 씁니다)
      showWhoScreen();
    } else if (chk.ok && chk.patient.nickname !== currentPatient.nickname) {
      currentPatient.nickname = chk.patient.nickname; // 별명이 바뀌었으면 화면 표시만 맞춰 줌
      writeStore(PATIENT_KEY, currentPatient);
      refreshWhoBar();
    }
    return;
  }
  showWhoScreen();                                // 처음 켠 컴퓨터 → 누구인지 먼저 고르기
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
  if (currentStage === 6) return lrReady;         // 과일 분류: "나의 가운데"를 재 뒀는가 (기준값이 0일 수도 있어서 숫자 대신 이 표시로 판단)
  if (currentStage === 7) return udReady;         // 점프! 숙여! 러너: 연습(워밍업)을 마쳤는가 (★번호를 꼭 적어 둠 — else로 두면 스테이지가 늘 때 엉뚱하게 걸림)
  if (currentStage === 8) return coughReady;      // 기침 볼링: 기침 캘리브레이션(소음+기침 세기)을 마쳤는가(스펙 3단계 정식 연결 — [임시] "늘 열어 둠" 제거, 2026-08-06)
  if (currentStage === 9) return true;            // 떠먹여주기: 연습(캘리브레이션)이 없는 스테이지라 늘 바로 시작할 수 있음
                                                  //   (미리 잴 게 없는 이유는 openCover의 설명 참고 — 사용자 확정 2026-08-07)
  return true;                                    // (여기 올 스테이지는 아직 없음 — 새 스테이지를 만들면 위에 번호 분기를 꼭 추가할 것)
}

// ── 표지 화면 열기 (idx = 스테이지 번호) ──
function openCover(idx) {
  currentStage = idx;                             // 지금부터 이 스테이지로 진행
  if (idx === 7) loadUDModel();                   // 러너(스테이지8)는 혀 모델(약 9MB)을 표지 읽는 동안 미리 내려받기 시작(두 번 불러도 안전)
  coverTitle.textContent = STAGES[idx].title;     // 표지 제목을 스테이지에 맞게
  coverDesc.innerHTML = STAGES[idx].desc;         // 표지 설명도(굵은 글씨가 있어서 innerHTML)
  mapScreen.hidden = true;                        // 카드 맵 숨기기
  coverScreen.hidden = false;                     // 표지 보이기
  screen = "cover";                               // 상태 갱신
  coverStartBtn.disabled = !hasBaseline();        // 기준값을 아직 안 쟀으면 "바로 시작" 잠금
  // ★떠먹여주기(마지막)는 연습(캘리브레이션) 화면이 없는 스테이지입니다 — 사용자 확정 2026-08-07(스펙 8단계 생략):
  //   다섯 동작 중 입 벌리기·다물기는 검증된 고정 문턱이고, 숨 참기는 판정이 없고,
  //   턱 당기기는 게임 중 "한 술마다" 스스로 기준을 다시 잡습니다. 미리 잴 게 없어요.
  //   유일하게 개인화가 필요한 기침은 카드9에서 잰 값을 빌려 씁니다(startRun의 applyCoughCalib).
  //   그래서 "연습하고 시작" 버튼을 감추고(같은 동작을 하는 버튼이 두 개면 헷갈려요) 안내도 이 스테이지에 맞게 바꿉니다
  const isFeed = idx === 9;                       // 떠먹여주기인가
  coverPracticeBtn.hidden = isFeed;               // 연습 버튼 감추기(다른 스테이지에서는 다시 보이게)
  if (isFeed) restoreCoughCalib();                // ★안내가 사실과 다르게 뜨지 않도록, 저장해 둔 기침 기준을 먼저 되살림(검증 확정)
  if (isFeed) {
    coverNote.textContent = coughReady            // 카드9에서 기침 기준을 재 뒀는가로 안내가 갈립니다
      ? "다섯 동작을 순서대로 천천히 따라 하면 돼요"
      : "⚠ 먼저 9번 「기침 볼링」에서 연습을 한 번 해주세요 — 마지막 기침 동작이 훨씬 잘 인식돼요";
  } else {
    coverNote.textContent = hasBaseline()         // 상황에 맞는 안내 문구
      ? "기준을 이미 쟀어요 — 바로 시작할 수 있어요"
      : '처음에는 "연습하고 시작"으로 내 기준을 재요';
  }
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
  udMeterBox.hidden = currentStage !== 7;         // 혀 위아래 값 상자는 러너에서만
  micMeterBox.hidden = currentStage !== 8;        // 마이크 소리 게이지는 기침 볼링에서만
  micThrEl.hidden = !(currentStage === 8 && coughReady); // 금색 눈금(기침 인정선)은 기침 볼링에서 캘리브레이션을 마쳤을 때만(계단의 금색 눈금과 같은 방식)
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

// ── ★ 마이크가 안 켜져 있으면 켬 (기침 볼링에서만 — 다른 게임은 소리를 안 씁니다) ──
// 사용자 확정 2026-08-05: "표지 버튼을 누를 때 카메라 다음에 바로" 요청 → 권한 팝업이 연달아 두 번 뜹니다.
// 실패해도 게임에는 들어갑니다(실패 없음 원칙) — 왜 반응이 없는지는 게임 화면이 크게 안내해요.
async function ensureMic() {
  if (currentStage !== 8 && currentStage !== 9) return; // 소리를 쓰는 건 기침 볼링과 떠먹여주기(마지막 동작이 기침)뿐
  if (getMicInfo().ready) return;                 // 이미 켜져 있으면 할 일 없음
  coverNote.textContent = "마이크를 켜는 중… 「허용」을 눌러 주세요"; // 팝업이 한 번 더 뜬다는 안내
  await startMic();                               // 마이크 권한 + 소리 준비(안 되면 예외 대신 상태로 알려 줌)
}

// 좌우 분할 화면으로 전환하고 게임 루프 시작 (스테이지3은 분할 없이 카메라 전체 화면)
function showSplit() {
  coverScreen.hidden = true;                      // 표지 숨기기
  split.classList.toggle("cam-full", currentStage === 2 || currentStage === 5 || currentStage === 9); // 뽀뽀 하트·아이스크림 핥기·떠먹여주기는 카메라 전체 화면 모드(각 스펙 §1 — 분할 없음)
  split.classList.toggle("feed10", currentStage === 9); // ★떠먹여주기는 화면 아래에 5단계 표시줄이 깔려서, 얼굴 상태 알약을 그 위로 올려야 함(style.css 참고)
  camBackBtn.hidden = currentStage !== 2 && currentStage !== 4 && currentStage !== 5 && currentStage !== 6 && currentStage !== 7 && currentStage !== 8 && currentStage !== 9; // 뽀뽀 하트·미소 사진관·아이스크림 핥기·과일 분류·러너·기침 볼링·떠먹여주기에서는 게임 도중에도 나갈 수 있게 돌아가기 버튼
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
    tonguePracNoteT = 0;                          // 지난 연습의 칭찬 보호 시간도 0부터(안 그러면 새 연습의 첫 안내가 잠깐 안 뜸)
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
  } else if (currentStage === 7) {                // 점프! 숙여! 러너(혀 위아래)라면
    udReady = false;                              // 위·아래를 다 채웠을 때만 다시 열림(중간 이탈 시 "바로 시작" 잠김 유지)
    udPhase = "up";                               // 연습 1부 = "위로"부터
    udUpDone = 0;                                 // 위로 인정 횟수 0부터
    udDownDone = 0;                               // 아래로 인정 횟수 0부터
    udArmed = true;                               // ★ 연습도 잠금 없이 시작(2026-08-05 완화 — 첫 번부터 바로 세짐. 잠금은 1회 인정 뒤에만)
    udPracNotice = "";                            // 상태 안내 기억도 처음으로
    udPracHoldT = 0;                              // "계속 대고 있음" 시간도 처음으로
    udPracFar = false;                            // 카메라 거리 안내 상태도 처음으로
    udDirT = 0; udDirLast = 0;                    // 지속 시간(방향 0.3초 조건)도 처음부터
    resetUD();                                    // 판정 다수결 기억 비우기(지난 판정이 이어지지 않게)
  } else if (currentStage === 8) {                // 기침 볼링(기침하기)이라면 — 연습 = 캘리브레이션(스펙 3단계)
    coughReady = false;                           // 끝까지 마쳤을 때만 다시 열림(중간 이탈 시 "바로 시작" 잠김 유지)
    micCalPhase = "wait";                         // 연습은 "안내 읽을 여유"부터(미소 사진관과 같은 방식)
    micCalTime = 0;                               // 단계 시간 0부터
    micNoiseBuf = [];                             // 소음 표본 비우기
    micNoiseRetried = false;                      // "한 번 다시 재기" 기회도 새로
    micNoise = 0; micCoughMax = 0;                // 잰 값들 새로 잼(재연습 = 기준 다시 재기)
    coughPeaks = [];                              // 연습 기침 기록도 비움
    micPracNoteT = 0;                             // 칭찬·안내 남은 시간도 0부터
    setCoughThresholds(null);                     // 판정 문턱은 일단 기본값으로(소음을 재면 연습용 관대 문턱 → 끝나면 내 기준으로 바뀜)
    resetMic();                                   // 지난 소리 기록·기침 횟수 지우기(값 상자의 "기침 N번"이 0부터 시작하게)
    resetBowling();                               // ★ 볼링 세계도 처음으로 — 축하 중에 나갔다 재입장하면 연습 카드 뒤에
                                                  //   지난 판의 "🎉 클리어!"·"준비되면 콜록!" 문구가 남아 보였음(검증 확정)
  }
  practiceDotsBox.hidden = currentStage === 6;    // 과일 분류만 동그라미를 안 씀 — "3회 반복"이 아니라 "2초 유지"로 재거든요
  practiceDots.forEach((d) => {                   // 동그라미 3개를
    d.textContent = "○";                          // 빈 동그라미로 되돌리고
    d.classList.remove("done");                   // 연두색 표시도 제거
    d.hidden = false;                             // 숨겼던 동그라미도 되살림(기침 볼링은 2개만 쓰느라 하나를 숨기거든요)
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
  if (currentStage === 7) {                       // 러너는 연습이 "위로 3번 → 아래로 3번" 두 부라 진행 문구를 그에 맞게
    practiceMsg.textContent = "혀를 위로 " + UD_PRAC_REPS + "번 — 천천히, 본인 속도로"; // 1부(위로) 진행 안내(안내 문구는 STAGES의 guide)
  }
  if (currentStage === 8) {                       // 기침 볼링은 연습 첫머리가 "조용히 배경 소음 재기"라 안내를 그에 맞게 바꿈
    practiceGuide.innerHTML = "먼저, <b>조용히</b><br>잠깐 기다려 주세요"; // 소음 재는 동안의 안내(끝나면 기침 문구로 바뀜)
    practiceMsg.textContent = "천천히 읽고, 조용히 계시면 돼요";          // 여유 시간 문구(재기 시작하면 카운트다운으로 바뀜)
    for (let i = 0; i < practiceDots.length; i++) { // 동그라미 3개 중
      practiceDots[i].hidden = i >= COUGH_PRAC_REPS; // 기침 횟수(2개)만큼만 보여줌(사용자 확정 — 임상 안전으로 연습은 2회)
    }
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
  // ★이 판의 "동작 최대치"를 전부 0부터 — 지난 판 값이 넘어오면 안 한 날에도 능력이 있었던 것처럼 기록됩니다
  gamePeakJaw = 0; gamePeakPress = 0; gamePeakPucker = 0;
  gamePeakPuffCk = 0; gamePeakPuffPk = 0;
  gamePeakLeft = 0; gamePeakRight = 0; gamePeakCough = 0; gamePeakTuck = 0;
  runRecorded = false;                            // ★ 새 판이니 "아직 기록 안 남김"으로 되돌리기(도중에 나가면 그때까지 한 만큼 저장됨)
  runStartMs = performance.now();                 // 이 판이 시작된 시각 — 클라우드에 남길 "걸린 시간(초)" 계산용
  flushPending();                                 // ★지난번에 못 보낸 기록이 있으면 조용히 다시 보내기(없으면 아무 일도 안 함)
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
  } else if (currentStage === 7) {                // 점프! 숙여! 러너(스테이지8)라면
    resetUD();                                    // 지난 판의 혀 판정 다수결 기억 비우기
    resetRunner();                                // 달리기(위치·멈춤 자리·장애물 순서 섞기·폭죽) 처음부터(스펙 6단계)
    runnerHintT = 0;                              // "앗! 반대예요~" 안내도 지우고 시작(지난 판 것이 남지 않게)
    runUpCount = 0;                               // 위로 접수된 횟수 0부터(이번 판 기록)
    runDownCount = 0;                             // 아래로 접수된 횟수 0부터
    udArmed = true;                               // ★ 게임은 잠금 없이 시작(2026-08-05 완화 — 잠금은 오답 직후에만 쓰고, 중립을 스치면 바로 풀림)
    udDirT = 0; udDirLast = 0;                    // 지속 시간(방향 0.3초 조건)도 처음부터
  } else if (currentStage === 8) {                // 기침 볼링(스테이지9)이라면
    resetMic();                                   // 지난 판의 소리 기록·기침 판정 상태 지우기(새 판은 0부터)
    coughPopT = 0;                                // "콜록! ✓" 표시도 지우고 시작
    coughPopInfo = null;                          // 그 정보도 비움
    rejectPopT = 0;                               // 안내 표시도 지움(지난 판 것이 남지 않게)
    rejectPopKind = "";                           // 이유 종류도 초기화
    coughLvN = { soft: 0, mid: 0, hard: 0 };      // 세기별 횟수(살살/보통/세게)도 0부터(스펙 4단계)
    resetBowling();                               // ★ 핀 10개 새로 세우고 공·예약·문구도 처음으로(스펙 5단계)
  } else if (currentStage === 9) {                // 떠먹여주기(스테이지10, 마지막)라면 (★ 번호를 꼭 적어 둠)
    resetFeeding();                               // 다섯 동작·다섯 술을 처음(1술 1동작)부터 다시(스펙 1단계 상태 머신)
    resetMic();                                   // 지난 판의 소리 기록·기침 판정 상태 지우기(마지막 동작이 기침이라 필요 — 스펙 3단계)
    restoreCoughCalib();                          // ★먼저 저장소에서 개인 기준을 되살리고(카드9 연습을 도중에 그만뒀으면 메모리엔 지워져 있음 — 검증 확정)
    applyCoughCalib();                            // ★기침 볼링에서 잰 개인 문턱을 다시 적용
                                                  //   (기침 볼링 연습을 중간에 그만두면 문턱이 기본값 65로 되돌아가 있는데,
                                                  //    그 상태로 오면 작게 하는 기침이 안 세져 다섯째 동작에서 멈춥니다 — 검증 확정.
                                                  //    아직 안 쟀으면 applyCoughCalib이 알아서 아무것도 안 합니다.
                                                  //    스펙 8단계에서 이 게임 전용 캘리브레이션을 만들면 그걸로 바꿉니다)
    feedPitchSum = 0; feedPitchCnt = 0;           // 턱 당기기 기준(고개 각도)도 새로 재기
    feedNoseSum = 0; feedNoseCnt = 0;             // 코끝 높이 기준도 새로
    feedBasePitch = null; feedBaseNose = null;    // 확정된 기준도 지우고
    feedUsePitch = false;                         // 판정 방식도 다시 정하게
    feedHoldT = 0;                                // "숨 참기" 유지 시간도 0부터
    feedLastStep = -1;                            // 동작이 바뀌는 순간을 처음부터 다시 보게
    feedPendingCough = false;                     // 맡아 둔 기침도 비우고 시작
    feedFaceH = 0;                                // 얼굴 높이도 새로 재게(지난 판의 앉은 거리가 남지 않게)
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
  clearTip.hidden = true;                         // 완료 카드의 임상 안내 상자는 기본으로 숨김(떠먹여주기에서만 onFeedingWin이 켬)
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
    await ensureMic();                            // 기침 볼링이면 마이크도 준비(다른 게임에서는 그냥 통과)
    if (currentStage === 9) {                     // 떠먹여주기는 연습 화면이 없는 스테이지(위 openCover 설명 참고)
      practicePanel.hidden = true;                //   연습 카드는 띄우지 않고
      startRun();                                 //   바로 게임으로 — 표지에서 이 버튼을 감춰 뒀지만 안전하게 한 번 더 막아 둡니다
    } else {
      beginPractice();                            // 연습 카드 준비(스테이지 1~9 공통 — 기침 캘리브레이션도 정식 연결됨, 2026-08-06)
    }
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
    await ensureMic();                            // 기침 볼링이면 마이크도 준비(다른 게임에서는 그냥 통과)
    practicePanel.hidden = true;                  // 연습 카드는 건너뜀
    startRun();                                   // 바로 게임 시작
    showSplit();                                  // 분할 화면으로 전환
  } catch (e) {
    console.error(e);                             // 실패 원인 콘솔에 남기기
    coverNote.textContent = "⚠ 카메라를 켤 수 없어요. 주소창 오른쪽 카메라 아이콘에서 「허용」 후 다시 눌러주세요.";
  }
});

loadBaseline();                                   // 지난번에 잰 기준값 불러오기(있으면 표지에서 "바로 시작"이 바로 열림)
startApp();                                       // ★첫 화면 정하기: 기억된 환자가 있으면 카드 맵, 없으면 "누가 운동할까요?" 화면
                                                  //   (카드 그리기 renderCards()는 showMapScreen 안에서 부릅니다 —
                                                  //    카드 맵이 숨겨진 상태에서 그리면 위치 계산이 어긋나거든요)

// ── 캔버스 크기를 화면 오른쪽 절반에 딱 맞추기 ──
// (캔버스는 "보이는 크기"와 "실제 그림 크기"가 따로라서 맞춰줘야 선명함)
function resizeCanvas() {
  canvas.width  = canvas.clientWidth;             // 실제 그림 가로 = 화면에 보이는 가로
  canvas.height = canvas.clientHeight;            // 실제 그림 세로 = 화면에 보이는 세로
  camRope.width  = camRope.clientWidth;           // 웹캠 위 밧줄 그림판도 같은 방식으로 맞춤
  camRope.height = camRope.clientHeight;          // (안 맞추면 그림이 흐릿하거나 어긋남)
  if (currentStage === 9) {                       // ★떠먹여주기: 5단계 표시줄의 높이를 CSS에 알려 줌
    // feeding.js의 barH와 같은 식이어야 합니다 — 이 값을 보고 얼굴 상태 알약이 표시줄 위로 비켜서요
    const barH = Math.max(100, canvas.height * 0.17);
    split.style.setProperty("--feed-bar-h", barH + "px"); // 창 크기가 바뀔 때마다 다시 알려 줌
  }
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
  if (currentStage === 7 && (screen === "game" || screen === "practice")) { // ③-8 혀 위아래 모델 추론(스테이지8 러너 — 연습·게임에서만, 다른 화면에선 낭비)
    updateUDScan(webcamEl, face.lm);              //     웹캠 그림의 입 주변을 모델에게 물어봄(얼굴이 없으면 face.lm이 null이라 안전)
  }
  updateUDMeter();                                // ③-9 혀 위아래 값 상자 갱신(스테이지8용 — 위 추론 결과를 그대로 씀)
  updateMicMeter(dtClock);                        // ③-10 마이크 소리 크기 재기 + 값 상자 갱신(스테이지9용 — "가장 컸던 소리"는 실제 시간으로 붙잡아 둠)
  trackGamePeaks();                               // ★③-11 이 판에서 낸 "동작 최대치" 갱신(클라우드 max_effort용 — 게임 화면에서만)
  updateMouthCount();                             // ④ 벌렸다 다물면 1회 카운트 → 계단 오르기(스테이지1)
  updatePressPractice();                          // ④-2 줄다리기 연습(꽉 다물기) 판정(스테이지2)
  updatePuckerPractice();                         // ④-3 뽀뽀 하트 연습(오므리기) 판정(스테이지3)
  updatePuffPractice(dtClock);                    // ④-4 복어 로켓 연습(기준 재기+부풀리기) 판정(스테이지4 — 기준 재기 2초는 실제 시간으로)
  updateSmilePractice(dtClock);                   // ④-5 미소 사진관 연습(기준 재기+활짝 웃기) 판정(스테이지5 — 기준 재기 2초는 실제 시간으로)
  updateTonguePractice(dtClock);                  // ④-6 아이스크림 핥기 연습(혀 내밀기) 판정(스테이지6 — 칭찬 보호 시간은 실제 시간으로)
  updateLRPractice(dtClock);                      // ④-7 과일 분류 연습(가운데 기준 2초 재기) 판정(스테이지7 — 2초는 실제 시간으로)
  updateUDPractice(dtClock);                      // ④-8 러너 연습(워밍업: 위로 3번 → 아래로 3번) 판정(스테이지8 — "대고 있음" 시간은 실제 시간으로)
  updateMicPractice(dtClock);                     // ④-9 기침 볼링 연습(캘리브레이션: 소음 재기 → 콜록 2번) 판정(스테이지9 — 단계 시간은 실제 시간으로.
                                                  //   ★③-10 소리 재기 뒤·아래 ⑤ 게임 표시 앞이어야 함 — 판정 결과를 여기가 먼저 가져갑니다)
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
  } else if (currentStage === 7) {                //    또는 점프! 숙여! 러너(스테이지8)라면 (★ 번호를 꼭 적어 둠)
    if (screen === "game" || screen === "clear") { //    완료 카드 뒤에서도 골인 폭죽이 계속 움직이게 clear에서도 갱신
      updateRunner(dt, canvas.height, dtClock);   //    달리기·통과 동작·갸우뚱·골인 폭죽 시간 진행(축하 시계는 "실제 시간"으로)
    }
    if (screen === "game") {                      //    혀 판정은 게임 화면에서만
      const rsRun = getRunnerState();             //    지금 달리기 상태 읽기
      const d = udDir();                          //    혀 판정(+1 위 / 0 중립 / −1 아래 — 확신 0.4 + 7회 중 5표를 통과한 값)
      const jawOk = (face.blend.jawOpen || 0) >= UD_JAW_MIN; // ★ 입을 충분히 벌렸는가 — 다문 채 나온 판정은 안 받음(오작동 방지)
      // ★ 판정 조건(2026-08-05 사용자 피드백으로 완화): "같은 방향 0.3초 유지"면 접수 — "가운데를 0.5초
      //   거쳐야만 다음 판정" 조건은 뺐습니다("혀를 꼭 중간에 뒀다가 움직여야 해서 불편"). 다만 오답 직후에만
      //   잠깐 잠가서(udArmed), 틀린 방향을 계속 대고 있어도 갸우뚱이 0.9초마다 무한 반복되지 않게 합니다.
      //   (잠금은 혀가 중립을 한 번 스치거나, 장애물을 통과해 달리기 시작하면 기다림 없이 바로 풀림)
      if (!(face.visible && getUDInfo().ready && jawOk)) { // 잴 수 없는 상태(얼굴 없음·모델 전·입 다묾)라면
        udDirT = 0; udDirLast = 0;                //    "방향 이어짐"이 끊김
      } else if (d === 0) {                       //    가운데라면
        udDirT = 0; udDirLast = 0;                //    방향 지속은 끊김
        udArmed = true;                           //    ★ 스치기만 해도 즉시 오답 잠금 해제(0.5초 기다림 없음)
      } else if (rsRun.mode !== "wait") {         //    위/아래인데 아직 달리는·통과하는 중이라면
        udDirT = 0; udDirLast = 0;                //    ★ 방향 시간은 안 침(검증 확정: 멈춘 뒤 0.3초 유지부터 접수 —
                                                  //      멈추는 첫 프레임에 장애물을 보기도 전에 접수되지 않게)
        udArmed = true;                           //    통과해서 달리는 중이면 오답 잠금도 풀어줌(새 장애물은 새 기회)
      } else {                                    //    위/아래 + 장애물 앞에 멈춰 있다면
        if (d === udDirLast) udDirT += dt;        //    같은 방향이 이어지면 누적
        else { udDirLast = d; udDirT = 0; }       //    방향이 바뀌면 처음부터 다시 잼
        if (udArmed && udDirT >= UD_DIR_SEC) {    // ★ (오답 잠금이 없을 때) 0.3초 이어진 방향이면 접수
          const act = runnerAct(d);               //    달리기에 전달(맞으면 점프/숙이기 시작, 틀리면 갸우뚱)
          if (act) {                              //    판정이 실제로 접수됐다면(성공이든 오답이든)
            udDirT = 0;                           //    유지 시간은 다시 잼(접수 한 번당 0.3초씩)
            if (d > 0) runUpCount += 1;           //    위로 움직인 횟수 +1(정답·오답 모두 — 실제 운동량, 스펙 §5)
            else runDownCount += 1;               //    아래로 움직인 횟수 +1
            if (act.ok) runnerHintT = 0;          //    맞았으면 남아 있던 안내 지움(통과하는데 잔소리가 남지 않게)
            else {                                //    틀렸으면
              udArmed = false;                    //    ★ 오답 잠금 — 중립을 스치거나 방향을 바꾸면 다시 열림
              runnerHintT = 2.4;                  //    "앗! 반대예요~" 안내를 잠시 켬
            }
          }
        }
      }
      if (runnerHintT > 0) runnerHintT -= dt;     //    안내 남은 시간 줄이기
      if (isRunnerWon()) onRunnerWin();           //    골인 축하(폭죽 3초)가 끝났으면 완료 카드 열기(스펙 6단계)
    }
  } else if (currentStage === 9) {                //    또는 떠먹여주기(스테이지10, 마지막)라면 (★ 번호를 꼭 적어 둠)
    if (screen === "game" || screen === "clear") { //   완료 카드 뒤에서도 폭죽이 계속 움직이게 clear에서도 갱신
      updateFeeding(dtClock);                     //    다섯 동작 상태 머신 + 숟가락·폭죽 진행("실제 시간"으로 재야 정확해요)
    }
    if (screen === "game") {                      //    판정은 게임 화면에서만
      updateFeedingJudge(dtClock);                //    ★다섯 동작 판정(스펙 3~4단계)
      if (isFeedingWon()) onFeedingWin();         //    다섯 술 완주 + 축하(폭죽)가 끝났으면 완료 카드 열기(스펙 7단계)
    }
  } else if (currentStage === 8) {                //    또는 기침 볼링(스테이지9)이라면 (★ 번호를 꼭 적어 둠)
    updateBowling(dtClock);                       //    공 굴러가기·핀 쓰러지기·새 핀 세우기 진행(실제 시간으로 — 연습 화면에선 그냥 서 있음)
    // ★ 기침 판정 결과 받기(스펙 2단계) — 소리 재기·판정은 위 updateMicMeter가 이미 했고, 여기서는 화면 표시만 챙깁니다
    const cough = takeCough();                    //    이번 프레임에 기침이 인정됐나(없으면 null)
    const rej = takeReject();                     //    기침으로 안 센 소리가 있었나(둘 다 매 프레임 비워 둬야 낡은 결과가 안 남음)
    if (screen === "game") {                      //    표시는 게임 화면에서만(표지·완료 화면에서는 조용히 넘어감)
      if (cough) {                                //      인정됐다면
        const bst = getBowlingInfo();             //        지금 볼링 진행 상태(쉬는 중·클리어 중인지 — 스펙 6단계)
        const lv = coughLevel(cough.peak);        //        ★ 세기 등급 매기기(스펙 4단계 — 살살/보통/세게)
        if (!bst.victory) {                       //        ★클라우드 max_effort용 — 이 판에서 가장 센 기침(0~100점).
          gamePeakCough = Math.max(gamePeakCough, cough.peak); //  클리어 축하 중 기침은 게임 밖이라 안 셈(횟수도 안 세는 것과 같은 기준)
        }
        if (bst.victory) {                        //        ⓐ 클리어 축하 중 — 게임이 끝났으니 조용히 넘어감(횟수도 안 셈)
        } else if (bst.resting) {                 //        ⓑ ★ 프레임 사이 쉬는 시간(스펙 §5 임상 안전) — 공은 안 굴리고 안내만
          if (lv >= 3) coughLvN.hard += 1;        //          기침 자체는 실제 운동량이라 세기별 기록에는 넣음(러너의 오답 기록과 같은 원칙)
          else if (lv === 2) coughLvN.mid += 1;   //          보통 횟수 +1
          else coughLvN.soft += 1;                //          살살 횟수 +1
          coughPopT = 0;                          //          세기 칭찬 표시는 안 함(쉬라는 안내가 우선)
          rejectPopT = 1.5;                       //          "지금은 쉬는 시간" 안내를 잠깐 띄움
          rejectPopKind = "restframe";            //          (그리기에서 문구로 바뀜)
        } else {                                  //        ⓒ 평소(플레이 중·"준비되면 콜록!" 대기)라면
          if (lv >= 3) coughLvN.hard += 1;        //          세게 횟수 +1(이번 판 세기별 기록)
          else if (lv === 2) coughLvN.mid += 1;   //          보통 횟수 +1
          else coughLvN.soft += 1;                //          살살 횟수 +1
          coughPopT = 1.0;                        //          세기 표시를 1초 띄움(★디바운스 1초와 맞춤 — 더 길게 두면
                                                  //           그 사이에 생기는 "잠깐 쉬었다 해요" 안내가 영영 못 나옵니다, 검증 확정)
          coughPopInfo = { peak: cough.peak, dur: cough.dur, n: cough.n, lv: lv }; // 표시용 정보에 등급을 얹어 기억
          rejectPopT = 0;                         //          안내가 떠 있었으면 지움(칭찬이 우선)
          rollBall(lv);                           //          ★ 볼링공 굴리기!("준비되면 콜록!" 대기 중이면 이 공이 새 프레임의 첫 공)
        }
      }
      if (rej && (rej.reason === "rest" || coughPopT <= 0)) { // 안내를 띄울 상황이면
        const bst2 = getBowlingInfo();            //        지금 볼링 진행 상태(위 기침 분기와 별개로 거절만 온 프레임도 있어 새로 읽음)
        if (bst2.victory) {                       //        ⓐ 클리어 축하 중 — 게임이 끝났으니 거절 안내도 조용히 넘어감
        } else if (bst2.resting) {                //        ⓑ ★ 쉬는 시간 — "말소리 같아요"·"더 시원하게!" 같은 기침 유도 문구가
          rejectPopT = 1.5;                       //          "쉬어요" 안내와 모순되게 뜨던 것(검증 확정)을 전부
          rejectPopKind = "restframe";            //          "지금은 쉬는 시간" 안내로 통일(임상 안전 톤 유지 — 스펙 §5)
        } else {                                  //        ⓒ 평소라면 원래대로
          rejectPopT = 1.5;                       //          왜 안 셌는지 1.5초 안내(사용자 확정)
          rejectPopKind = rej.reason;             //          이유 종류 기억
          if (rej.reason === "rest") coughPopT = 0; //        ★"잠깐 쉬었다 해요"는 칭찬을 덮어씀 — 연달아 기침하지 말라는 안내라 바로 보여야 해요(스펙 §5 임상 안전)
        }
      }
    }
    if (!getBowlingInfo().celebrating) {          //    ★"스트라이크!"·"다 쓰러뜨렸어요!" 문구가 떠 있는 동안은 팝 시계를 멈춤
                                                  //      (검증 확정: 안 멈추면 축하 1.7초 사이에 생긴 "잠깐 쉬었다 다시 해요"(임상 안전 안내)가
                                                  //       화면 양보 중에 시계만 다 소진돼 영영 안 보였음 — 축하가 끝나면 이어서 보여줍니다)
      if (coughPopT > 0) coughPopT -= dtClock;    //    표시 남은 시간 줄이기(실제 시간으로)
      if (rejectPopT > 0) rejectPopT -= dtClock;  //    안내 남은 시간도 줄이기
    }
    if (screen === "game" && isBowlingWon()) onBowlingWin(); // 3프레임 클리어 + 축하(폭죽 3초)가 끝났으면 완료 카드 열기(스펙 6단계)
  }
  drawGame();                                     // ⑥ 오른쪽 게임 화면 그리기
  drawCamOverlay();                               // ⑥-2 왼쪽 카메라 화면 위 밧줄 그리기(줄다리기 게임 중에만)
  requestAnimationFrame(loop);                    // 다음 프레임 예약(계속 반복)
}

// ═══════════════════════════════════════════════
// ★ 스테이지10(떠먹여주기) 다섯 동작 판정 — 스펙 3~4단계 (2026-08-07)
//   다섯 동작을 "순서대로 하나씩"만 봅니다. 지금 차례가 아닌 동작은 아예 안 봐요(스펙 §5 "한 번에 한 동작").
//   판정 자체는 앞 스테이지에서 이미 검증된 것을 그대로 재사용합니다(스펙 §7).
// ═══════════════════════════════════════════════
const FEED_CHIN_PITCH = 10;   // 턱 당기기: 고개 각도가 기준보다 이만큼(도) 이상 변해야 인정
                              //   ★옛 데스크톱판은 12도였는데, 거긴 "삼키기"가 아니라 턱 당기기 자체가 목표라 크게 잡았어요.
                              //   여기서는 삼키면서 살짝 당기는 동작이라 조금 낮춥니다(테스트 후 튜닝 대상)
const FEED_CHIN_NOSE = 0.010; // 턱 당기기: 코끝이 화면에서 이만큼(영상 높이의 1%) 아래로 내려가야 "숙였다"로 봄
                              //   ★★이게 "아래로 숙일 때만 인정"(사용자 확정)을 지키는 장치입니다.
                              //   고개 각도(pitch)만 보면 부호가 기기마다 달라 위로 젖혀도 통과하는데, 코끝 높이는
                              //   방향이 항상 확실해요(숙이면 화면에서 아래로 = 값이 커짐). 둘 다 만족해야 인정합니다.
                              //   각도만 쓰면 "고개 젖히기"가 통과하고, 코끝만 쓰면 "몸을 앞으로 기울이기"가 통과합니다 —
                              //   둘을 같이 보면 "정말로 고개를 숙였을 때"만 걸립니다
let feedPitchSum = 0, feedPitchCnt = 0; // 이번 술의 평소 고개 각도를 모으는 합계·횟수
let feedNoseSum = 0, feedNoseCnt = 0;   // 이번 술의 평소 코끝 높이를 모으는 합계·횟수
let feedBasePitch = null;     // 이번 술의 기준 고개 각도(턱을 당기기 "전"에 확정)
let feedBaseNose = null;      // 이번 술의 기준 코끝 높이
let feedUsePitch = false;     // 이번 술의 턱 판정에 고개 각도를 쓸 것인가(술 시작 때 한 번 정함 — 아래 이유 참고)
let feedHoldT = 0;            // "숨 참기"를 이어서 유지한 시간(초)
let feedLastStep = -1;        // 지난 프레임의 동작 번호(동작이 바뀌는 순간을 알아채려고)
let feedPendingCough = false; // 전환 완충 중에 들어온 기침을 잠시 맡아 두는 자리(아래 이유 참고)
let feedFaceH = 0;            // 화면에 보이는 얼굴 높이(px) — 숟가락 크기를 얼굴에 맞추는 데 씀.
                              //   얼굴이 잠깐 안 보여도 마지막 값을 유지해야 숟가락 크기가 깜빡이지 않아요

function updateFeedingJudge(dt) {
  if (currentStage !== 9) return;                 // 떠먹여주기에서만
  if (screen !== "game") return;                  // 게임 화면에서만(표지·완료 화면에서는 판정 안 함)

  // ★소리 판정 결과는 "매 프레임" 비워 둬야 합니다 — 안 그러면 입 벌리기 하다 난 기침이 남아 있다가
  //   나중에 기침 차례가 왔을 때 저절로 통과해 버려요(스테이지9에서 확정된 방식)
  const cough = takeCough();                      // 이번 프레임에 기침이 인정됐나(없으면 null)
  takeReject();                                   // 안 셌던 소리 기록도 비움

  // 숟가락 크기용 얼굴 높이 — 조금씩 따라가게 해서 랜드마크 떨림에 숟가락이 커졌다 작아졌다 하지 않게
  const fh = faceHeightOnPanel();                 // 지금 얼굴 높이(안 보이면 0)
  if (fh > 0) feedFaceH = feedFaceH > 0 ? feedFaceH + (fh - feedFaceH) * 0.15 : fh; // 처음엔 그 값, 그 뒤엔 서서히

  const info = getFeedingInfo();                  // 지금 몇 번째 동작인가
  const micInfo = getMicInfo();                   // 마이크 상태(기침 차례에 안내를 띄우려고)
  setFeedingMic(micInfo.ready, micInfo.denied);   // ★막혀 있으면 화면이 이유를 알려 줍니다(안 그러면 기침 차례에서 영영 멈춘 채 이유를 모름)
  if (info.victory) return;                       // 다 먹었으면 더 볼 것 없음

  // ── 동작이 바뀌는 순간에 챙길 것들 ──
  if (info.stepIdx !== feedLastStep) {
    feedLastStep = info.stepIdx;                  // 지금 동작을 기억하고
    feedHoldT = 0;                                // 유지 시간은 새 동작에서 다시 0부터
    if (info.stepIdx !== 4) feedPendingCough = false; // 기침 차례가 아니면 맡아 둔 기침은 버림(엉뚱한 때 쓰이지 않게)
    if (info.stepIdx === 2) {                     // ★"숨 참기" 차례 = 여기서부터 평소 자세를 잽니다(아래 이유 참고)
      feedPitchSum = 0; feedPitchCnt = 0;
      feedNoseSum = 0; feedNoseCnt = 0;
      feedBasePitch = null; feedBaseNose = null;
    }
    if (info.stepIdx === 3) {                     // ★턱 당기기 차례가 왔으면, 그때까지 모은 값으로 기준을 확정
      if (feedPitchCnt > 0) feedBasePitch = feedPitchSum / feedPitchCnt;
      if (feedNoseCnt > 0) feedBaseNose = feedNoseSum / feedNoseCnt;
      // ★판정 방식도 여기서 한 번만 정합니다 — 매 프레임 정하면, 고개 각도가 간헐적으로 안 오는 프레임마다
      //   "코끝만 보는" 느슨한 방식으로 잠깐씩 바뀌어 10도 조건이 통째로 새 나갑니다(검증 확정)
      feedUsePitch = feedPitchCnt > 0;            // 각도를 충분히 받았으면 각도+코끝, 아니면 코끝만
    }
  }

  // ── ★평소 자세 모으기 — "숨 참기"(3번째 동작) 동안의 평균을 기준으로 씁니다 ──
  //   ★기준을 잡는 시점이 이 판정의 전부입니다:
  //     ⓐ 턱을 당기라고 한 "그 순간"에 잡으면, 이미 숙이고 있던 분은 그 자세가 기준이 돼 영영 인정이 안 됩니다
  //        (옛 3D판에서 실제로 났던 버그 — HANDOFF.md에 기록됨)
  //     ⓑ 반대로 첫 동작부터 전부 평균 내면, 앞 동작에서 오래 걸린 분은 옛 자세가 기준을 끌어당깁니다
  //        (기준선이 화면 높이의 1%뿐이라 이 정도 치우침도 오판정이 됩니다 — 검증 지적)
  //   그래서 "턱 당기기 바로 앞 동작"인 숨 참기 동안만 잽니다 — 가장 가깝고, 그때 고개는 반드시 편한 자세예요
  if (info.stepIdx === 2 && face.visible) {
    if (face.hasPitch) { feedPitchSum += face.pitch; feedPitchCnt += 1; } // 고개 각도(못 받는 기기도 있어서 따로 셈)
    feedNoseSum += face.nose.y; feedNoseCnt += 1;                          // 코끝 높이
  }

  if (info.resting) { feedHoldT = 0; return; }    // 술 사이 쉬는 중에는 판정하지 않음
  if (info.locked) {                              // 방금 해내서 잠깐 쉬는 중이면(스펙 §2 전환 완충)
    feedHoldT = 0;                                // 안내를 띄운 시간은 완충이 풀린 뒤부터 셈
    // ★그 사이에 한 기침은 버리지 않고 맡아 둡니다 — "꿀꺽" 직후 바로 콜록! 하는 게 가장 자연스러운 순서인데,
    //   버리면 마이크 디바운스(1초)까지 겹쳐 최대 2초 동안 아무리 기침해도 안 먹히는 구간이 생깁니다(검증 확정)
    if (info.stepIdx === 4 && cough) feedPendingCough = true;
    return;                                       // 판정은 완충이 풀린 뒤에
  }

  const jaw = face.blend.jawOpen || 0;            // 지금 입을 얼마나 벌리고 있나(0~1)

  if (info.stepIdx === 4) {                       // ── ⑤ 기침 — 스테이지9의 마이크 판정 그대로 ──
    // ★이 동작만 얼굴을 안 봅니다 — 기침은 소리로 판정하고, 어르신은 입을 손으로 가리고 기침하도록 배웁니다.
    //   얼굴이 안 보인다고 막으면 "제대로 한 기침"이 통째로 버려져요(검증 확정)
    if (cough || feedPendingCough) {              // 지금 기침했거나, 완충 중에 맡아 둔 기침이 있으면
      feedPendingCough = false;                   //   맡아 둔 건 비우고
      feedingStepDone();                          //   한 술 완료!
    }
    return;                                       // 아래 얼굴 판정은 건너뜀
  }

  if (!face.visible) return;                      // 나머지 네 동작은 얼굴이 보여야 판정(다른 스테이지와 같은 원칙)

  if (info.stepIdx === 0) {                       // ── ① 입 벌리기 — 스테이지1 계단과 같은 기준 ──
    if (jaw >= OPEN_THR) feedingStepDone();       //    크게 아~ 벌리면 한 술 받기 성공
  } else if (info.stepIdx === 1) {                // ── ② 입 다물기 — 다시 다물면 인정 ──
    if (jaw <= CLOSE_THR) feedingStepDone();      //    ①에서 벌린 뒤라야 여기 오므로 "벌렸다 다물기"가 보장됩니다
  } else if (info.stepIdx === 2) {                // ── ③ 숨 참기 — ★세지 않고 안내만 한 뒤 바로 넘어감(사용자 확정 2026-08-07 변경) ──
    //   예전엔 "입 다문 채 2초 유지"를 쟀는데, 2초를 세는 동안 숨 참기와 삼키기가 끊겨 타이밍이 어색했습니다.
    //   ★성문 위 삼킴법은 "숨을 참은 그 상태로 삼키는" 기법이라, 사이에 기다림이 끼면 오히려 기법이 끊깁니다.
    //   그래서 입 모양을 따지지 않고 "숨을 참으세요!"를 잠깐 보여준 뒤 곧바로 ④ 턱 당겨 꿀꺽으로 넘깁니다
    feedHoldT += dt;                              //    안내를 띄운 시간 누적
    if (feedHoldT >= FEED_HOLD_SHOW_SEC) feedingStepDone(); // 안내를 읽을 만큼 지나면 바로 다음 동작으로
  } else if (info.stepIdx === 3) {                // ── ④ 턱 당겨 꿀꺽 — ★아래로 숙일 때만 인정(사용자 확정) ──
    if (feedBaseNose === null) return;            //    기준을 못 쟀으면(얼굴이 계속 안 보였던 경우) 이번 프레임은 건너뜀
    const dNose = face.nose.y - feedBaseNose;     //    코끝이 기준보다 얼마나 내려갔나(+면 아래로 = 숙임)
    let down;                                     //    정말로 고개를 숙였는가
    if (feedUsePitch) {                           //    이번 술은 각도까지 보기로 정했으면
      if (!face.hasPitch) return;                 //      각도가 안 온 프레임은 그냥 건너뜀(느슨한 방식으로 몰래 바뀌지 않게)
      const dPitch = Math.abs(face.pitch - feedBasePitch); // 각도가 얼마나 변했나(부호는 기기마다 달라 크기만 봄)
      down = dPitch >= FEED_CHIN_PITCH && dNose >= FEED_CHIN_NOSE; // 충분히 돌렸고 + 그 방향이 아래쪽일 때만
      // ★클라우드 max_effort용 — 이 판에서 턱을 가장 많이 당긴 각도(도). chin tuck 수행 능력 자체라 임상 지표가 됩니다.
      //   ⚠"아래로 숙였을 때(dNose가 +)"만 셉니다 — 고개를 젖힌 각도까지 세면 정반대 자세가 능력으로 기록됩니다
      if (dNose >= FEED_CHIN_NOSE) gamePeakTuck = Math.max(gamePeakTuck, dPitch);
    } else {                                      //    각도를 못 받는 기기면 = 코끝 높이만으로(대신 더 엄격하게)
      down = dNose >= FEED_CHIN_NOSE * 2.5;       //      옛 3D판이 코끝만으로 판정할 때 쓰던 정도의 기준
      // (각도를 못 받는 기기에서는 gamePeakTuck을 안 채웁니다 — 코끝 높이는 "도(度)"가 아니라 단위가 달라서
      //  같은 칸에 섞으면 그래프가 뒤죽박죽이 됩니다. 그런 기기는 max_effort가 null로 남습니다)
    }
    if (down) feedingStepDone();                  //    숙였으면 꿀꺽 성공!
  }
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
    gamePeakJaw = Math.max(gamePeakJaw, peak);    //   → ★이 판에서 가장 크게 벌린 값(클라우드 max_effort = "그날의 능력")
                                                  //     연습 값을 베끼지 않고 게임 중 실제로 낸 최대치를 씁니다(사용자 확정 2026-08-08)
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

// ── 골인 깃발 도착! 완료 카드 열기(폭죽은 카드 뒤에서 계속 터짐 — 스펙 6단계) ──
function onRunnerWin() {
  clearMsg.textContent = "골인 깃발에 도착했어요!"; // 완료 카드의 축하 문구(스테이지8용)
  clearStats.textContent =                        // 이번 판 기록 채우기(재활량 데이터 — 혀 상하 운동량)
    "혀 위아래 운동 " + (runUpCount + runDownCount) + "회 (위 " + runUpCount + " · 아래 " + runDownCount + ")";
  const tot = addRecord({ ups: runUpCount, downs: runDownCount }); // 이번 판을 누적에 더하고 누적값 받기("s7" 칸)
                                                  //   (위/아래를 따로 쌓아 두면 나중에 상하 비대칭을 살펴볼 수 있음 — 스펙 §5)
  clearTotal.textContent =                        // 지금까지 쌓인 운동량 한 줄 더
    "지금까지 " + tot.plays + "판 · 혀 위아래 " + ((tot.ups || 0) + (tot.downs || 0)) + "회";
  clearPanel.hidden = false;                      // 완료 카드 보여주기
  stage8Badge.hidden = false;                     // 카드 맵의 8번 카드에 "✅ 완료!" 배지 달기
  screen = "clear";                               // 완료 화면 상태로(이 함수가 다시 불리지 않게)
}

// ── 기침 볼링 클리어! 완료 카드 열기(폭죽은 카드 뒤에서 계속 움직임 — 스펙 6단계) ──
function onBowlingWin() {
  const total = coughLvN.soft + coughLvN.mid + coughLvN.hard; // 이번 판 기침 총 횟수(세기별 합)
  const rec = getBowlingRecord();                 // 스트라이크 횟수 받아 오기(bowling.js)
  clearMsg.textContent = "볼링 3프레임을 모두 클리어했어요!"; // 완료 카드의 축하 문구(스테이지9용)
  clearStats.textContent =                        // 이번 판 기록 — 기침 세기 분포는 임상적으로 의미 있는 추이 데이터(스펙 §5)
    "기침 " + total + "번 (살살 " + coughLvN.soft + " · 보통 " + coughLvN.mid + " · 세게 " + coughLvN.hard + ")"
    + (rec.strikes > 0 ? " · 스트라이크 " + rec.strikes + "번" : ""); // 스트라이크가 있으면 자랑 한 줄 더
  const tot = addRecord(                          // 이번 판을 누적에 더하고 누적값 받기("s8" 칸)
    { coughs: total, soft: coughLvN.soft, mid: coughLvN.mid, hard: coughLvN.hard, strikes: rec.strikes });
  clearTotal.textContent =                        // 지금까지 쌓인 운동량 한 줄 더
    "지금까지 " + tot.plays + "판 · 기침 " + tot.coughs + "번";
  clearPanel.hidden = false;                      // 완료 카드 보여주기
  stage9Badge.hidden = false;                     // 카드 맵의 9번 카드에 "✅ 완료!" 배지 달기
  screen = "clear";                               // 완료 화면 상태로(이 함수가 다시 불리지 않게)
}

// ── ★떠먹여주기 클리어! 완료 카드 열기 (스펙 7단계 — 폭죽·빈 그릇은 카드 뒤에서 계속 보임) ──
function onFeedingWin() {
  const rec = getFeedingRecord();                 // 이번 판 기록(먹은 술 수·걸린 시간)
  const mm = Math.floor(rec.seconds / 60);        // 분
  const ss = rec.seconds % 60;                    // 초
  const timeText = mm > 0 ? mm + "분 " + ss + "초" : ss + "초"; // 1분이 안 되면 초만
  clearMsg.textContent = "맛있게 다 드셨어요!";    // 완료 카드의 축하 문구(스테이지10용 — 스펙 §1 문구 그대로)
  clearStats.textContent =                        // 이번 판 기록(스펙 §5 "완주 횟수·소요 시간")
    "다섯 술 완주 · 걸린 시간 " + timeText;
  const tot = addRecord({ spoons: rec.spoons, seconds: rec.seconds }); // 누적에 더하기("s9" 칸 — 판 수는 addRecord가 알아서 셈)
  clearTotal.textContent =                        // 지금까지 쌓인 운동량 한 줄 더
    "지금까지 " + tot.plays + "판 · 삼킴 연습 " + (tot.spoons || 0) + "번";
  // ★스펙 §5 "피날레 안내 카드 생략 금지" — 이 게임의 목적(임상 의미 전달) 그 자체입니다
  //   ⚠문구를 늘리지 말 것: 카드가 길어지면 낮은 창에서 버튼이 화면 밖으로 나갑니다(검증 확정)
  clearTip.innerHTML =
    "방금 하신 순서는 실제 <b>안전한 삼킴법(성문 위 삼킴법)</b>이에요.<br>"
    + "식사 때도 이 순서를 기억해 보세요!";
  clearTip.hidden = false;                        // 상자 보이기(다른 스테이지에서는 startRun이 숨김)
  clearPanel.hidden = false;                      // 완료 카드 보여주기(★다른 스테이지와 똑같이 화면 한가운데 — 사용자 확인 2026-08-07)
  stage10Badge.hidden = false;                    // 카드 맵의 10번 카드에 "✅ 완료!" 배지 달기
  screen = "clear";                               // 완료 화면 상태로(이 함수가 다시 불리지 않게)
}

// ── "다시 하기" 버튼: 처음부터 다시 한 판(연습은 다시 안 함, 기준값 그대로) ──
retryBtn.addEventListener("click", () => {
  clearPanel.hidden = true;                       // 완료 카드 숨기기
  clearPanel.classList.remove("album-low");       // 카드 위치를 원래(가운데)로 — 미소 사진관 엔딩에서만 아래로 내려가 있음
  startRun();                                     // 계단·기록 초기화하고 바로 게임
});

// ── ★ 화면을 떠나기 전에, 이미 끝낸 판의 기록을 놓치지 않게 마무리해 주기(다듬기 — 검증 확정) ──
// 골인·완주 축하는 3초 동안 이어지는데, 그 사이에 "카드 고르기로"를 누르면 완료 카드가 뜨기 전이라
// 기록(addRecord)이 실행되지 않아 이번 판 운동량이 통째로 사라졌습니다. 나가기 직전에 한 번 챙깁니다.
function finishIfWon() {
  if (screen !== "game") return;                  // 게임 중(=축하 연출 중)일 때만 볼 일이 있음
  if (currentStage === 9 && isFeedingDone()) {    // 떠먹여주기: 다섯 술을 다 먹고 축하(폭죽) 중이었다면(스펙 7단계)
    onFeedingWin();                               // 기록·배지를 남기고(완료 카드는 곧바로 숨겨짐)
  } else if (currentStage === 8 && isBowlingDone()) { // 기침 볼링: 3프레임을 다 마치고 축하 중이었다면(스펙 6단계)
    onBowlingWin();                               // 기록·배지를 남기고(완료 카드는 곧바로 숨겨짐)
  } else if (currentStage === 7 && isRunnerDone()) { // 러너: 깃발에 도착해 축하 중이었다면
    onRunnerWin();                                // 기록·배지를 남기고(완료 카드는 곧바로 숨겨짐)
  } else if (currentStage === 6 && isFruitDone()) { // 과일 분류: 다 나누고 축하 중이었다면
    onFruitWin();                                 // 같은 이유로 기록 남기기
  } else if (currentStage === 5 && getMode() === "victory") { // 아이스크림: 두 개를 다 먹고 축하(폭죽) 중이었다면
    onIcecreamWin();                              // ★ isAllEaten()이 아니라 "victory"로 확인해야 함(검증 확정: isAllEaten은
                                                  //   "지금 콘을 다 먹었나"라서 첫 콘 축하 3초에도 참 → 절반만 하고 2개 완주로 기록될 뻔했음)
  } else if (currentStage === 2 && getHeartMode() === "victory") { // 뽀뽀 하트: 하트 3개를 다 그리고 축하 중이었다면
    onHeartWin();                                 // 같은 이유로 기록 남기기(검증 확정: 이 스테이지도 왼쪽 위 나가기 버튼이 있어 같은 유실이 있었음)
  } else if (currentStage === 4 && (smileMode === "done" || smileMode === "album")) { // 미소 사진관: 5장을 다 찍고 마무리 인사·앨범 감상 중이었다면
    onSmileWin();                                 // 같은 이유로 기록 남기기(★유실 창이 인사 2초+앨범 6초 = 8초로 가장 길었음 — 재검증에서 발견)
  }
}

// ── ★ 지금 이 판에서 여기까지 한 운동량 모으기 (다듬기 A — 2026-08-08) ──
// 항목 이름은 완료 카드(onOO Win)가 쓰는 이름과 똑같이 맞춰 뒀습니다 — 그래야 같은 칸에 이어서 쌓입니다.
//   sum    = 계속 더해 갈 값들 / best = 가장 큰 값만 남길 값들(미소 강도처럼 더하면 안 되는 것)
//   amount = "이 판에서 실제로 한 운동"의 대표 숫자 — 0이면 아무것도 안 한 것이라 저장하지 않습니다
function getRunProgress() {
  if (currentStage === 0) {                       // 계단: 입 벌리기
    return { sum: { reps: repCount, big: bigCount }, amount: repCount };
  } else if (currentStage === 1) {                // 줄다리기: 꽉 다물기
    const rec = getTugRecord();                   //   (성공한 세트 수 + 총 버티기 시간 — 지금 세트의 버티는 중인 시간은 아직 안 셈)
    return { sum: { sets: rec.sets, hold: rec.totalHold }, amount: rec.sets };
  } else if (currentStage === 2) {                // 뽀뽀 하트: 입술 오므리기
    const rec = getHeartRecord();                 //   (완성한 하트 수 + 총 그린 시간)
    return { sum: { hearts: rec.hearts, time: rec.totalTime }, amount: rec.hearts };
  } else if (currentStage === 3) {                // 복어 로켓: 볼 부풀리기
    const rec = getPufferRecord();                //   (발사 횟수 + 총 모은 시간)
    return { sum: { launches: rec.launches, hold: rec.totalHold }, amount: rec.launches };
  } else if (currentStage === 4) {                // 미소 사진관: 미소 사진
    return { sum: { photos: snapCount }, best: { peak: gamePeakSmile }, amount: snapCount };
  } else if (currentStage === 5) {                // 아이스크림 핥기: 혀 내밀기
    const rec = getIceRecord();                   //   (다 먹은 개수 + 총 먹은 입 수)
    return { sum: { reps: tongueReps, cones: rec.cones, bites: rec.bites }, amount: tongueReps };
  } else if (currentStage === 6) {                // 과일 분류: 혀 좌우
    const st = getFruitStats();                   //   (나눈 과일 수 + 좌·우 인정 횟수)
    return { sum: { fruits: st.sorted, left: lrLeftDone, right: lrRightDone }, amount: lrLeftDone + lrRightDone };
  } else if (currentStage === 7) {                // 러너: 혀 위아래
    return { sum: { ups: runUpCount, downs: runDownCount }, amount: runUpCount + runDownCount };
  } else if (currentStage === 8) {                // 기침 볼링: 기침
    const total = coughLvN.soft + coughLvN.mid + coughLvN.hard; // 이번 판 기침 총 횟수(세기별 합)
    return {
      sum: { coughs: total, soft: coughLvN.soft, mid: coughLvN.mid, hard: coughLvN.hard, strikes: getBowlingRecord().strikes },
      amount: total,
    };
  } else if (currentStage === 9) {                // 떠먹여주기: 안전한 삼킴
    const rec = getFeedingRecord();               //   (다 먹은 술 수 + 걸린 시간)
    return { sum: { spoons: rec.spoons, seconds: rec.seconds }, amount: rec.spoons };
  }
  return null;                                    // 여기 올 일은 없지만(스테이지는 0~9뿐) 안전하게 비워 둠
}

// ── ★ 도중에 나갈 때, 그때까지 한 운동을 기록에 남기기 (다듬기 A — 2026-08-08) ──
// 예전에는 한 판을 끝까지 마쳐야만 기록이 남아서, 5술 중 3술을 하고 나가면 그 운동이 0으로 사라졌습니다.
// 사용자 확정: 운동량은 그대로 쌓되 "지금까지 N판"의 N(완주 판 수)은 올리지 않습니다.
function savePartialRun() {
  if (screen !== "game" && screen !== "arriving") return; // 게임 중일 때만 — 표지·연습·완료 화면에는 남길 것이 없음
  if (runRecorded) return;                        // 이미 이번 판을 기록했으면(완주했거나 finishIfWon이 챙겼으면) 또 쌓지 않음
  const p = getRunProgress();                     // 여기까지 한 운동량 모으기
  if (!p || p.amount <= 0) return;                // 한 게 없으면 저장 안 함(0짜리 빈 기록만 늘어나므로)
  // ★계단은 달에 도착하면 "arriving"(축하 연출 2.5초) 상태로 지내는데, 그 사이에 새로고침하면 이미 다 한 판입니다.
  //   이때만은 "도중에 나감"이 아니라 완주로 세어 줍니다(다른 스테이지의 축하 중 이탈은 finishIfWon이 이미 완주로 챙깁니다).
  addRecord(p.sum, p.best, screen !== "arriving"); // 세 번째 값 true = "도중에 나감" → 운동량만 쌓고 완주 판 수는 그대로
}

// ── ★ 새로고침(F5)·탭 닫기·주소 이동으로 나갈 때도 그때까지 한 운동 챙기기 (다듬기 A) ──
// pagehide = 이 페이지가 정말로 사라지기 직전에 브라우저가 한 번 불러 주는 신호입니다(저장은 즉시 써지므로 여기서도 안전).
// ⚠ visibilitychange(탭 바꾸기)는 일부러 쓰지 않았습니다 — 잠깐 다른 탭을 봤을 뿐인데 판이 끝난 걸로 기록돼 버립니다.
window.addEventListener("pagehide", (e) => {
  if (e.persisted) return;                        // 브라우저가 페이지를 잠깐 재워 두는 경우(뒤로 가기로 되돌아올 수 있음) — 판이 아직 안 끝났으니 그대로 둠
  finishIfWon();                                  // ★축하 연출(3초, 미소 사진관은 8초) 도중이었다면 "완주"로 먼저 남김 — 이게 없으면 다 끝낸 판이
                                                  //   "도중에 그만둠"으로 기록됐습니다(나가기 버튼과 결과가 달랐음 — 검증 확정 2026-08-08)
  savePartialRun();                               // 아직 게임 도중이었다면 그때까지 한 운동량 저장(위에서 기록했으면 스스로 빠집니다)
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
  finishIfWon();                                  // ★ 축하 연출 도중이었다면 이번 판 기록을 먼저 남김(안 그러면 유실 — 검증 확정)
  savePartialRun();                               // ★ 아직 게임 도중이었다면 그때까지 한 운동량이라도 남김(다듬기 A — 완주 판 수는 안 올림)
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

// ── 지금 화면에 보이는 얼굴 높이(이마~턱, px) — 떠먹여주기에서 숟가락 크기를 얼굴에 맞추는 데 씀 ──
// ★화면 크기로 정하면 안 됩니다: 얼굴은 웹캠 확대 배율을 따라 커지는데 숟가락만 상한에 걸려
//   큰 모니터에서 입의 절반만 해졌습니다(검증 확정). 얼굴을 직접 재면 카메라에 가까이 와도 알아서 맞아요.
function faceHeightOnPanel() {
  if (!face.visible || !face.lm) return 0;        // 얼굴이 안 보이면 잴 수 없음(0 = 모름)
  const top = pointOnPanel(face.lm[10].x, face.lm[10].y);  // 이마 꼭대기(10번 점)
  const bottom = pointOnPanel(face.lm[152].x, face.lm[152].y); // 턱 끝(152번 점)
  return Math.hypot(bottom.x - top.x, bottom.y - top.y);  // 두 점 사이 거리 = 화면에서의 얼굴 높이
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

// ── [스테이지9] 마이크 소리 크기 재기 + 값 상자 갱신 (스펙 1단계 = 소리부터 눈으로 확인) ──
// dt = 지난 프레임 이후 흐른 실제 시간(초) — "가장 컸던 소리"를 잠깐 붙잡아 두는 데 씀
function updateMicMeter(dt) {
  if (currentStage !== 8 && currentStage !== 9) return; // 소리를 쓰는 두 게임에서만(기침 볼링·떠먹여주기)
  updateMic(dt);                                  // ★ 이번 프레임의 소리 크기 재기(mic.js — 마이크가 준비 전이면 알아서 그냥 넘어감)
  if (currentStage !== 8) return;                 // ★아래 값 상자는 기침 볼링에만 있음(떠먹여주기는 카메라 전체 화면이라 상자를 안 씁니다)
  const info = getMicInfo();                      // 잰 결과 읽어 오기

  const lv = Math.round(info.level);              // 지금 소리 크기(0~100 — 소수점은 어지러워서 반올림)
  micValueEl.textContent = lv;                    // 큰 숫자로 표시
  micFillEl.style.width = info.level + "%";       // 막대를 그만큼 채우기
  micFillEl.style.background = info.level >= 70   // 색으로도 크기를 알 수 있게(소리가 클수록 진하게 — 아직 "판정"은 아니고 보기 편하라고)
    ? "#ff7043"                                   //   아주 큼 = 주황
    : info.level >= 40 ? "#ffd54f"                //   보통 = 노랑
    : "#4caf50";                                  //   작음 = 초록
  micPeakEl.style.left = "calc(" + Math.min(info.peak, 99) + "% - 2px)"; // 흰 눈금을 "가장 컸던 소리" 자리에(오른쪽 끝에서 잘리지 않게 99%까지)

  if (!info.ready) {                              // 마이크가 아직 준비 안 됐으면 이유를 알려 줌
    micMsgEl.textContent = info.denied            // 왜 안 되는지에 따라 안내가 달라요
      ? "⚠ 마이크가 막혀 있어요(주소창 🎤에서 허용)"
      : info.failed ? "⚠ 마이크를 찾을 수 없어요"
      : info.loading ? "마이크 준비 중…"
      : "마이크 준비 전";
  } else {                                        // 정상 동작 중이면 참고 숫자 표시(기침 횟수 = 이 게임의 재활량)
    micMsgEl.textContent = "기침 " + info.coughs + "번 · 최대 " + Math.round(info.peak) + " · 원본 " + info.rms.toFixed(3);
                                                  // ★문구를 짧게 유지 — 이 줄은 한 줄로만 쓰게 돼 있어서(nowrap) 길면 좁은 창에서 상자 밖으로 삐져나옴(검증 확정)
  }
}

// ── [스테이지8] 혀 위아래 값 상자 갱신 (스펙 1단계 = 판정부터 눈으로 확인) ──
function updateUDMeter() {
  if (currentStage !== 7) return;                 // 러너에서만 갱신(다른 게임에서는 상자가 숨겨져 있음)
  const info = getUDInfo();                       // 모델 상태·마지막 판정 읽기(updown.js)
  udJawEl.textContent = (face.blend.jawOpen || 0).toFixed(2); // 입 벌림 값(참고용)
  udConfEl.textContent = Math.round(info.conf * 100); // 모델 확신도(%)
  udCropEl.textContent = info.cropPx;             // 크롭 원본 크기(px — 작으면 흐려서 인식이 어려움)

  const d = udDir();                              // 최종 판정(+1 위 / 0 중립 / −1 아래)
  udStateEl.textContent = d > 0 ? "👆 위" : d < 0 ? "👇 아래" : "중립"; // 큰 글자로 표시

  if (!info.ready) {                              // 모델이 아직 준비 안 됐으면(★ready를 먼저 봄 — 재시도로 성공한 뒤 옛 실패 표시가 남지 않게, 검증 확정)
    udMsgEl.textContent = info.failed             // 실패 상태냐에 따라
      ? "⚠ 모델을 못 불러왔어요(인터넷 확인)"      // 실패면 원인 안내
      : "모델 준비 중… (약 9MB)";                  // 아니면 기다려 달라는 안내
  } else if (!face.visible) {                     // 모델은 됐는데 얼굴이 안 보이면
    udMsgEl.textContent = "얼굴을 찾는 중…";       // 다음 할 일 안내
  } else {                                        // 정상 동작 중이면
    udMsgEl.textContent = "모델: " + info.cls + " " + Math.round(info.conf * 100) + "%"; // 모델 원문(진단 참고 — 다수결 전 값)
  }
}

// ── [스테이지6] 연습: "혀를 내밀었다 넣기" 한 번 = 연습 1회 ──
// 다른 게임과 달리 개인 기준값을 재지 않습니다(혀 비율·입 벌림 기준이 고정값이라서).
// 대신 게임 전에 동작을 익히고, 인식이 잘 되는지 확인하는 시간이에요.
// ── [스테이지8 5단계] 러너 연습(워밍업): "위로 3번 → 아래로 3번"으로 모델 판정이 잘 되는지 확인 ──
// 한 번 셀 때마다 가운데를 "스치기만 하면" 다음 횟수가 열림(0.5초 대기 없음 — 2026-08-05 완화, 게임과 같은 규칙).
// 반대 방향은 세지 않고 조용히 넘어감(연습이니 나무람 없음).
// dt = 지난 프레임에서 흐른 실제 시간(초) — "혀를 계속 대고 있는" 시간을 재는 데 씀
function updateUDPractice(dt) {
  if (screen !== "practice" || currentStage !== 7) return; // 러너 연습 화면에서만 동작
  if (udReady) return;                            // 이미 다 마쳤으면 더 세지 않음(완료 문구·버튼 상태 유지)
  const info = getUDInfo();                       // 모델 상태 읽기(준비 여부·크롭 크기)

  // ① 상태 안내(모델 준비 중 / 입 다묾 / 카메라 멂) — 걷힐 때는 진행 문구로 되돌림(옛 안내가 화면에 남지 않게)
  const jawOk = (face.blend.jawOpen || 0) >= UD_JAW_MIN; // ★ 입을 충분히 벌렸는가 — 다문 채 나온 판정은 안 셈(오작동 방지)
  if (face.visible && jawOk && info.cropPx > 0) { // 입을 벌린 상태에서만 카메라 거리를 판단(다문 입은 크롭이 원래 작음)
    if (!udPracFar && info.cropPx < 128) udPracFar = true;       // 들어올 때 기준 = 128px 미만(스펙 §2)
    else if (udPracFar && info.cropPx >= 140) udPracFar = false; // 나갈 때 기준 = 140px 이상(★이중 기준 — 경계 거리에서
  }                                               //   문구가 프레임마다 깜빡이지 않게. 다른 감지들과 같은 떨림 방지 방식)
  let notice = "";                                // 이번 프레임의 상태 안내 종류
  if (!info.ready) notice = "load";               // 모델(약 8.9MB)이 아직 준비 전
  else if (face.visible && !jawOk) notice = "jaw"; // ★ 입을 다물고 있음 — 벌려야 판정이 시작됨(사용자 지적 반영)
  else if (face.visible && udPracFar) notice = "far"; // 카메라가 멀어 입이 작게 잡힘(위 이중 기준의 결과)
  if (notice === "load") {                        // 모델 준비 전이면
    practiceMsg.textContent = info.failed         // 실패했는지에 따라
      ? "⚠ 혀 모델을 못 불러왔어요 (인터넷 확인 후 F5)" // 실패 안내
      : "혀 인식 모델을 준비하는 중… 잠시만요";          // 준비 중 안내
  } else if (notice === "jaw") {                  // 입을 다물고 있으면
    practiceMsg.textContent = "입을 아~ 벌린 채 해주세요"; // 벌리라는 안내(벌려야 혀를 볼 수 있어요)
  } else if (notice === "far") {                  // 카메라가 멀면
    practiceMsg.textContent = "📷 카메라에 조금 더 가까이 와주세요"; // 거리 안내
  } else if (udPracNotice !== "") {               // 방금까지 상태 안내를 띄우고 있었는데 이제 정상이 됐다면
    practiceMsg.textContent = udPhase === "up"    // 지금 부에 맞는 진행 문구로 복귀
      ? "혀를 위로 " + (UD_PRAC_REPS - udUpDone) + "번 남았어요!"
      : "아래로 " + (UD_PRAC_REPS - udDownDone) + "번 남았어요!";
  }
  udPracNotice = notice;                          // 이번 상태를 기억(다음 프레임의 복귀 판단용)
  if (notice === "load") return;                  // 모델이 준비되면 다음 프레임부터 이어감

  const d = udDir();                              // 지금 혀 판정(+1 위 / 0 중립 / −1 아래 — 7회 중 5표를 통과한 값)
  // ★ 판정 규칙(2026-08-05 게임과 통일해 완화): "같은 방향 0.3초 유지"면 인정. 1회 인정마다 잠그고,
  //   혀가 가운데를 한 번 스치면(0.5초 기다림 없이) 다음 횟수가 바로 열립니다 — "위→가운데→위" 왕복은
  //   그대로 지키면서(한 번 길게 대고 있는 걸 여러 번으로 안 셈), "가운데 0.5초 연속" 대기만 없앰.
  //   (사용자 발견: 값 상자에는 "아래"가 뜨는데 연습 횟수가 계속 안 세지던 원인이 바로 이 0.5초 대기였음 —
  //    게임은 완화돼서 잘 되고 연습만 옛 규칙이 남아 있었음)
  if (!(face.visible && jawOk)) {                 // 잴 수 없는 상태(얼굴 없음·입 다묾)라면
    udDirT = 0; udDirLast = 0;                    // "방향 이어짐"이 끊김
    udPracHoldT = 0;                              // "계속 대고 있음" 시간도 처음부터(그 상태 안내는 위 notice가 담당)
    return;
  }
  if (d === 0) {                                  // 가운데라면
    udDirT = 0; udDirLast = 0;                    // 방향 지속은 끊김
    udPracHoldT = 0;                              // 대고 있는 상태도 끝남
    udArmed = true;                               // ★ 가운데를 스치기만 해도 다음 횟수가 즉시 열림(기다림 없음)
    return;
  }
  if (d === udDirLast) udDirT += dt;              // 같은 방향이 이어지면 누적
  else { udDirLast = d; udDirT = 0; }             // 방향이 바뀌면 처음부터 다시 잼
  if (!udArmed) {                                 // 방금 1회를 인정받고 아직 가운데를 안 거쳤는데 계속 대고 있다면
    udPracHoldT += dt;                            // 대고 있는 시간 누적
    if (udPracHoldT > 1.5 && notice === "") {     // ★ 1.5초 넘게 대고 있으면(검증 확정: 이 안내가 없으면
      practiceMsg.textContent = udPhase === "up"  //   "위로 N번 더!"만 보여 왜 안 세지는지 알 수 없었음)
        ? "좋아요! 혀를 가운데로 되돌렸다가, 다시 위로 콕!"
        : "좋아요! 혀를 가운데로 되돌렸다가, 다시 아래로 쭉!";
    }
    return;
  }
  const need = udPhase === "up" ? 1 : -1;         // 지금 부(위로/아래로)에서 기다리는 방향
  if (d === need && udDirT >= UD_DIR_SEC) {       // ★ 기다리던 방향이 0.3초 이어졌다면
    udArmed = false;                              // 잠금 — 가운데를 한 번 스쳐야 다음 횟수(왕복 운동 유지)
    udDirT = 0; udDirLast = 0;                    // 지속 시간들 처음부터
    udPracHoldT = 0;                              // (칭찬 문구가 1.5초는 보이게)
    onUDPracticeRep();                            // 연습 1회 인정!
  }
}

// ── [스테이지8] 연습 동그라미 채우기 — "위로" 부와 "아래로" 부가 같은 동그라미 3개를 다시 씀 ──
function setUDDots(n) {
  for (let i = 0; i < practiceDots.length; i++) { // 동그라미 3개를 하나씩 보며
    practiceDots[i].textContent = i < n ? "●" : "○"; // n개까지 채우고 나머지는 비움
    practiceDots[i].classList.toggle("done", i < n); // 연두색 표시도 같이 맞춤
  }
}

// ── [스테이지8] 연습 1회 인정: 횟수·동그라미·응원 문구 갱신, 부 넘기기, 완료 처리 ──
function onUDPracticeRep() {
  if (udPhase === "up") {                         // 1부 = 위로
    udUpDone += 1;                                // 위로 횟수 +1
    setUDDots(udUpDone);                          // 동그라미 채우기
    if (udUpDone >= UD_PRAC_REPS) {               // 위로를 다 채웠다면 → 2부(아래로)로
      udPhase = "down";                           // 2부 시작
      practiceGuide.innerHTML = "좋아요! 이번엔 입을 아~ 벌린 채<br>혀끝을 <b>아래로</b> 쭉 내려보세요"; // 2부 안내로 교체
                                                  //   ★"입을 아~ 벌린 채"를 꼭 넣음 — 1부 안내에는 있는데 2부에만 빠져 있었음(검증 지적).
                                                  //   ★"안내 문구가 곧 인식률"(§17.3) — 자세를 정확히 적어야 모델이 잘 맞힘
      practiceMsg.textContent = "이제 아래로 " + UD_PRAC_REPS + "번!"; // 진행 안내
      setUDDots(0);                               // 동그라미 비우고 다시 채우기 시작
    } else {
      practiceMsg.textContent = "잘했어요! 위로 " + (UD_PRAC_REPS - udUpDone) + "번 더!"; // 응원 문구
    }
  } else {                                        // 2부 = 아래로
    udDownDone += 1;                              // 아래로 횟수 +1
    setUDDots(udDownDone);                        // 동그라미 채우기
    if (udDownDone >= UD_PRAC_REPS) {             // 아래로도 다 채웠다면 → 워밍업 끝!
      udReady = true;                             // "바로 시작"이 열림(중간 이탈 없이 끝까지 채운 지금에야)
      gameStartBtn.disabled = false;              // "게임 시작" 버튼 켜기
      practiceMsg.textContent = "참 잘했어요! 👏 위·아래 다 잘 돼요 — 이제 달려 볼까요!"; // 완료 축하
      saveBaseline();                             // ★ 워밍업 완료를 브라우저에 저장(§16.1 — 다음에 연습 없이 "바로 시작")
    } else {
      practiceMsg.textContent = "잘했어요! 아래로 " + (UD_PRAC_REPS - udDownDone) + "번 더!"; // 응원 문구
    }
  }
}

// ── ★ [스테이지9 3단계] 기침 볼링 연습(캘리브레이션): 조용히 2초(배경 소음) → 콜록 2번(나의 기침 세기) ──
// 마이크 감도·거리가 기기마다 달라서(스펙 §2), 잰 두 값으로 판정 문턱을 "내 기준"으로 바꿉니다.
// dt = 지난 프레임 이후 흐른 실제 시간(초)
function updateMicPractice(dt) {
  if (screen !== "practice" || currentStage !== 8) return; // 기침 볼링 연습 화면에서만 동작
  const cough = takeCough();                      // ★ 판정 결과는 단계와 상관없이 매 프레임 가져와 둠 — 안 가져가면
  const rej = takeReject();                       //   게임 쪽 표시 코드가 대신 가져가 낡은 결과가 화면에 남습니다
  if (coughReady) return;                         // 이미 다 마쳤으면 더 할 일 없음(완료 문구·버튼 상태 유지)

  const info = getMicInfo();                      // 마이크 상태 읽기
  if (!info.ready) {                              // 마이크가 아직 준비 안 됐으면 이유를 안내하고 기다림(러너 연습의 모델 안내와 같은 방식)
    practiceMsg.textContent = info.denied         // 왜 안 되는지에 따라 안내가 달라요
      ? "⚠ 마이크가 막혀 있어요 — 주소창 🎤에서 「허용」 후 새로고침"
      : info.failed ? "⚠ 마이크를 찾을 수 없어요"
      : "마이크 준비 중… 잠시만요";
    return;
  }
  if (micPracNoteT > 0) micPracNoteT -= dt;       // 칭찬·안내가 떠 있으면 남은 시간 줄이기(모든 단계 공통 — 전환 안내도 이걸로 보호)

  if (micCalPhase === "wait") {                   // ── 1) 안내문 읽을 여유(2초) ──
    practiceMsg.textContent = "천천히 읽고, 조용히 계시면 돼요"; // (위 마이크 안내가 덮었더라도 여기서 되돌아옴)
    micCalTime += dt;                             // 여유 시간 흘리기
    if (micCalTime >= MIC_WAIT_SEC) {             // 여유가 끝나면
      micCalPhase = "noise";                      // 소음 재기 시작
      micCalTime = 0;                             // 시간 0부터
      micNoiseBuf = [];                           // 표본도 비우고 시작
    }
    return;
  }

  if (micCalPhase === "noise") {                  // ── 2) 배경 소음 재기(2초) ──
    micCalTime += dt;                             // 잰 시간 흘리기
    if (micCalTime < 0) return;                   // ★ 음수 = 다시 재기 전 숨 고르기(재측정 안내를 읽고 조용해질 시간 — 이 동안은 표본도 안 모음)
    micNoiseBuf.push(info.level);                 // 지금 소리 크기를 표본으로 모음
    if (micPracNoteT <= 0) {                      // 안내("조금 시끄러웠어요")가 떠 있지 않을 때만
      practiceMsg.textContent = "주변 소리를 재는 중… " + Math.max(1, Math.ceil(MIC_NOISE_SEC - micCalTime)); // 카운트다운(다른 게임 기준 재기와 같은 방식)
    }
    if (micCalTime < MIC_NOISE_SEC) return;       // 아직 재는 중
    // 표본을 작은 순서로 세워 아래쪽 80%만 평균 — 재는 중에 헛기침·부스럭 소리가 한 번 끼어도 값이 덜 튑니다
    const sorted = micNoiseBuf.slice().sort((a, b) => a - b); // 원본은 두고 복사본을 정렬
    const useN = Math.max(1, Math.floor(sorted.length * 0.8)); // 아래쪽 80%가 몇 개인지(최소 1개)
    let sum = 0;                                  // 평균 낼 합계 통
    for (let i = 0; i < useN; i++) sum += sorted[i]; // 조용한 쪽 표본만 더함
    const avg = sum / useN;                       // 배경 소음 후보
    if (avg >= 55 && !micNoiseRetried) {          // 너무 시끄럽게 재졌으면(재는 중 말을 했을 때 등) — ★딱 한 번만 다시
      micNoiseRetried = true;                     // 기회 사용(무한 반복 방지 — 정말 시끄러운 방이면 다음 값을 그대로 받아들임)
      micCalTime = -1.5;                          // ★ 음수 = 1.5초 숨 고른 뒤 다시 재기(조용해질 틈을 주고 나서 표본을 모아야 재측정이 의미 있음)
      micNoiseBuf = [];                           // 표본도 새로
      practiceMsg.textContent = "조금 시끄러웠어요 — 조용히 한 번만 더 잴게요"; // 왜 다시 재는지 안내
      micPracNoteT = 1.5;                         // ★검증 확정: 이 보호가 없으면 다음 프레임의 카운트다운이 안내를 1프레임 만에 덮었음
      return;
    }
    micNoise = Math.round(avg);                   // 배경 소음 확정(시끄러운 방이면 그 값 그대로 — 문턱이 그 위로 잡히니 괜찮아요. 스펙 §2 "소음 적응")
    micCalPhase = "cough";                        // 다음 단계 = 기침 재기
    micCalTime = 0;                               // 시간 0부터
    // ★ 연습용 "관대 문턱": 아직 내 기침 세기를 모르니, 배경 소음 바로 위면 일단 다 들어보고
    //   "기침답게 짧게 터졌는가"(소리 모양)만 봅니다 — 지난 테스트처럼 작은 기침이 고정 문턱(65)에 막히지 않게
    setCoughThresholds({
      onset: Math.max(micNoise + 8, 18),          // 폭발 시작 — 배경 소음 바로 위
      end: Math.max(micNoise + 4, 14),            // 폭발 끝 — 그보다 조금 아래
      peakMin: Math.max(micNoise + 12, 22),       // 인정선 — 배경 소음보다 확실히 큰 소리면 통과
    });
    practiceGuide.innerHTML = STAGES[8].guide;    // 안내를 기침 문구("이제 콜록! 하고 시원하게…")로 교체
    practiceMsg.textContent = "콜록! — " + COUGH_PRAC_REPS + "번, 천천히 본인 속도로"; // 진행 안내
    micPracNoteT = 1.5;                           // ★검증 확정: 보호가 없으면 다음 프레임의 "N번 남았어요"가 바로 덮어
                                                  //   "천천히, 본인 속도로"(재활 게임의 핵심 당부)가 화면에 못 나왔음
    return;
  }

  // ── 3) 기침 2번 해보기 (micCalPhase === "cough") ──
  if (cough) {                                    // 기침이 인정됐다면!
    coughPeaks.push(cough.peak);                  // 그 세기(최고점)를 기록해 두고
    for (let i = 0; i < practiceDots.length; i++) { // 동그라미를 인정된 만큼 채움
      practiceDots[i].textContent = i < coughPeaks.length ? "●" : "○"; // 채운/빈 동그라미
      practiceDots[i].classList.toggle("done", i < coughPeaks.length); // 연두색 표시도 같이
    }
    if (coughPeaks.length >= COUGH_PRAC_REPS) {   // 다 채웠다! → 나의 기준 확정
      micCoughMax = 0;                            // 가장 컸던 기침 찾기(0부터)
      for (let i = 0; i < coughPeaks.length; i++) micCoughMax = Math.max(micCoughMax, coughPeaks[i]); // 최고점 고르기
      coughReady = true;                          // 캘리브레이션 완료(이제야 "바로 시작"이 열림 — 중간 이탈 시엔 잠김 유지)
      micCalPhase = "done";                       // 연습 판정도 여기서 끝
      applyCoughCalib();                          // ★ 잰 값으로 판정 문턱을 "내 기준"으로 + 금색 눈금(인정선) 자리 잡기
      applyMeters();                              // 금색 눈금이 바로 보이게 표시 갱신
      gameStartBtn.disabled = false;              // "게임 시작" 버튼 켜기
      practiceMsg.textContent = "참 잘했어요! 👏 (나의 기침 세기: " + micCoughMax + " · 배경 소음: " + micNoise + ")"; // 잰 값 알려주기(다른 게임들과 같은 방식)
      saveBaseline();                             // ★ 잰 기준을 브라우저에 저장(§16.1 — 다음엔 연습 없이 "바로 시작")
    } else {                                      // 아직 남았으면
      practiceMsg.textContent = "잘했어요! 콜록! " + (COUGH_PRAC_REPS - coughPeaks.length) + "번만 더!"; // 응원 문구
      micPracNoteT = 1.5;                         // 응원이 1.5초는 보이게(아래 진행 문구가 바로 덮지 않게)
    }
    return;
  }
  if (rej) {                                      // 소리는 났는데 기침으로 안 셌다면 — 이유를 부드럽게(게임 화면과 같은 말투)
    practiceMsg.textContent = rej.reason === "long" ? "말소리 같았어요 — 짧게 콜록! 해보세요"
      : rej.reason === "weak" ? "소리가 조금 작았어요 — 조금만 더 시원하게!"
      : rej.reason === "rest" ? "좋아요, 잠깐 쉬었다가 한 번 더 콜록!" // 디바운스 = 연달아 기침하지 말라는 임상 안전 안내(스펙 §5)
      : "짧은 소리였어요 — 콜록! 하고 해보세요";   // "short" = 딸깍 잡음
    micPracNoteT = 1.5;                           // 1.5초 뒤 진행 문구로 복귀
    return;
  }
  if (micPracNoteT <= 0) {                        // 칭찬·안내가 없을 때는 진행 문구 유지
    practiceMsg.textContent = "콜록! — " + (COUGH_PRAC_REPS - coughPeaks.length) + "번 남았어요"; // 몇 번 남았는지
  }
}

function updateTonguePractice(dt) {
  if (screen !== "practice" || currentStage !== 5) return; // 아이스크림 핥기 연습 화면에서만 동작
  if (tonguePracNoteT > 0) tonguePracNoteT -= dt;          // 칭찬이 떠 있으면 남은 시간 줄이기
  const ratio = tongueScan ? tongueScan.ratio : 0;         // 지금 입 안이 혀로 얼마나 찼나
  const canSee = face.visible && (face.blend.jawOpen || 0) >= TONGUE_JAW_MIN; // 얼굴이 보이고 입도 충분히 벌렸나

  // ★입을 덜 벌리면 아무리 혀를 내밀어도 안 세는데, 그 이유가 화면에 없어서 어르신이 무한정 혀만 내밀게 됐습니다(검증 확정 2026-08-08).
  //   연습 카드가 화면 한가운데를 덮는 전체 화면 모드라 입 벌림 게이지도 카드 뒤로 숨거든요. 스테이지7·8처럼 말로 알려 줍니다.
  // ⚠칭찬(onPracticeRep)과 완료 문구를 덮지 않게 두 가지를 지킵니다: 칭찬 보호 시간(1.5초) + 3회를 다 채운 뒤에는 아예 안 씀(§19.3과 같은 사고 방지)
  if (practiceDone < 3 && tonguePracNoteT <= 0) {
    if (face.visible && (face.blend.jawOpen || 0) < TONGUE_JAW_MIN) { // 얼굴은 보이는데 입만 덜 벌렸다면
      practiceMsg.textContent = "입을 아~ 크게 벌려 주세요";           // 무엇부터 하면 되는지 한 가지만(노인 친화 = 한 번에 하나)
    } else if (canSee && !tongueOutState) {       // 입은 충분히 벌렸는데 아직 혀를 안 내밀었다면
      practiceMsg.textContent = "혀를 쏙 내밀어 보세요";               // 다음에 할 일만 안내
    }
  }

  if (!tongueOutState) {                          // [혀를 넣고 있던 상태라면]
    if (canSee && ratio > TONGUE_RATIO_THR) {     // 방금 혀를 내밀었다면
      tongueOutState = true;                      // "내민 상태"로 기억(한 번만 세려고)
      onPracticeRep(0);                           // 연습 1회 완료!(기준값은 안 재므로 값은 쓰지 않음)
      tonguePracNoteT = 1.5;                      // 칭찬이 1.5초는 보이게(위 안내가 바로 덮지 않도록 — 기침 연습의 micPracNoteT와 같은 방식)
    }
  } else {                                        // [혀를 내민 상태라면]
    if (!face.visible || (face.blend.jawOpen || 0) < TONGUE_JAW_OFF || ratio < TONGUE_RATIO_OFF) {
      tongueOutState = false;                     // 혀를 넣었거나(0.20 아래) 입을 정말 다물었으면(0.40 아래) 다음 한 번을 받을 준비
    }                                             //   ★푸는 문턱을 0.55가 아니라 TONGUE_JAW_OFF로 보는 이유는 상수 옆 설명 참고(검증 확정)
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
    if (!face.visible || (face.blend.jawOpen || 0) < TONGUE_JAW_OFF || ratio < TONGUE_RATIO_OFF) {
      tongueOutState = false;                     // 혀를 넣었거나(0.20 아래) 입을 정말 다물었으면(0.40 아래) 다음 한 입을 받을 준비
    }                                             //   ★푸는 문턱을 0.55가 아니라 TONGUE_JAW_OFF로 보는 이유는 상수 옆 설명 참고(검증 확정)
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
  if (currentStage === 9) {                       // ═ 떠먹여주기(스테이지 10, 마지막)라면 — 배경을 칠하지 않음(밑의 카메라에 내 얼굴이 그대로 보이게) ═
    ctx.clearRect(0, 0, canvas.width, canvas.height); // 지난 프레임 그림만 지움(투명 캔버스 — 뽀뽀 하트와 같은 방식)
    // ★완료 카드 뒤에서도 피날레(빈 그릇·폭죽)가 계속 보이게 "clear"에서도 그립니다
    //   (이 줄을 game만으로 두면 카드가 뜨는 순간 화면이 통째로 투명해집니다 — 검증 지적)
    if (screen !== "game" && screen !== "clear") return; // 연습 화면 등에서는 투명 그대로
    drawFeedingArm(ctx, canvas.width, canvas.height, mouthOnPanel(), feedFaceH); // ★팔+숟가락(스펙 6단계 — 입 위치를 따라 다가옴). 글자보다 먼저 = 글자가 위에 오게
    drawFeedingHud(ctx, canvas.width, canvas.height, screen === "game"); // 표시줄·글자는 게임 중에만(완료 화면에서는 카드가 안내를 담당)
    return;                                       // 아래 다른 스테이지 그리기는 건너뜀
  }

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

    // ★하단 안내는 "먹는 중"일 때만 — 축하·폭죽 3초 동안에는 먹어도 반응이 없는데(icecream.js eatBite가 mode로 막음)
    //   "혀를 내밀었다 넣으면 한 입씩 먹어요"가 그대로 남아 있어, 화면 위 "잠깐 쉬세요"와 정반대 말을 했습니다(검증 확정 2026-08-08).
    //   같은 구조의 뽀뽀 하트(heart.js)도 축하 중에는 하단 안내를 숨깁니다 — 그 방식에 맞췄습니다.
    if (iceMode === "eat") {
      ctx.font = "23px 'Malgun Gothic', sans-serif"; // 안내 글자 크기
      const tip = "혀를 내밀었다 넣으면 한 입씩 먹어요"; // 이번 단계(스펙 6단계)에서 확인할 것
      ctx.strokeText(tip, canvas.width / 2, canvas.height - 84); // 테두리(아래 얼굴 상태 알약과 겹치지 않게 위로 올림)
      ctx.fillStyle = "#33566b";                  // 안내 글자색: 짙은 청회색
      ctx.fillText(tip, canvas.width / 2, canvas.height - 84);   // 본 글자
    }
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

  if (currentStage === 8) {                       // ═ 기침 볼링(스테이지 9)이라면 ═
    drawBowlingScene(ctx, canvas.width, canvas.height); // ★ 볼링장 장면 전체(배경 + 핀 10개 + 공 + 스트라이크 문구 — 스펙 5단계)
    if (screen !== "game") return;                // 글자는 게임 중에만(연습 화면에서는 핀이 서 있는 장면만 비침)

    ctx.textAlign = "center";                     // 글자를 가로 가운데 기준으로 쓰기

    // ① 제목 + 남은 핀 — 어두운 뒷벽 위라서 "흰 글자 + 어두운 테두리"로(러너 아래 안내에서 확정된 방식)
    ctx.strokeStyle = "rgba(20, 26, 44, 0.9)";    // 어두운 남색 테두리
    ctx.lineWidth = 6;                            // 테두리 두께
    drawFitCenter(ctx, "🎳 기침 볼링", canvas.width / 2, 44, 30, "#ffffff", canvas.width - 28, true);
    const bwl = getBowlingInfo();                 // 핀·공 상태 읽기(프레임·남은 핀·문구가 떠 있는지)
    const hudLine = bwl.victory ? "3 프레임 모두 완료!" // 진행 상황 한 줄(스펙 §3 — 현재 프레임 + 남은 핀)
      : "프레임 " + bwl.frame + " / 3 · " + (bwl.standing > 0 ? "남은 핀 " + bwl.standing + "개" : "다 쓰러졌어요!");
    drawFitCenter(ctx, hudLine, canvas.width / 2, 78, 24, "#ffd54f", canvas.width - 28, true);

    // ② 기침 판정 결과 — 인정되면 세기 등급(스펙 4단계), 안 됐으면 왜인지(사용자 확정 2026-08-05)
    //    ★ 5단계부터 흰 판을 치우고 뒷벽 위에 바로 씀 — 레인·핀이 화면의 주인공이 되도록(소리 막대는 아래 ③의 슬림형으로)
    const info = getMicInfo();                    // 마이크 상태·소리 크기 읽기
    const msgY = Math.max(150, canvas.height * 0.30); // 뒷벽 자리(제목 44·남은 핀 78과 안 겹치게 하한 150)
    if (!info.ready) {                            // ⓪ 마이크가 아직 준비 안 됐으면: 이유와 할 일만 크게
      drawFitCenter(ctx, info.denied ? "마이크가 막혀 있어요" : info.failed ? "마이크를 찾을 수 없어요" : "마이크 준비 중…",
        canvas.width / 2, msgY, 30, "#ffc078", canvas.width - 40, true); // 무슨 일인지(어두운 벽 위라 밝은 주황)
      drawFitCenter(ctx, info.denied ? "주소창 오른쪽 🎤 아이콘에서 「허용」 후 새로고침" : "잠시만 기다려 주세요",
        canvas.width / 2, msgY + 38, 20, "#e9ecef", canvas.width - 40, false); // 어떻게 하면 되는지(밝은 회색)
    } else if (!bwl.celebrating && !bwl.victory && coughPopT > 0) { // ⓐ 방금 기침이 인정됐다면 — 세기 등급 표시(★클리어 축하 중엔 표시 안 함 — 게임 끝)
                                                  //   (★"스트라이크!" 문구가 떠 있는 동안은 양보 — 큰 글자 두 개가 포개지지 않게)
      const lv = coughPopInfo ? coughPopInfo.lv : 2; // 등급(1=살살/2=보통/3=세게. 혹시 정보가 없으면 보통으로)
      const lvText = lv >= 3 ? "콜록! 세게!!" : lv === 2 ? "콜록! 보통!" : "콜록! 살살"; // 등급별 문구(느낌표도 등급 따라)
      const lvColor = lv >= 3 ? "#f59f00" : lv === 2 ? "#e8590c" : "#2f9e44"; // 세게=금색(보상 색) / 보통=주황 / 살살=초록
      const lvSize = lv >= 3 ? 50 : lv === 2 ? 44 : 40; // 세게일수록 글자도 크게("더 세게 해볼까" 동기부여 — 임상 목표)
      ctx.strokeStyle = "rgba(255,255,255,0.95)"; // 흰 테두리로 또렷하게(어두운 벽 위에서도)
      ctx.lineWidth = 8;
      drawFitCenter(ctx, lvText, canvas.width / 2, msgY, lvSize, lvColor, canvas.width - 32, true);
      ctx.lineWidth = 6;
      if (coughPopInfo && msgY + 36 < canvas.height - 120) { // 자리가 있을 때만 한 줄 더(아래 소리 막대·안내와 안 겹치게)
        drawFitCenter(ctx, coughPopInfo.n + "번째 · 세기 " + coughPopInfo.peak,
          canvas.width / 2, msgY + 36, 24, "#ffe8c2", canvas.width - 32, false); // 어두운 벽 위라 밝은 미색
      }
    } else if (!bwl.celebrating && !bwl.victory && rejectPopT > 0) { // ⓑ 소리는 났는데 기침으로 안 셌다면 이유를 부드럽게(★클리어 축하 중엔 남은 안내도 조용히 — 검증 확정)
      const rejMsg = rejectPopKind === "long" ? "말소리 같아요 — 짧게 콜록! 해보세요"
        : rejectPopKind === "weak" ? "소리가 조금 작았어요 — 더 시원하게!"
        : rejectPopKind === "rest" ? "잠깐 쉬었다 다시 해요"   // 디바운스 = 연달아 기침하지 말라는 임상 안전 안내이기도 해요(스펙 §5)
        : rejectPopKind === "restframe" ? "지금은 쉬는 시간이에요 — 천천히 쉬어요 🍵" // 프레임 사이 쉬는 중의 기침(스펙 6단계)
        : "짧은 소리였어요 — 콜록! 하고 해보세요";              // "short" = 딸깍 잡음
      ctx.strokeStyle = "rgba(255,255,255,0.95)"; // 흰 테두리
      ctx.lineWidth = 6;
      drawFitCenter(ctx, rejMsg, canvas.width / 2, msgY, 26, "#ffd8a8", canvas.width - 32, false); // 어두운 벽 위라 밝은 살구색(잔잔한 안내 톤)
    }

    // ③ 소리 크기 슬림 막대 — 왼쪽 값 상자와 같은 정보를 게임 쪽에서도 흘끗 볼 수 있게(스펙 §3 "소리 크기 실시간 표시")
    //    ★ 1~4단계의 큰 흰 판을 이걸로 교체 — 레인·핀을 가리지 않는 크기로 아래에 붙임
    if (info.ready) {                             // 마이크가 켜져 있을 때만
      const bw2 = Math.min(canvas.width - 60, 380); // 막대 폭
      const bx2 = canvas.width / 2 - bw2 / 2;     // 왼쪽 자리
      const by2 = canvas.height - 92;             // 아래 안내 바로 위
      ctx.fillStyle = "rgba(255,255,255,0.45)";   // 반투명 틀(어프로치 바닥 위)
      ctx.beginPath();
      ctx.roundRect(bx2, by2, bw2, 14, 7);
      ctx.fill();
      const lw2 = Math.max(4, (bw2 * Math.min(100, info.level)) / 100); // 지금 소리만큼 채우기
      ctx.fillStyle = info.level >= 70 ? "#e8590c" : info.level >= 40 ? "#f0a500" : "#2f9e44"; // 클수록 진한 색
      ctx.beginPath();
      ctx.roundRect(bx2, by2, lw2, 14, 7);
      ctx.fill();
      const pk2 = bx2 + (bw2 * Math.min(100, info.peak)) / 100; // "가장 컸던 소리" 눈금(흰색)
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(pk2 - 1.5, by2 - 4, 3, 22);
      const th2 = bx2 + (bw2 * Math.min(100, info.peakMin)) / 100; // 기침 "인정선" 눈금(금색 — 값 상자와 같은 뜻)
      ctx.fillStyle = "#f59f00";
      ctx.fillRect(th2 - 1.5, by2 - 4, 3, 22);
    }

    // ④ 아래 안내 — 이번 단계에서 무엇을 해보면 되는지(어프로치 나무색 위라 어두운 글자)
    ctx.strokeStyle = "rgba(255,255,255,0.9)";    // 흰 테두리로 되돌리기
    ctx.lineWidth = 6;
    drawFitCenter(ctx, "준비되면 짧게 콜록! — 세게 할수록 핀이 많이 쓰러져요",
      canvas.width / 2, canvas.height - 30, 22, "#5a3c1c", canvas.width - 24, false); // 세기 = 핀 개수(살살 3~4 / 보통 6~7 / 세게 전부)
    return;                                       // 아래 다른 스테이지 그리기는 건너뜀
  }

  if (currentStage === 7) {                       // ═ 점프! 숙여! 러너(스테이지 8)라면 ═
    if (screen !== "game" && screen !== "clear") { // 연습 등 게임이 아닌 화면에는
      drawRunnerBg(ctx, canvas.width, canvas.height); // 배경만 뒤에 비침
      return;                                     // 글자는 안 그림
    }
    drawRunnerGame(ctx, canvas.width, canvas.height); // 달리는 장면 전체(배경+장식+장애물+골인 깃발+꼬마+폭죽 — 스펙 6단계)
    if (screen !== "game") return;                // 완료 카드 뒤에서는 장면(폭죽)만 계속 — 글자는 게임 중에만

    ctx.textAlign = "center";                     // 글자를 가로 가운데 기준으로 쓰기
    ctx.strokeStyle = "rgba(255,255,255,0.9)";    // 글자 뒤 흰 테두리(하늘색 위에서도 또렷하게)
    ctx.lineWidth = 6;                            // 테두리 두께

    // ① 제목 + ①-2 진행 표시 "3 / 10"(사용자 확정 2026-08-05: 숫자 방식 — 스펙 6단계)
    //   ★ 진행 숫자의 폭을 먼저 실측해서, 제목이 숫자 자리를 침범하지 않게 제목 폭을 줄임
    //     (검증 확정: 같은 y=56 줄이라 좁은 분할 화면(캔버스 폭 480px 이하)에서 글자가 포개졌음)
    const rs = getRunnerState();                  // 달리기 상태(지난 개수·전체 개수·앞 장애물 종류 — 아래 안내에서도 씀)
    const progTxt = Math.min(rs.stops, rs.total) + " / " + rs.total; // 지난 개수 / 전체 개수
    ctx.font = "bold 26px 'Malgun Gothic', sans-serif"; // 진행 숫자 글꼴(제목보다 살짝 작게)
    const progW = ctx.measureText(progTxt).width; // 진행 숫자가 차지할 폭 실측
    drawFitCenter(ctx, "🏃 점프! 숙여! 러너", canvas.width / 2, 56, 34, "#1d4f9c",
      canvas.width - 2 * (progW + 44), true);     // 제목(좌우로 숫자 자리+여백만큼 비워 두고, 넘치면 자동 축소)
    ctx.textAlign = "right";                      // 진행 숫자는 오른쪽 위 구석에 붙여 쓰기
    ctx.font = "bold 26px 'Malgun Gothic', sans-serif"; // 글꼴 다시 지정(drawFitCenter가 바꿨을 수 있어서)
    ctx.strokeText(progTxt, canvas.width - 16, 56); // 흰 테두리 먼저
    ctx.fillStyle = "#1d4f9c";                    // 제목과 같은 진한 파랑
    ctx.fillText(progTxt, canvas.width - 16, 56); // 본 글자
    ctx.textAlign = "center";                     // 글자 기준을 가운데로 되돌리기

    // ①-3 골인 축하 글자 — 폭죽과 함께 3초 동안(완료 카드가 뜨기 전까지 — 스펙 6단계)
    if (isRunnerDone()) {                         // 깃대 앞에 도착해 축하 중이라면
      ctx.lineWidth = 8;                          // 테두리 도톰하게
      drawFitCenter(ctx, "와~ 골인이에요!", canvas.width / 2, canvas.height * 0.38, 46, "#f59f00", canvas.width - 28, true); // 금색 큰 글자
      ctx.lineWidth = 6;                          // 원래 두께로
      drawFitCenter(ctx, "참 잘했어요! 👏", canvas.width / 2, canvas.height * 0.38 + 52, 30, "#1d4f9c", canvas.width - 24, true); // 칭찬 한 마디
      return;                                     // 축하 중에는 판정 줄·동작 안내를 겹쳐 그리지 않음(시선이 축하에 모이게)
    }

    // ② 혀 판정 확인 줄(1단계 표시를 작게 유지 — 스펙 4단계에서 게임 판정과 연결되면 정식 표시로 바뀜)
    const info = getUDInfo();                     // 모델 상태 읽기
    let jTxt = "";                                // 이 줄에 쓸 글
    let jColor = "#1d4f9c";                       // 기본 색: 진한 파랑
    if (!info.ready) {                            // 모델이 아직 준비 안 됐으면(★ready 먼저 — 재시도 성공 후 옛 실패 표시가 남지 않게, 검증 확정)
      jTxt = info.failed ? "⚠ 혀 모델을 못 불러왔어요 (인터넷 확인 후 F5)" : "혀 인식 모델 준비 중…"; // 상태 안내
      jColor = "#e07b00";                         // 주황(안내 색)
    } else if (!face.visible) {                   // 얼굴이 안 보이면
      jTxt = "얼굴을 찾는 중…";                    // 다음 할 일 안내
      jColor = "#e07b00";                         // 주황
    } else if ((face.blend.jawOpen || 0) < UD_JAW_MIN) { // ★ 입을 다물고 있으면(판정을 받지 않는 상태 — 오작동 방지 게이트)
      jTxt = "입을 아~ 벌리면 혀를 봐요";          // 왜 반응이 없는지 그대로 알려줌(다문 채 나온 판정은 무시됨)
      jColor = "#1d4f9c";                         // 잔잔한 파랑(달리는 중엔 다물고 있어도 정상이라 나무라는 톤 아님)
    } else {                                      // 입을 벌리고 정상 동작 중이면 판정을 작게 표시
      const d = udDir();                          // 최종 판정(+1 위 / 0 중립 / −1 아래)
      jTxt = "혀 판정: " + (d > 0 ? "👆 위" : d < 0 ? "👇 아래" : "중립"); // 지금 판정
      jColor = d !== 0 ? "#1b7f3b" : "#1d4f9c";   // 위/아래면 초록(눈에 띄게)
    }
    drawFitCenter(ctx, jTxt, canvas.width / 2, 96, 24, jColor, canvas.width - 24, true); // 제목 아래 작게

    // ③ 멈췄을 때 안내 — 어떤 혀 동작을 하면 되는지 항상 크게 보여줌(사용자 확정 2026-08-04: "항상 동작 안내" 방식)
    //   자세 문구까지 정확히 적는 이유 = ★"안내 문구가 곧 인식률"(§17.3 교훈 — 자세가 다르면 모델 인식도 흔들림)
    if (rs.mode === "wait") {                     // 장애물 앞에서 멈춰 혀 동작을 기다리는 중이면(rs는 위 진행 표시에서 이미 읽음)
      const isJump = rs.kind === "jump";          // 앞 장애물이 가시(점프)인지 벽돌담(숙이기)인지
      const pw2 = Math.min(canvas.width - 32, 500); // 안내 판 폭(좁은 화면이면 화면에 맞게 줄임)
      const py2 = Math.max(150, canvas.height * 0.30); // 안내 글 기준 높이(★낮은 창 클램프 — 검증 확정: 판 윗변(py2−44)이
                                                  //   y=96의 "혀 판정" 상태 줄을 덮어 글자가 잘린 듯 보였음. 150이면 윗변 106)
      // 셋째 줄(상황 안내) 고르기 — ① 방금 틀렸으면 "반대예요" ② 오답 잠금 중 혀가 아직 위/아래에 머물러 있으면 "가운데로"
      //   ★두 안내가 겹치는 상황(틀린 방향을 계속 대고 있는 중)에서는 한 문장으로 합침(다듬기 — 검증 지적:
      //     "반대예요" 2.4초가 "가운데로" 안내를 가려, 왜 다시 판정이 안 되는지 알 수 없었음)
      let line3 = null;                           // 셋째 줄 문구(없으면 두 줄짜리 판)
      let line3Color = "#c2452d";                 // 기본 색("반대예요" 안내용 붉은 갈색)
      const stuck = !udArmed && face.visible && (face.blend.jawOpen || 0) >= UD_JAW_MIN && udDir() !== 0; // 잠긴 채 혀가 위/아래에 머물러 있나
      if (runnerHintT > 0) {                      // 방금 반대 방향을 했다면(꼬마는 갸우뚱 중)
        line3 = stuck                             // 그 혀를 아직 그대로 대고 있다면 되돌리는 방법까지 한 줄에
          ? (isJump ? "가운데로 돌렸다가 위로!" : "가운데로 돌렸다가 아래로!") // 짧게(좁은 화면에서 글자가 판을 넘지 않게 — 검증 지적)
          : (isJump ? "앗! 반대예요~ 위로 올려 볼까요?" : "앗! 반대예요~ 아래로 내려 볼까요?"); // 나무라지 않는 말투(스펙 §5)
      } else if (stuck) {                         // 안내가 지난 뒤에도 혀가 그대로 머물러 있다면
        line3 = "먼저 혀를 가운데로 살짝 되돌려 주세요";        // 가운데를 거쳐야 판정이 열림(오답 잠금 안내)
        line3Color = "#946200";                   // 잔잔한 갈색(놀라게 하지 않는 안내 톤)
      }
      const ph2 = line3 ? 136 : 104;              // 판 높이(셋째 줄이 있으면 한 줄만큼 큼)
      ctx.fillStyle = "rgba(255, 255, 255, 0.85)"; // ★ 글 뒤 흰 반투명 판(3단계 검증 확정 — 벽돌담 위에서도 읽히게)
      ctx.beginPath();
      ctx.roundRect(canvas.width / 2 - pw2 / 2, py2 - 44, pw2, ph2, 18); // 글을 덮는 둥근 판
      ctx.fill();
      ctx.lineWidth = 8;                          // 테두리 도톰하게
      drawFitCenter(ctx, isJump ? "가시가 있어요! 혀를 ☝ 위로!" : "천장이 낮아요! 혀를 👇 아래로!",
        canvas.width / 2, py2, 38, isJump ? "#b45f00" : "#1d4f9c", pw2 - 36, true); // 무엇을 할지 크게(점프=진한 주황, 숙이기=파랑
                                                  //   — ★검증 확정: 밝은 주황 #e07b00은 흰 판 위에서 대비 3:1 미달로 흐릿했음)
      ctx.lineWidth = 6;                          // 원래 두께로
      drawFitCenter(ctx, isJump ? "입을 아~ 벌리고 혀끝을 입천장에 콕!" : "입을 아~ 벌리고 혀끝을 아래로 쭉!",
        canvas.width / 2, py2 + 38, 22, "#555555", pw2 - 36, false); // 정확한 자세 문구(인식률을 좌우함)
      if (line3) {                                // 셋째 줄이 있으면
        drawFitCenter(ctx, line3, canvas.width / 2, py2 + 72, 22, line3Color, pw2 - 36, false); // 상황 안내 한 줄 더
      }
    }

    // ④ 아래 안내 — 이번 단계에서 무엇을 확인하면 되는지
    ctx.strokeStyle = "rgba(70, 40, 15, 0.9)";    // ★ 이 줄만 어두운 테두리 — 흰 테두리+흰 글자면 한글 속공간이 메워져 뭉개짐(검증 지적 반영)
    drawFitCenter(ctx, "혀를 위로 하면 점프, 아래로 하면 숙여서 지나가요",
      canvas.width / 2, canvas.height - 32, 23, "#ffffff", canvas.width - 24, false); // 흙 위라 흰 글자 + 어두운 테두리
    ctx.strokeStyle = "rgba(255,255,255,0.9)";    // 테두리 색 원래대로(다음 그림에 영향 없게)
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
