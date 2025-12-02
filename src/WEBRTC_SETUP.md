# Noop (InLoop) - WebRTC 연결 가이드

## 서버 정보
- **WebSocket URL**: VITE_WS_URL
- **프로토콜**: WebRTC (P2P) + WebSocket (시그널링)

## 연결 흐름

### 1. 초기 연결
사용자가 "시작하기" 버튼을 누르면:
1. WebSocket이 시그널링 서버에 연결
2. 로컬 미디어 스트림 (카메라/마이크) 활성화
3. 서버가 자동으로 다른 사용자와 매칭

### 2. 매칭 및 역할 할당
서버는 각 사용자에게 두 가지 역할을 동시에 할당:
- **PUBLISH**: 특정 사용자에게 내 영상 송신
- **SUBSCRIBE**: 다른 사용자로부터 영상 수신

이를 통해 순환 구조 형성: A → B → C → ... → A

### 3. WebRTC 협상
1. **Publisher** (송신자):
   - Offer 생성 및 전송
   - ICE candidate 수집 및 전송
   - Answer 수신 및 적용

2. **Subscriber** (수신자):
   - Offer 수신 및 적용
   - Answer 생성 및 전송
   - ICE candidate 수집 및 전송

### 4. 연결 완료
- P2P 연결이 성립되면 영상이 실시간으로 전송됨
- 서버는 더 이상 미디어 데이터를 중계하지 않음 (시그널링만)

## 메시지 형식

### 서버로부터 받는 메시지

#### PUBLISH
```json
{
  "type": "PUBLISH",
  "myId": "user-id",
  "targetId": "subscriber-id"
}
```
→ 이 사용자에게 내 영상을 송신하라는 명령

#### SUBSCRIBE
```json
{
  "type": "SUBSCRIBE",
  "myId": "user-id",
  "targetId": "publisher-id"
}
```
→ 이 사용자로부터 영상을 수신하라는 명령

#### OFFER
```json
{
  "type": "OFFER",
  "myId": "publisher-id",
  "data": "{\"sdp\":\"...\", \"type\":\"offer\"}"
}
```

#### ANSWER
```json
{
  "type": "ANSWER",
  "myId": "subscriber-id",
  "data": "{\"sdp\":\"...\", \"type\":\"answer\"}"
}
```

#### ICE
```json
{
  "type": "ICE",
  "myId": "peer-id",
  "data": "{\"candidate\":{...}}"
}
```

#### LEAVE
```json
{
  "type": "LEAVE",
  "targetId": "left-user-id"
}
```

### 서버로 보내는 메시지

클라이언트는 동일한 형식으로 OFFER, ANSWER, ICE 메시지를 전송합니다.

## 디버그 패널

화면 우측 하단의 "Debug" 패널을 클릭하면 다음 정보를 확인할 수 있습니다:

- **My ID**: 내 사용자 ID
- **Connection State**: WebSocket 연결 상태
- **Publishing To**: 영상을 송신하는 대상 ID
- **Subscribing From**: 영상을 수신하는 출처 ID
- **Local Stream**: 로컬 카메라 활성화 여부
- **Remote Stream**: 원격 영상 수신 여부
- **Server**: 연결된 서버 주��

## 문제 해결

### 1. WebSocket 연결 실패
- 서버 IP와 포트가 올바른지 확인
- 방화벽이 WebSocket 연결을 차단하지 않는지 확인
- 브라우저 콘솔에서 에러 메시지 확인

### 2. 카메라/마이크 권한
- 브라우저가 미디어 장치 접근 권한을 요청할 때 "허용" 선택
- HTTPS 환경에서는 자동으로 권한 요청
- HTTP 환경에서는 localhost만 허용됨

### 3. ICE 연결 실패
- STUN 서버 연결 확인 (stun.l.google.com:19302)
- NAT 환경에서는 TURN 서버가 필요할 수 있음
- ICE candidate가 정상적으로 교환되는지 확인

### 4. 영상이 보이지 않음
- 로컬 스트림이 활성화되었는지 확인
- 원격 스트림이 수신되었는지 확인
- video 요소가 정상적으로 렌더링되는지 확인
- autoPlay, playsInline 속성이 설정되었는지 확인

## 테스트 방법

### 로컬 테스트
1. 두 개의 브라우저 탭 또는 창 열기
2. 각각에서 애플리케이션 실행
3. "시작하기" 버튼 클릭
4. 서버가 자동으로 두 사용자를 매칭

### 원격 테스트
1. 다른 컴퓨터나 네트워크에서 접속
2. 동일한 방법으로 테스트
3. 방화벽 및 NAT 설정 확인

## 코드 구조

```
/services/webrtc.ts - WebRTC 로직 관리 클래스
  ├─ connect() - 서버 연결
  ├─ startPublishing() - 송신 시작
  ├─ startSubscribing() - 수신 시작
  ├─ handleOffer() - Offer 처리
  ├─ handleAnswer() - Answer 처리
  ├─ handleIce() - ICE candidate 처리
  └─ disconnect() - 연결 종료

/App.tsx - 메인 애플리케이션
  ├─ WebRTCService 초기화
  ├─ 상태 관리 (welcome/matching/connected/disconnected)
  └─ UI 이벤트 핸들러

/components/VideoFrame.tsx - 영상 표시 컴포넌트
  └─ video 요소로 MediaStream 렌더링

/components/ConnectedScreen.tsx - 연결 화면
  └─ 로컬/원격 영상 표시

/components/DebugPanel.tsx - 디버그 정보 패널
  └─ 연결 상태 및 스트림 정보 표시
```

## 주의사항

1. **보안**: 프로덕션 환경에서는 WSS (WebSocket Secure) 사용 권장
2. **권한**: 사용자가 카메라/마이크 권한을 거부하면 연결 불가
3. **브라우저 호환성**: 최신 Chrome, Firefox, Safari에서 테스트
4. **네트워크**: 방화벽이나 기업 네트워크에서 WebRTC가 차단될 수 있음
5. **리소스**: 연결 종료 시 반드시 스트림과 PeerConnection 정리

## 향후 개선사항

- [ ] TURN 서버 추가로 NAT 통과율 개선
- [ ] 화질 조절 기능
- [ ] 음소거/카메라 끄기 기능
- [ ] 채팅 기능 추가
- [ ] 연결 품질 모니터링
- [ ] 자동 재연결 로직
- [ ] 에러 처리 개선
