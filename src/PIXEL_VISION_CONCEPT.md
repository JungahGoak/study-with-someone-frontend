# VISION TEST - Pixel Concept 🏠

## 컨셉 변경 완료! ✅

우주 테마에서 **시력 검사(Vision Test) 픽셀 테마**로 완전히 변경되었습니다!

## 🎨 새로운 디자인

### 배경
- 시력 검사에 사용되는 **빨간 집(Red House)** 픽셀 아트를 배경으로 사용
- 원형 뷰(Binocular View) - 망원경으로 보는 듯한 느낌
- 검은 배경으로 시력 검사 느낌 강조

### 스타일
- **Press Start 2P** 픽셀 폰트 사용
- 픽셀 아트 스타일의 UI 요소
- 두꺼운 흰색 테두리 (pixel-border)
- 8비트 게임 느낌의 버튼과 인터페이스

### 색상
- 주요 색상: 빨강(#DC2626), 흰색(#FFFFFF), 검정(#000000)
- 강조 색상: 초록(접속 상태), 노랑(경고), 파랑(수신)

## 📱 화면 구성

### 1. Welcome Screen (홈 화면)
```
┌─────────────────────────┐
│    [픽셀 집 아이콘]      │
│                         │
│    VISION TEST          │
│ CAN YOU SEE THE RED     │
│       HOUSE?            │
│                         │
│  ● ONLINE: 123          │
│                         │
│   [START TEST 버튼]     │
│                         │
│  ▶ YOUR VIDEO WILL BE   │
│     SENT TO ONE PERSON  │
│  ▶ YOU WILL RECEIVE     │
│     FROM ANOTHER        │
│  ▶ EVERYONE IS          │
│     CONNECTED IN LOOP   │
└─────────────────────────┘
```

### 2. Matching Screen (매칭 중)
```
┌─────────────────────────┐
│                         │
│   [회전하는 픽셀 블록]    │
│                         │
│     MATCHING...         │
│                         │
│  CREATING LOOP          │
│    CONNECTION           │
│                         │
│      ▪ ▪ ▪             │
└─────────────────────────┘
```

### 3. Connected Screen (연결됨) - 망원경 스타일! 🔭
```
┌───────────────────────────────────────┐
│  ╭─────────╮           ╭─────────╮   │
│  │         │           │         │   │
│  │ [원형]  │           │ [원형]  │   │
│  │ 영상 1  │           │ 영상 2  │   │
│  │         │           │         │   │
│  ╰─────────╯           ╰─────────╯   │
│  ◀ RECEIVING            SENDING ▶    │
│                                      │
│  ┌──────────────────────────────┐   │
│  │ ● FROM: xxx  │  ● TO: xxx   │   │
│  └──────────────────────────────┘   │
│         [END TEST 버튼]              │
└───────────────────────────────────────┘
```

- 망원경의 두 눈(Binocular) 형태
- 원형 영상 2개만 표시
- 나머지는 모두 검은색
- 깔끔한 시력 검사 느낌

### 4. Disconnected Screen (종료)
```
┌─────────────────────────┐
│                         │
│    ┌───────┐            │
│    │   ✕   │            │
│    └───────┘            │
│                         │
│    TEST ENDED           │
│  CONNECTION CLOSED      │
│                         │
│   [NEW TEST 버튼]       │
│   [GO HOME 버튼]        │
│                         │
│ THANK YOU FOR           │
│ PARTICIPATING           │
└─────────────────────────┘
```

## 🎮 픽셀 UI 요소

### 버튼 스타일
- 두꺼운 흰색 테두리 (4-8px)
- 8비트 그림자 효과 (shadow-[8px_8px_0px_0px_...])
- 호버 시 그림자 축소 + 위치 이동 애니메이션
- Press Start 2P 폰트

### 컴포넌트
- **PixelBackground** - 빨간 집 배경 이미지
- **PixelHouseLogo** - 픽셀 집 아이콘 (로고 & 파비콘)
- **FaviconManager** - 브라우저 탭 아이콘 자동 설정

## 🖼️ 이미지 에셋

### 배경 이미지
- 경로: `figma:asset/021c7baf7d9107e7f686b0a395992492220b2f94.png`
- 설명: 시력 검사용 빨간 집 픽셀 아트 (원형 뷰 내부)

### 파비콘
- 경로: `figma:asset/6082c2eff1b2abe4b3fcf7cfb9a79dad4dd16afe.png`
- 설명: 픽셀 집 아이콘 (빨간 지붕, 흰 벽)

## 💻 기술 구현

### CSS 클래스
```css
.pixel-font {
  font-family: 'Press Start 2P', monospace;
  image-rendering: pixelated;
}

.pixel-image {
  image-rendering: pixelated;
  image-rendering: -moz-crisp-edges;
  image-rendering: crisp-edges;
}

.pixel-border {
  border-style: solid;
  image-rendering: pixelated;
}
```

### 망원경 효과
```jsx
// 원형 프레임
<div className="rounded-full overflow-hidden border-8 border-white">
  <VideoFrame isCircle={true} />
</div>
```

## 🎯 주요 변경 사항

### Before (우주 테마)
- ❌ SpaceBackground (별, 우주)
- ❌ MobiusLoop (뫼비우스 띠)
- ❌ NoopGlassTextLogo (3D 유리 텍스트)
- ❌ 보라색/파란색 그라데이션
- ❌ 둥근 비디오 프레임

### After (픽셀 테마)
- ✅ PixelBackground (빨간 집)
- ✅ PixelHouseLogo (픽셀 아이콘)
- ✅ 망원경 스타일 원형 영상 뷰
- ✅ 빨강/흰색/검정 색상
- ✅ 픽셀 폰트 및 8비트 스타일 UI

## 🎨 디자인 가이드

### 타이포그래피
- **헤딩**: Press Start 2P, 12-24px
- **본문**: Press Start 2P, 10-12px
- **작은 텍스트**: Press Start 2P, 8-10px
- 줄 간격: leading-relaxed (1.625)

### 간격
- 기본 패딩: p-4, p-6
- 버튼 높이: h-12, h-16
- 테두리 두께: border-4, border-8

### 애니메이션
- 버튼: 그림자 이동 + translate
- 로딩: 회전하는 픽셀 블록
- 깜박임: 픽셀 점 (animate-pulse)

## 🚀 WebRTC 기능 유지

모든 WebRTC 기능은 그대로 유지됩니다:
- ✅ 실시간 영상 스트리밍
- ✅ P2P 연결
- ✅ 순환 매칭 구조
- ✅ 디버그 패널
- ✅ 도움말
- ✅ 권한 관리

단, UI만 픽셀 스타일로 변경!

## 📝 파일 목록

### 새로 생성된 파일
- `/components/PixelBackground.tsx` ⭐ (수동 생성됨)
- `/components/PixelHouseLogo.tsx`
- `/components/FaviconManager.tsx`
- `/PIXEL_VISION_CONCEPT.md`

### 업데이트된 파일
- `/App.tsx` - PixelBackground 사용
- `/styles/globals.css` - 픽셀 스타일 추가
- `/components/WelcomeScreen.tsx` - 픽셀 디자인
- `/components/MatchingScreen.tsx` - 픽셀 로딩
- `/components/ConnectedScreen.tsx` - 망원경 스타일
- `/components/DisconnectedScreen.tsx` - 픽셀 스타일
- `/components/VideoFrame.tsx` - 원형 모드 추가
- `/components/DebugPanel.tsx` - 픽셀 스타일
- `/components/HelpButton.tsx` - 픽셀 스타일
- `/components/CameraPermissionDialog.tsx` - 픽셀 스타일

## 🎮 8비트 게임 느낌

전체적으로 레트로 8비트 게임 스타일을 추구합니다:
- 픽셀 폰트
- 두꺼운 테두리
- 그림자 효과
- 단순한 색상
- 픽셀아트 이미지

## 🏁 완료!

시력 검사 컨셉의 픽셀 스타일 웹 애플리케이션이 완성되었습니다!
망원경처럼 원형 영상 2개를 보면서 WebRTC 순환 연결을 경험할 수 있습니다.

**"CAN YOU SEE THE RED HOUSE?"** 🏠
