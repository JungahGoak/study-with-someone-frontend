# WebRTC 시그널링 흐름

## 핵심 개념

이 서비스는 **비대칭 순환 연결** 구조입니다. A와 B가 서로를 보는 게 아니라, 각자 다른 사람의 화면을 봅니다.

```
A → B의 화면을 봄 (A는 B를 구독)
B → C의 화면을 봄 (B는 C를 구독)
C → A의 화면을 봄 (C는 A를 구독)
```

각 클라이언트는 동시에 두 역할을 가집니다.
- **Publisher**: 내 카메라를 누군가에게 보냄 → `publishPC` 사용, `subscriberId`에 상대 저장
- **Subscriber**: 누군가의 카메라를 받음 → `subscribePC` 사용, `publisherId`에 상대 저장

---

## 메시지 구조

```typescript
interface SignalMessage {
  type: string;      // 메시지 종류
  myId?: string;     // 받는 사람의 세션 ID (서버가 채워줌)
  targetId?: string; // 관련된 상대방 ID (역할에 따라 다름)
  data?: string;     // JSON 직렬화된 SDP 또는 ICE 후보
}
```

> **규칙**: 서버는 메시지를 보낼 때 `myId`에 수신자 자신의 세션 ID를 설정합니다.

---

## 전체 흐름

### 1단계 — 접속 및 카메라 준비

```
클라이언트 A                  서버
     |                         |
     |── WebSocket 연결 ──────→|
     |                         | 세션 등록
     |                         | 발행 대기열 / 구독 대기열 진입
     |                         |
     카메라 권한 요청 (getUserMedia)
     onLocalStream() 호출
```

---

### 2단계 — 역할 배정 (서버 → 클라이언트)

서버가 두 클라이언트를 매칭하면 각각에게 역할을 알려줍니다.

```
서버 → A: { type: "PUBLISH",   myId: "A", targetId: "C" }
       → A는 C에게 영상을 보내야 함
       → A.subscriberId = "C"

서버 → A: { type: "SUBSCRIBE", myId: "A", targetId: "B" }
       → A는 B의 영상을 받아야 함
       → A.publisherId = "B"
```

---

### 3단계 — Publisher 연결 수립 (OFFER → ANSWER)

```
A (Publisher → C)          서버              C (Subscriber)
       |                    |                      |
       | createOffer()      |                      |
       |── OFFER ──────────→|── OFFER ────────────→|
       |   myId: "A"        |   myId: "A"          |
       |   targetId: "C"    |   targetId: "C"      |
       |   data: SDP        |   data: SDP          |
       |                    |                      | setRemoteDescription()
       |                    |                      | createAnswer()
       |← ANSWER ──────────|← ANSWER ──────────────|
       |   myId: "A"        |   myId: "A"          |
       |   data: SDP        |   data: SDP          |
       | setRemoteDescription()                    |
```

---

### 4단계 — ICE 후보 교환

OFFER/ANSWER와 동시에 양쪽에서 ICE 후보가 교환됩니다.

```
A ── ICE { myId:"A", targetId:"C", data: candidate } ──→ 서버 ──→ C
A ←─ ICE { myId:"A", targetId:"?", data: candidate } ←── 서버 ←── C
```

**ICE 버퍼링**: `remoteDescription`이 아직 없을 때 ICE가 도착하면 `pendingIce`에 임시 저장 → SDP 설정 완료 후 `flushBufferedIce()`로 일괄 적용.

---

### 5단계 — 연결 완료

```
A                                        B
|←─────── P2P 비디오 스트림 수신 ─────────|
onRemoteStream(stream) 호출
→ remoteStream 업데이트
→ 상대방 화면 표시
```

---

### 6단계 — 상대방 퇴장 (LEAVE)

**예시**: A는 B를 구독 중, A는 C에게 발행 중인 상태에서 **B가 퇴장**

```
B가 브라우저 닫음
  → 서버: afterConnectionClosed(B) 호출
  → unregisterPeer(B)
```

B의 PeerSession 정보:
- `publishTo` = A (B는 A에게 발행 중)
- `subscribeFrom` = D (B는 D를 구독 중)

**① A에게 LEAVE 전송** (`unregisterMyPublisher`)
```
서버 → A: { type: "LEAVE", myId: "A", targetId: "B" }
```
```
A의 handleLeave():
  leftId = msg.targetId = "B"
  "B" === publisherId("B")? → true
    → subscribePC.close()
    → publisherId = null
    → onPeerLeft() 호출
    → setRemoteStream(null)
    → B의 화면 사라짐 ✅

서버: A를 위한 새 publisher 탐색 → 새 SUBSCRIBE 메시지 전송
```

**② D에게 LEAVE 전송** (`unregisterMySubscriber`)
```
서버 → D: { type: "LEAVE", myId: "D", targetId: "B" }
```
```
D의 handleLeave():
  leftId = msg.targetId = "B"
  "B" === subscriberId("B")? → true
    → publishPC.close()
    → subscriberId = null

서버: D를 위한 새 subscriber 탐색 → 새 PUBLISH 메시지 전송
```

---

## 메시지 필드 정리

| 메시지 | myId | targetId |
|--------|------|----------|
| `PUBLISH` | 나(수신자) | 내가 발행해야 할 상대 |
| `SUBSCRIBE` | 나(수신자) | 내가 구독해야 할 상대 |
| `OFFER` | 발행자(보낸 사람) | 구독자 |
| `ANSWER` | 구독자(보낸 사람) | 발행자 |
| `ICE` | 보낸 사람 | 받을 사람 |
| `LEAVE` | 나(수신자) | **퇴장한 피어** |

---

## 전체 상태 변수 요약

| 변수 | 의미 |
|------|------|
| `myId` | 서버가 배정한 나의 세션 ID |
| `publisherId` | 내가 **수신 중**인 상대 ID (`SUBSCRIBE`로 배정) |
| `subscriberId` | 내가 **발행 중**인 상대 ID (`PUBLISH`로 배정) |
| `publishPC` | 내 영상을 보내는 RTCPeerConnection |
| `subscribePC` | 상대 영상을 받는 RTCPeerConnection |