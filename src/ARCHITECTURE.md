# Noop (InLoop) - 시스템 아키텍처

## 📐 전체 구조

```
┌─────────────────────────────────────────────────────────────┐
│                      Noop (InLoop)                          │
│                   우주 테마 UI Layer                          │
└─────────────────────────────────────────────────────────────┘
                            │
        ┌───────────────────┼───────────────────┐
        │                   │                   │
        ▼                   ▼                   ▼
┌──────────────┐    ┌──────────────┐    ┌──────────────┐
│  Welcome     │    │  Matching    │    │  Connected   │
│  Screen      │    │  Screen      │    │  Screen      │
└──────────────┘    └──────────────┘    └──────────────┘
                                               │
                        ┌──────────────────────┼──────────────────────┐
                        │                      │                      │
                        ▼                      ▼                      ▼
                ┌──────────────┐      ┌──────────────┐      ┌──────────────┐
                │  VideoFrame  │      │  VideoFrame  │      │ Debug Panel  │
                │   (Local)    │      │  (Remote)    │      │              │
                └──────────────┘      └──────────────┘      └──────────────┘
                        │                      │
                        └──────────┬───────────┘
                                   │
                                   ▼
                        ┌─────────────────────┐
                        │  WebRTC Service     │
                        │  (/services/        │
                        │   webrtc.ts)        │
                        └─────────────────────┘
                                   │
                ┌──────────────────┼──────────────────┐
                │                  │                  │
                ▼                  ▼                  ▼
        ┌───────────┐      ┌───────────┐      ┌───────────┐
        │ WebSocket │      │  Publish  │      │ Subscribe │
        │ Signaling │      │    PC     │      │    PC     │
        └───────────┘      └───────────┘      └───────────┘
                │                  │                  │
                │                  └────────┬─────────┘
                │                           │
                ▼                           ▼
        ┌───────────────────────────────────────────┐
        │   Signaling Server                        │
        │   VITE_WS_URL                    │
        │   - PUBLISH/SUBSCRIBE 할당                 │
        │   - Offer/Answer 중계                      │
        │   - ICE Candidate 중계                     │
        └───────────────────────────────────────────┘
                                │
                                ▼
                        ┌───────────────┐
                        │  STUN Server  │
                        │  (Google)     │
                        └───────────────┘
```

## 🔄 데이터 흐름

### 1. 초기 연결 플로우

```
User Action                WebRTC Service           Signaling Server
    │                           │                          │
    ├─ "영상 켜기" 클릭 ──────────►│                          │
    │                           ├─ getUserMedia()          │
    │                           │  (카메라/마이크)            │
    │◄─ 권한 요청 ──────────────┤                          │
    ├─ "허용" ─────────────────►│                          │
    │                           ├─ WebSocket 연결 ────────►│
    │                           │◄─ PUBLISH 메시지 ────────┤
    │                           │◄─ SUBSCRIBE 메시지 ──────┤
    │                           ├─ createOffer() ──────────►│
    │                           │  (Publisher PC)           │
    │                           │◄─ OFFER 중계 ────────────┤
    │                           ├─ createAnswer() ─────────►│
    │                           │  (Subscriber PC)          │
    │                           │◄─ ANSWER 중계 ───────────┤
    │                           ├─ ICE Gathering ──────────►│
    │                           │◄─ ICE Candidate 중계 ────┤
    │◄─ 연결 완료! ──────────────┤                          │
```

### 2. 순환 매칭 구조

```
사용자 A (UUID: aaa...)
  ├─ Publishing to → 사용자 B (UUID: bbb...)
  └─ Subscribing from ← 사용자 C (UUID: ccc...)

사용자 B (UUID: bbb...)
  ├─ Publishing to → 사용자 C (UUID: ccc...)
  └─ Subscribing from ← 사용자 A (UUID: aaa...)

사용자 C (UUID: ccc...)
  ├─ Publishing to → 사용자 A (UUID: aaa...)
  └─ Subscribing from ← 사용자 B (UUID: bbb...)

결과: A → B → C → A (순환 완성!)
```

## 📦 컴포넌트 계층 구조

```
App.tsx (Root)
│
├─ SpaceBackground (배경)
├─ MobiusLoop (뫼비우스 띠 애니메이션)
├─ DebugPanel (디버그 정보)
├─ HelpButton (도움말)
├─ CameraPermissionDialog (권한 다이얼로그)
│
└─ AnimatePresence (화면 전환)
    │
    ├─ WelcomeScreen
    │   ├─ NoopGlassTextLogo (3D 유리 로고)
    │   ├─ NoopLogo (원형 로고)
    │   ├─ ParticleEffect (파티클)
    │   └─ Button (시작 버튼)
    │
    ├─ MatchingScreen
    │   └─ 회전 애니메이션
    │
    ├─ ConnectedScreen
    │   ├─ VideoFrame (로컬)
    │   │   └─ video (MediaStream)
    │   ├─ VideoFrame (원격)
    │   │   └─ video (MediaStream)
    │   ├─ 순환 구조 시각화
    │   └─ Button (연결 종료)
    │
    └─ DisconnectedScreen
        ├─ Button (재매칭)
        └─ Button (나가기)
```

## 🎯 상태 관리

```
App State Flow:
┌──────────┐
│ welcome  │ ─시작하기→ ┌──────────┐
└──────────┘            │ matching │
     ↑                  └──────────┘
     │                       │
   나가기                   매칭 완료
     │                       ↓
┌──────────────┐      ┌───────────┐
│ disconnected │←연결종료│ connected │
└──────────────┘      └───────────┘
     │                       ↑
     └─────── 재매칭 ─────────┘
```

## 🔌 WebRTC 연결 상태

```
disconnected
    │
    ▼ (connect 호출)
connecting
    │
    ├─ WebSocket 연결
    ├─ getUserMedia
    ├─ PeerConnection 생성
    ├─ Offer/Answer 교환
    └─ ICE 협상
    │
    ▼ (연결 성공)
connected
    │
    ├─ 미디어 스트리밍
    └─ 양방향 통신
    │
    ▼ (disconnect 호출 또는 에러)
disconnected
```

## 💾 데이터 구조

### WebRTC Service State
```typescript
{
  ws: WebSocket | null,
  publishPC: RTCPeerConnection | null,
  subscribePC: RTCPeerConnection | null,
  myId: string | null,
  publisherId: string | null,    // 내가 수신하는 상대
  subscriberId: string | null,   // 내가 송신하는 상대
  localStream: MediaStream | null,
  pendingIce: Map<string, RTCIceCandidateInit[]>,
  pendingOffers: Map<string, SignalMessage>
}
```

### App State
```typescript
{
  appState: 'welcome' | 'matching' | 'connected' | 'disconnected',
  onlineUsers: number,
  sendingTo: string,
  receivingFrom: string,
  localStream: MediaStream | null,
  remoteStream: MediaStream | null,
  myId: string,
  connectionState: ConnectionState,
  showPermissionDialog: boolean
}
```

## 🔐 시그널링 메시지 구조

### SignalMessage
```typescript
interface SignalMessage {
  type: 'PUBLISH' | 'SUBSCRIBE' | 'OFFER' | 'ANSWER' | 'ICE' | 'LEAVE' | 'ERROR';
  myId?: string;      // 송신자 ID
  targetId?: string;  // 수신자 ID
  data?: string;      // JSON 직렬화된 페이로드
}
```

### 예시: OFFER 메시지
```json
{
  "type": "OFFER",
  "myId": "550e8400-e29b-41d4-a716-446655440000",
  "targetId": "660e8400-e29b-41d4-a716-446655440001",
  "data": "{\"sdp\":\"v=0\\r\\no=...\",\"type\":\"offer\"}"
}
```

## 🛠️ 기술 스택

### Frontend
- **React** - UI 프레임워크
- **TypeScript** - 타입 안전성
- **Tailwind CSS** - 스타일링
- **Motion (Framer Motion)** - 애니메이션
- **Lucide React** - 아이콘

### WebRTC
- **RTCPeerConnection** - P2P 연결
- **getUserMedia** - 미디어 스트림
- **WebSocket** - 시그널링
- **STUN** - NAT 통과

### 서버 (제공됨)
- **WebSocket Server** - VITE_WS_URL
- **Signaling Protocol** - 커스텀 JSON 메시지

## 📊 성능 고려사항

### 최적화
- ✅ ICE candidate 버퍼링
- ✅ Offer/Answer 버퍼링
- ✅ 스트림 재사용
- ✅ 연결 정리 (cleanup)

### 제한사항
- ⚠️ 동시 접속자 수 (서버 의존)
- ⚠️ 네트워크 대역폭
- ⚠️ NAT 통과 (STUN만 사용)

### 개선 가능
- 📈 TURN 서버 추가
- 📈 비디오 코덱 최적화
- 📈 적응형 비트레이트
- 📈 연결 재시도 로직

---

**작성일**: 2025-11-25  
**버전**: 1.0.0  
**상태**: ✅ Production Ready (기본 기능)
