# Avatar Mode — 현재 구현 상태

## 개요

사용자가 아바타 모드를 켜면, 영상에서 **사람 영역을 검정 실루엣**으로 대체하고 그 위에 **얼굴 특징(눈·코·입·눈썹·볼)** 을 표정에 맞게 그린다.

---

## 사용 모델 (MediaPipe tasks-vision)

| 모델 | 용도 | 출력 |
|------|------|------|
| `face_landmarker` (float16) | 얼굴 랜드마크 + 표정 | 478개 3D 랜드마크, 52개 블렌드쉐이프 |
| `selfie_segmenter` (float16) | 사람/배경 분리 | confidence mask |

두 모델 모두 `GPU` delegate, `VIDEO` 모드로 실행. 감지는 ~15 fps.

---

## 렌더링 파이프라인 (매 프레임)

```
Step 1: 원본 영상 캔버스에 그리기
Step 2: 사람 영역 → 검정 실루엣 + 흰 외곽선
Step 3: 얼굴 특징 오버레이 (눈썹 → 눈 → 코 → 입 → 볼)
```

### Step 2 상세 — 실루엣

- **임계값** `PERSON_THR = 0.45`: confidence > THR이면 사람 픽셀로 판단
- **내부**: confidence에 따라 검정으로 페이드 (THR → THR+0.2 구간에서 선형)
- **외곽선**: 마스크 공간에서 `OUTLINE_RADIUS = 2` px 다일레이션 → 흰색 링
- **정확도 향상**: 이전 프레임과 `MASK_LERP = 0.5` 비율로 템포럴 블렌딩 (엣지 떨림 감소)
- 외곽선 마스크는 15 fps 감지 시점에 미리 계산 → 렌더링 루프는 배열 조회만

### Step 3 상세 — 얼굴 특징

모든 위치는 실제 랜드마크 좌표 사용 (추정 아님).

#### 눈썹
- 랜드마크: 좌측 inner=55 / peak=105 / outer=46, 우측 inner=285 / peak=334 / outer=276
- 3포인트 이차 베지어로 아치 형태
- `browUp`: 전체 위로 이동
- `browDown`: inner만 크게 아래 → 화난 V자

#### 눈
- 랜드마크: 좌측 33·133·159·145, 우측 362·263·386·374
- 열린 눈: 흰 공막 타원 + 검은 동공(60%) + 흰 반사광
- `eyeWide`: 세로 반지름 최대 +55%
- `eyeSquint`: 세로 반지름 최대 −45%
- `eyeBlink > 0.5`: 아래 곡선으로 닫힘

#### 코
- 랜드마크: 코끝=4, 왼쪽 콧방울=102, 오른쪽 콧방울=331
- 두 개의 하단 반원 호 (콧구멍) + 상단 연결 곡선 (콧등)

#### 입 (우선순위 순)
| 조건 | 표현 |
|------|------|
| `jawOpen > 0.25` | 흰 타원 (벌린 입) + 회색 치아 구분선 |
| `mouthPucker > 0.35` | 작은 원 (뽀뽀) |
| `mouthSmile > 0.3` | 아래 곡선 호 + 양쪽 딤플 점 |
| `mouthFrown > 0.3` | 위 곡선 호 (슬픔) |
| 그 외 | 직선 (중립) |

#### 볼 블러쉬
- `mouthSmile > 0.45` 또는 `cheekPuff` 시 핑크 반투명 원
- 랜드마크: 좌측=116, 우측=345

---

## 표정 블렌드쉐이프 (15개 추적)

```
eyeBlinkLeft / eyeBlinkRight
eyeWideLeft / eyeWideRight
eyeSquintLeft / eyeSquintRight
browOuterUpLeft / browOuterUpRight / browInnerUp  → browUpLeft / browUpRight
browDownLeft / browDownRight
jawOpen
mouthSmileLeft / mouthSmileRight  → mouthSmile (평균)
mouthFrownLeft / mouthFrownRight  → mouthFrown (평균)
mouthPucker
cheekPuff
```

표정 상태는 `FACE_LERP = 0.35` 비율로 매 감지마다 선형 보간.

---

## 튜닝 상수 (`useAvatarRenderer.ts` 상단)

| 상수 | 값 | 의미 |
|------|-----|------|
| `FACE_LERP` | 0.35 | 표정 스무딩 속도 (0=고정, 1=즉시) |
| `MASK_LERP` | 0.50 | 마스크 템포럴 블렌딩 비율 |
| `PERSON_THR` | 0.45 | 사람/배경 경계 confidence 임계값 |
| `OUTLINE_RADIUS` | 2 | 외곽선 두께 (마스크 픽셀, ≈5-6 캔버스 픽셀) |

---

## 파일 구조

| 파일 | 역할 |
|------|------|
| `src/hooks/useAvatarRenderer.ts` | 모델 초기화, 렌더 루프, 얼굴 특징 드로잉 |
| `src/components/VideoFrame.tsx` | 영상/아바타 캔버스 전환 |
| `src/components/ConnectedScreen.tsx` | 아바타 토글 버튼 (나 / 상대방) |
| `src/components/AvatarModeDialog.tsx` | 통화 시작 전 아바타 모드 선택 다이얼로그 |

---

## 시도했다가 제거된 방식

- **2D 픽셀 아바타**: 픽셀 블록으로 전신 그리기 → 부자연스러워 제거
- **졸라맨(스틱맨)**: PoseLandmarker로 관절 감지 후 선으로 연결 → 모델 3개 동시 실행으로 무거워 제거
