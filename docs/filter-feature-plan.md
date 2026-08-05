# 선글라스/옷 필터 기능 구현 계획

## 확정 사항 (2026-06-16)

| 항목 | 결정 |
|------|------|
| 적용 대상 | 내 영상(Me) |
| 상대방 전송 | ✅ 필터된 영상을 WebRTC로 전송 |
| 옷 디자인 | 단색 픽셀 아트 티셔츠 |
| UI 위치 | 하단 컨트롤 바 (타이머 위) |

---

## 기술 스택

| 역할 | 도구 |
|------|------|
| 얼굴 감지 (선글라스) | MediaPipe FaceLandmarker (`@mediapipe/tasks-vision`) |
| 포즈 감지 (옷) | MediaPipe PoseLandmarker lite |
| 오버레이 렌더링 | HTML Canvas API (픽셀 아트 스타일) |
| WebRTC 트랙 교체 | `RTCRtpSender.replaceTrack()` + `canvas.captureStream()` |

---

## 변경 파일 목록

### 신규 파일
```
src/components/FilteredVideo.tsx    ← 캔버스 기반 필터 영상 렌더러
src/components/FilterControls.tsx   ← 선글라스/옷 토글 버튼 UI
```

### 수정 파일
```
src/services/webrtc.ts          ← replaceVideoTrack() 메서드 추가
src/App.tsx                     ← onFilteredTrack 콜백 + webrtcRef 연결
src/components/ConnectedScreen.tsx  ← 필터 상태 관리 + FilterControls
src/components/VideoFrame.tsx   ← 필터 활성 시 FilteredVideo 사용
```

---

## 아키텍처 흐름

```
필터 OFF (기본)
  → VideoFrame: <video> 태그 (현재와 동일, 오버헤드 없음)
  → WebRTC: 원본 카메라 스트림 전송

필터 ON
  [화면 표시]
  → VideoFrame → FilteredVideo 렌더링
  → FilteredVideo: 숨겨진 <video>(카메라) + 보이는 <canvas>(결과)
  → requestAnimationFrame 루프:
      1. canvas에 카메라 프레임 복사
      2. MediaPipe 모델로 얼굴/포즈 감지
      3. 선글라스/옷 오버레이를 canvas에 그림

  [WebRTC 전송]
  → FilteredVideo가 canvas.captureStream(30) 호출
  → 캔버스 스트림의 videoTrack을 onFilteredTrack 콜백으로 App.tsx에 전달
  → App.tsx → webrtcRef.current.replaceVideoTrack(canvasTrack) 호출
  → RTCRtpSender.replaceTrack()으로 송출 트랙 교체 (재협상 없음)

필터 OFF (재해제)
  → onFilteredTrack(null) 콜백 호출
  → App.tsx → 원본 카메라 트랙으로 복원
```

---

## 각 컴포넌트 상세

### FilteredVideo.tsx

```
Props:
  - stream: MediaStream       ← 원본 카메라 스트림
  - filters: { sunglasses: boolean; outfit: boolean }
  - onCanvasStream: (stream: MediaStream | null) => void

내부 구조:
  - <video> (hidden) : 원본 스트림 재생
  - <canvas> (visible, w-full h-full) : 출력

모델 로딩:
  - 필터 최초 ON 시 CDN에서 로드
  - FaceLandmarker (~4MB) / PoseLandmarker lite (~2MB)
  - 로딩 중: "AI 분석 중..." 오버레이

렌더 루프:
  - requestAnimationFrame으로 매 프레임:
    1. ctx.drawImage(video) → 카메라 프레임 그리기
    2. faceLandmarker.detectForVideo() → 얼굴 랜드마크
    3. poseLandmarker.detectForVideo() → 포즈 랜드마크
    4. drawSunglasses() / drawOutfit() 호출

언마운트 시:
  - rAF 취소, MediaPipe 모델 close(), onCanvasStream(null) 호출
```

### 선글라스 오버레이 (drawSunglasses)

얼굴 랜드마크 활용:
| 인덱스 | 용도 |
|--------|------|
| 33, 133 | 왼쪽 눈 좌우 끝 |
| 362, 263 | 오른쪽 눈 좌우 끝 |
| 234, 454 | 얼굴 폭 기준점 (temple) |
| 159, 386 | 눈 높이 기준 |

그리기:
- 얼굴 기울기(`Math.atan2`)로 ctx 회전 → 고개 기울어도 안경이 따라감
- 왼/오른쪽 렌즈: 진한 사각형 (`rgba(10,10,30,0.88)`)
- 브릿지: 두 렌즈 연결 막대
- 흰색 픽셀 테두리 + 렌즈 하이라이트

### 옷 오버레이 (drawOutfit)

포즈 랜드마크 활용:
| 인덱스 | 용도 |
|--------|------|
| 11, 12 | 어깨 (좌/우) |
| 23, 24 | 엉덩이 (좌/우) |
| 13, 14 | 팔꿈치 (소매 방향) |

그리기:
- 몸통: 어깨~엉덩이 사각형 (`#e84a4a` 빨간 티셔츠)
- 소매: 어깨에서 팔꿈치 방향으로 작은 사각형
- 칼라: 몸통 상단 중앙에 어두운 V형
- 흰색 픽셀 테두리

### FilterControls.tsx

```
위치: ConnectedScreen 하단 컨트롤 바에서 타이머 위

UI:
  [ 🕶 선글라스 ]  [ 👕 옷 ]
  
버튼 상태:
  OFF: 흰 테두리 + 투명 배경 (기존 pixel-border 스타일)
  ON:  흰 배경 + 검정 텍스트 (반전)
```

### WebRTCService 추가 메서드

```typescript
// 발신 비디오 트랙을 교체 (재협상 없음)
async replaceVideoTrack(newTrack: MediaStreamTrack): Promise<void>

// 원본 카메라 스트림 반환 (필터 해제 시 복원용)
getLocalStream(): MediaStream | null
```

### App.tsx 변경

```typescript
// ConnectedScreen에 콜백 추가
const handleFilteredTrack = async (track: MediaStreamTrack | null) => {
  if (track) {
    // 캔버스 트랙으로 교체
    await webrtcRef.current?.replaceVideoTrack(track);
  } else {
    // 원본 카메라 트랙으로 복원
    const originalTrack = localStream?.getVideoTracks()[0];
    if (originalTrack) {
      await webrtcRef.current?.replaceVideoTrack(originalTrack);
    }
  }
};
```

---

## Vite 설정 추가

`vite.config.ts`:
```js
optimizeDeps: {
  exclude: ['@mediapipe/tasks-vision']
}
```

---

## 설치 패키지

```bash
npm install @mediapipe/tasks-vision
```

---

## 성능 고려사항

- 필터 OFF 시 rAF 루프 완전히 중단
- PoseLandmarker는 lite 모델 사용 (속도 우선)
- 모델은 최초 1회만 로드, 재사용
- `canvas.captureStream(30)` → 30fps로 전송
