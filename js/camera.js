// ═══════════════════════════════════════════════
// camera.js — 웹캠을 켜고, MediaPipe로 얼굴 표정을 읽는 파일
// (기존 3D 게임에서 검증된 방식을 그대로 가져와 정리했어요)
// ═══════════════════════════════════════════════

// MediaPipe 얼굴 인식 라이브러리를 인터넷(CDN)에서 불러옴
import { FaceLandmarker, FilesetResolver } from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs";

// 다른 파일(main.js 등)에서 읽어 갈 "지금 얼굴 상태" 저장소
export const face = {
  ready: false,     // 카메라·모델 준비가 끝났는가?
  visible: false,   // 지금 화면에 얼굴이 보이는가?
  blend: {},        // 표정 점수 모음 (예: blend.jawOpen = 입 벌림 정도, 0~1 사이)
  mouth: { x: 0.5, y: 0.5, has: false }, // 입 중심 위치(영상 기준 0~1. has = 좌표를 한 번이라도 받았는가) — 줄다리기 밧줄용
  cheek: 0,         // 볼 너비 점수(얼굴 세로 길이로 나눈 값, 대략 0.2~0.4) — 복어 로켓(볼 부풀리기)용. 볼을 부풀리면 커짐
  innerLip: [],     // 입술 "안쪽" 둘레 점 20개(영상 기준 0~1) — 아이스크림 핥기(혀 내밀기)에서 입 안 영역을 만드는 데 씀
  hasLip: false,    // 입 안 둘레 좌표를 한 번이라도 받았는가
  lm: null,         // 얼굴 점 478개 원본 목록(영상 기준 0~1) — 러너(혀 위아래 모델)가 입 주변 31점 박스를 만드는 데 씀. 얼굴이 안 보이면 null
  pitch: 0,         // ★고개를 위아래로 끄덕인 각도(도) — 떠먹여주기(스테이지10)의 "턱 당겨 꿀꺽" 판정용
  hasPitch: false,  // 이번 프레임에 고개 각도를 받았는가(못 받으면 코끝 높이로 대신 판정)
  nose: { x: 0, y: 0 }, // 코끝(1번 점) 위치(영상 기준 0~1) — 고개를 "아래로" 숙였는지 방향을 확인하는 데 씀
};

// 입술 안쪽 둘레의 점 번호 20개 — 데스크톱에서 검증된 tongue_color_test.py의 목록을 그대로 가져옴
// (이 점들을 순서대로 이으면 "입 안"을 감싸는 다각형이 됨)
const INNER_LIP = [78, 95, 88, 178, 87, 14, 317, 402, 318, 324,
                   308, 415, 310, 311, 312, 13, 82, 81, 80, 191];

// 20칸을 미리 만들어 둠 — 매 프레임 새로 만들지 않고 값만 바꿔 쓰려고(그래야 가볍고 빠름)
for (let i = 0; i < INNER_LIP.length; i++) {
  face.innerLip.push({ x: 0, y: 0 });             // 빈 좌표 한 칸씩 채워 넣기
}

// 두 랜드마크 점 사이의 거리(영상 기준 0~1 좌표) — 볼 너비 계산에 씀
function dist(p, q) {
  return Math.hypot(p.x - q.x, p.y - q.y);          // 가로·세로 차이로 직선 거리 계산
}

let landmarker = null;     // 얼굴 인식기(모델) 객체가 여기 담김
let video = null;          // 웹캠 <video> 요소가 여기 담김
let lastVideoTime = -1;    // 같은 영상 프레임을 두 번 분석하지 않기 위한 기록

// ① 얼굴 인식 모델 미리 내려받기
//    페이지가 열리자마자 백그라운드로 받아두면, 시작 버튼을 눌렀을 때 빨리 시작됨
const modelPromise = (async () => {
  // 모델 실행에 필요한 프로그램 묶음(wasm)을 CDN에서 가져옴
  const fileset = await FilesetResolver.forVisionTasks(
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
  );
  // 얼굴 랜드마커(인식기) 만들기
  return FaceLandmarker.createFromOptions(fileset, {
    baseOptions: {
      // 얼굴 인식 모델 파일 주소(구글 제공)
      modelAssetPath: "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
      delegate: "GPU",              // 그래픽카드로 빠르게 계산
    },
    runningMode: "VIDEO",           // 동영상(웹캠) 모드로 동작
    numFaces: 1,                    // 얼굴은 1명만 찾기(가볍고 빠르게)
    outputFaceBlendshapes: true,    // 표정 점수 받기(입 벌림 등) ← 우리 게임의 핵심!
    // ★머리 자세(4×4 행렬) 받기 — 떠먹여주기(스테이지10)의 "턱 당겨 꿀꺽"을 재려면 꼭 필요합니다.
    //   표정 점수에는 "고개를 얼마나 숙였나"가 없어서, 이 행렬에서 각도를 꺼내 씁니다(옛 데스크톱판에서 검증된 방식)
    outputFacialTransformationMatrixes: true,
  });
})().catch((e) => {
  console.error("얼굴 모델 로드 실패:", e);   // 실패하면 콘솔에 이유를 남김
  return null;                                // 실패 표시로 null 반환
});

// ② 웹캠 켜기 — 반드시 "버튼 클릭" 안에서 불러야 권한 팝업이 뜸
export async function startCamera(videoEl) {
  video = videoEl;                                  // 전달받은 <video> 요소 기억해두기
  // 브라우저에 "카메라 쓸게요" 요청 (소리는 안 씀)
  const stream = await navigator.mediaDevices.getUserMedia({
    video: { width: { ideal: 1280 }, height: { ideal: 720 } }, // HD 화질 요청 — 전체 화면(스테이지3)에서도 선명하게. ideal = 카메라가 지원 못 하면 가장 가까운 크기로 자동 선택
    audio: false,                                   // 마이크는 사용 안 함
  });
  video.srcObject = stream;                         // 웹캠 영상을 <video>에 연결
  await video.play();                               // 영상 재생 시작
  landmarker = await modelPromise;                  // 미리 받아둔 모델이 완성될 때까지 기다림
  if (!landmarker) {                                // 모델을 못 받았으면
    throw new Error("얼굴 인식 모델을 불러오지 못했어요"); // 오류를 던져서 호출한 쪽에 알림
  }
  face.ready = true;                                // "준비 완료" 표시
}

// ③ 얼굴 분석 — 게임 루프에서 매 프레임(초당 약 60번) 호출됨
export function updateFace(now) {
  if (!face.ready) return;                          // 아직 준비 전이면 아무것도 안 함
  if (video.currentTime === lastVideoTime) return;  // 새 영상 프레임이 아직 안 왔으면 건너뜀(중복 분석 방지)
  lastVideoTime = video.currentTime;                // 이번 프레임의 시간을 기록

  const result = landmarker.detectForVideo(video, now); // 이번 프레임에서 얼굴 찾기!

  // 얼굴을 못 찾았으면 "안 보임"으로 표시하고 끝
  if (!result.faceLandmarks || result.faceLandmarks.length === 0) {
    face.visible = false;                           // 얼굴 안 보임
    face.lm = null;                                 // 원본 좌표도 없음(혀 위아래 모델이 헛짚지 않게)
    face.hasPitch = false;                          // 고개 각도도 없음(떠먹여주기가 헛짚지 않게)
    return;                                         // 여기서 종료
  }
  face.visible = true;                              // 얼굴 찾음!

  // 입 중심 위치 저장 — 13번(윗입술 안쪽)과 14번(아랫입술 안쪽) 점의 한가운데
  const lm = result.faceLandmarks[0];               // 첫 번째(유일한) 얼굴의 좌표 목록(478개 점)
  face.lm = lm;                                     // 원본 좌표 목록 그대로 내보내기(러너의 혀 위아래 모델이 씀)
  face.mouth.x = (lm[13].x + lm[14].x) / 2;         // 입 중심의 가로 위치(0~1, 영상 기준)
  face.mouth.y = (lm[13].y + lm[14].y) / 2;         // 입 중심의 세로 위치(0~1, 영상 기준)
  face.mouth.has = true;                            // 좌표를 받았다고 표시

  // 입술 안쪽 둘레 20개 점 저장 — 이 점들로 "입 안" 다각형을 만들어 그 안의 색을 검사함(혀 인식용)
  for (let i = 0; i < INNER_LIP.length; i++) {      // 20개 점을 하나씩 보면서
    const p = lm[INNER_LIP[i]];                     // 그 번호의 얼굴 점 좌표를 꺼내서
    face.innerLip[i].x = p.x;                       // 가로 위치(0~1) 갱신
    face.innerLip[i].y = p.y;                       // 세로 위치(0~1) 갱신
  }
  face.hasLip = true;                               // 입 안 좌표를 받았다고 표시

  // 볼 너비 저장 — 볼 아래쪽 너비 3곳을 재서 평균(데스크톱 stage_game.py에서 검증된 방식 그대로)
  const fh = dist(lm[10], lm[152]);                 // 얼굴 세로 길이(이마 10 ~ 턱 152) = 사람·거리 무관하게 만드는 기준
  if (fh > 0) {                                     // 0으로 나누는 사고 방지
    const a = dist(lm[61], lm[135]) / fh;           // ① 왼쪽 입꼬리(61) ~ 왼쪽 턱선(135)
    const b = dist(lm[291], lm[364]) / fh;          // ② 오른쪽 입꼬리(291) ~ 오른쪽 턱선(364)
    const c = dist(lm[137], lm[366]) / fh;          // ③ 양쪽 턱선 너비(137 ~ 366)
    face.cheek = (a + b + c) / 3;                   // 세 값의 평균 = 볼 너비 점수(부풀리면 커짐)
  }

  // ★코끝 위치 저장 — 고개를 "아래로" 숙였는지 방향을 확인하는 데 씁니다(1번 점 = 코끝)
  face.nose.x = lm[1].x;                            // 코끝 가로 위치(0~1)
  face.nose.y = lm[1].y;                            // 코끝 세로 위치(0~1. 고개를 숙이면 화면에서 아래로 = 값이 커짐)

  // ★고개 위아래 각도(pitch) 저장 — 떠먹여주기(스테이지10)의 "턱 당겨 꿀꺽" 판정용
  //   머리 자세 행렬(4×4)은 한 줄로 늘어선 16칸으로 오는데, 그중 [9]·[10]칸이 위아래 회전 정보예요
  //   (옛 데스크톱판 stage_game.py의 atan2(-matrix[2][1], matrix[2][2])와 같은 계산 — 검증된 식 그대로)
  const mats = result.facialTransformationMatrixes;  // 머리 자세 행렬 목록
  if (mats && mats.length > 0 && mats[0].data) {     // 이번 프레임에 행렬을 받았으면
    const m = mats[0].data;                          // 16칸짜리 숫자 목록
    face.pitch = Math.atan2(-m[9], m[10]) * 180 / Math.PI; // 라디안 → 도(度)로 바꿔서 저장
    face.hasPitch = true;                            // 각도를 받았다고 표시
  } else {                                           // 못 받았으면(기기·모델에 따라 없을 수 있음)
    face.hasPitch = false;                           // 표시만 해 둠 — 그때는 코끝 높이로 대신 판정합니다
  }

  // 표정 점수들을 face.blend에 저장 (예: jawOpen, mouthSmile, mouthPucker …)
  if (result.faceBlendshapes && result.faceBlendshapes.length > 0) {
    for (const c of result.faceBlendshapes[0].categories) { // 표정 항목을 하나씩 돌면서
      face.blend[c.categoryName] = c.score;         // 이름별로 0~1 점수 기록
    }
  }
}
