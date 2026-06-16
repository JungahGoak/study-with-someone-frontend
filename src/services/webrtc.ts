export type ConnectionRole = 'publisher' | 'subscriber' | null;
export type ConnectionState = 'disconnected' | 'connecting' | 'connected' | 'failed';

interface SignalMessage {
  type: string;
  myId?: string;
  targetId?: string;
  data?: string;
}

interface WebRTCCallbacks {
  onConnectionStateChange: (state: ConnectionState) => void;
  onRoleAssigned: (role: ConnectionRole, targetId: string) => void;
  onRemoteStream: (stream: MediaStream) => void;
  onLocalStream: (stream: MediaStream) => void;
  onPeerLeft: () => void;
}

export class WebRTCService {
  private ws: WebSocket | null = null;
  private publishPC: RTCPeerConnection | null = null;
  private subscribePC: RTCPeerConnection | null = null;

  private myId: string | null = null;
  private publisherId: string | null = null;  // who I'm subscribing from
  private subscriberId: string | null = null; // who I'm publishing to

  private localStream: MediaStream | null = null;
  private videoSender: RTCRtpSender | null = null;
  private callbacks: WebRTCCallbacks;

  private pendingIce = new Map<string, RTCIceCandidateInit[]>();
  private pendingOffers = new Map<string, SignalMessage>();

  private readonly MAX_PENDING_ICE_PER_PEER = 50;
  private readonly MAX_PENDING_PEERS = 10;

  private readonly config: RTCConfiguration = {
    iceServers: [
      { urls: "stun:stun.l.google.com:19302" },
      { urls: "stun:stun1.l.google.com:19302" }
    ]
  };

  constructor(callbacks: WebRTCCallbacks) {
    this.callbacks = callbacks;
  }

  // Connect to signaling server
  async connect(serverUrl: string): Promise<void> {
    if (this.ws && this.ws.readyState !== WebSocket.CLOSED) {
      this.ws.close();
      this.ws = null;
    }

    return new Promise((resolve, reject) => {
      try {
        this.ws = new WebSocket(serverUrl);

        const connectionTimeout = setTimeout(() => {
          if (this.ws?.readyState !== WebSocket.OPEN) {
            this.ws?.close();
            reject(new Error('Connection timeout'));
          }
        }, 5000);

        this.ws.onopen = async () => {
          clearTimeout(connectionTimeout);
          this.callbacks.onConnectionStateChange('connecting');

          try {
            await this.ensureLocalStream();
            resolve();
          } catch (error) {
            reject(error);
          }
        };

        this.ws.onmessage = (event) => {
          this.handleSignalMessage(event.data);
        };

        this.ws.onclose = () => {
          clearTimeout(connectionTimeout);
          this.callbacks.onConnectionStateChange('disconnected');
          this.cleanup();
        };

        this.ws.onerror = () => {
          clearTimeout(connectionTimeout);
          reject(new Error('WebSocket connection failed'));
        };
      } catch (error) {
        reject(error);
      }
    });
  }

  // Ensure local stream is available
  private async ensureLocalStream(): Promise<MediaStream> {
    if (this.localStream) return this.localStream;

    this.localStream = await navigator.mediaDevices.getUserMedia({
      video: true,
      audio: false
    });

    this.callbacks.onLocalStream(this.localStream);
    return this.localStream;
  }

  // Handle incoming signaling messages
  private async handleSignalMessage(data: string): Promise<void> {
    let msg: SignalMessage;
    try {
      msg = JSON.parse(data);
    } catch {
      return;
    }

    if (msg.myId) {
      this.myId = msg.myId;
    }

    switch (msg.type) {
      case 'PUBLISH':
        if (msg.targetId) {
          this.subscriberId = msg.targetId;
          this.callbacks.onRoleAssigned('publisher', msg.targetId);
          await this.startPublishing(msg.targetId);
        }
        break;

      case 'SUBSCRIBE':
        if (msg.targetId) {
          this.publisherId = msg.targetId;
          this.callbacks.onRoleAssigned('subscriber', msg.targetId);
          await this.startSubscribing(msg.targetId);
        }
        break;

      case 'OFFER':
        await this.handleOffer(msg);
        break;

      case 'ANSWER':
        await this.handleAnswer(msg);
        break;

      case 'ICE':
        await this.handleIce(msg);
        break;

      case 'LEAVE':
        this.handleLeave(msg);
        break;
    }
  }

  // Start publishing (create offer)
  private async startPublishing(targetId: string): Promise<void> {
    await this.ensureLocalStream();

    if (this.publishPC) {
      this.publishPC.close();
    }

    this.videoSender = null;
    this.publishPC = this.createPublishPC(targetId);

    if (this.localStream) {
      this.localStream.getTracks().forEach(track => {
        const sender = this.publishPC!.addTrack(track, this.localStream!);
        if (track.kind === 'video') {
          this.videoSender = sender;
        }
      });
    }

    try {
      const offer = await this.publishPC.createOffer();
      await this.publishPC.setLocalDescription(offer);

      this.sendMessage({
        type: 'OFFER',
        targetId,
        data: JSON.stringify({ sdp: offer.sdp, type: offer.type })
      });
    } catch (error) {
      console.error('Failed to create offer:', error);
    }
  }

  // Start subscribing (wait for offer)
  private async startSubscribing(targetId: string): Promise<void> {
    if (this.subscribePC) {
      this.subscribePC.close();
    }

    this.subscribePC = this.createSubscribePC(targetId);

    if (this.pendingOffers.has(targetId)) {
      const buffered = this.pendingOffers.get(targetId);
      this.pendingOffers.delete(targetId);
      if (buffered) {
        await this.handleOffer(buffered);
      }
    }
  }

  // Create publish peer connection
  private createPublishPC(targetId: string): RTCPeerConnection {
    const pc = new RTCPeerConnection(this.config);

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        this.sendMessage({
          type: 'ICE',
          targetId,
          data: JSON.stringify({ candidate: event.candidate })
        });
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') {
        this.callbacks.onConnectionStateChange('connected');
      }
    };

    return pc;
  }

  // Create subscribe peer connection
  private createSubscribePC(targetId: string): RTCPeerConnection {
    const pc = new RTCPeerConnection(this.config);

    pc.ontrack = (event) => {
      if (event.streams && event.streams[0]) {
        this.callbacks.onRemoteStream(event.streams[0]);
      } else {
        const stream = new MediaStream([event.track]);
        this.callbacks.onRemoteStream(stream);
      }
    };

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        this.sendMessage({
          type: 'ICE',
          targetId,
          data: JSON.stringify({ candidate: event.candidate })
        });
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') {
        this.callbacks.onConnectionStateChange('connected');
      }
    };

    return pc;
  }

  // Handle offer (subscriber receives offer from publisher)
  private async handleOffer(msg: SignalMessage): Promise<void> {
    const fromId = msg.myId;
    if (!fromId) return;

    let payload: { sdp?: string; type?: string } | null;
    try {
      payload = msg.data ? JSON.parse(msg.data) : null;
    } catch {
      return;
    }

    if (!payload || !payload.sdp) {
      if (this.pendingOffers.size < this.MAX_PENDING_PEERS) {
        this.pendingOffers.set(fromId, msg);
      }
      return;
    }

    if (!this.subscribePC) {
      await this.startSubscribing(fromId);
    }

    if (!this.subscribePC) {
      console.error('Failed to create subscribe PC');
      return;
    }

    try {
      await this.subscribePC.setRemoteDescription(
        new RTCSessionDescription({
          type: 'offer',
          sdp: payload.sdp
        })
      );

      await this.flushBufferedIce(fromId);

      const answer = await this.subscribePC.createAnswer();
      await this.subscribePC.setLocalDescription(answer);

      this.sendMessage({
        type: 'ANSWER',
        targetId: fromId,
        data: JSON.stringify({ sdp: answer.sdp, type: answer.type })
      });
    } catch (error) {
      console.error('Failed to handle offer:', error);
    }
  }

  // Handle answer (publisher receives answer from subscriber)
  private async handleAnswer(msg: SignalMessage): Promise<void> {
    const fromId = msg.myId;
    if (!fromId) return;

    let payload: { sdp?: string; type?: string } | null;
    try {
      payload = msg.data ? JSON.parse(msg.data) : null;
    } catch {
      return;
    }

    if (!payload || !payload.sdp) return;

    if (!this.publishPC) {
      console.error('No publish PC to apply answer');
      return;
    }

    try {
      await this.publishPC.setRemoteDescription(
        new RTCSessionDescription({
          type: 'answer',
          sdp: payload.sdp
        })
      );

      await this.flushBufferedIce(fromId);
    } catch (error) {
      console.error('Failed to handle answer:', error);
    }
  }

  // Handle ICE candidate
  private async handleIce(msg: SignalMessage): Promise<void> {
    const fromId = msg.myId;
    if (!fromId) return;

    let payload: { candidate?: RTCIceCandidateInit } | null;
    try {
      payload = msg.data ? JSON.parse(msg.data) : null;
    } catch {
      return;
    }

    const candidateObj = payload?.candidate;
    if (!candidateObj) return;

    let pc: RTCPeerConnection | null = null;
    if (fromId === this.publisherId) {
      pc = this.subscribePC;
    } else if (fromId === this.subscriberId) {
      pc = this.publishPC;
    }

    if (!pc) return;

    try {
      if (pc.remoteDescription && pc.remoteDescription.type) {
        await pc.addIceCandidate(new RTCIceCandidate(candidateObj));
      } else {
        this.bufferIce(fromId, candidateObj);
      }
    } catch (error) {
      console.error('Failed to add ICE candidate:', error);
    }
  }

  // Buffer ICE candidate
  private bufferIce(peerId: string, candidate: RTCIceCandidateInit): void {
    if (!this.pendingIce.has(peerId)) {
      if (this.pendingIce.size >= this.MAX_PENDING_PEERS) return;
      this.pendingIce.set(peerId, []);
    }
    const buf = this.pendingIce.get(peerId)!;
    if (buf.length < this.MAX_PENDING_ICE_PER_PEER) {
      buf.push(candidate);
    }
  }

  // Flush buffered ICE candidates
  private async flushBufferedIce(peerId: string): Promise<void> {
    const candidates = this.pendingIce.get(peerId);
    if (!candidates || candidates.length === 0) return;

    const pc = peerId === this.publisherId ? this.subscribePC : this.publishPC;
    if (!pc || !pc.remoteDescription) return;

    for (const candidate of candidates) {
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (error) {
        console.error('Failed to add buffered ICE:', error);
      }
    }

    this.pendingIce.delete(peerId);
  }

  // Handle peer leaving
  private handleLeave(msg: SignalMessage): void {
    const leftId = msg.targetId;

    if (leftId === this.publisherId) {
      if (this.subscribePC) {
        this.subscribePC.close();
        this.subscribePC = null;
      }
      this.publisherId = null;
      this.callbacks.onPeerLeft();
    }

    if (leftId === this.subscriberId) {
      if (this.publishPC) {
        this.publishPC.close();
        this.publishPC = null;
      }
      this.videoSender = null;
      this.subscriberId = null;
    }
  }

  // Send message to server
  private sendMessage(msg: SignalMessage): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;

    try {
      this.ws.send(JSON.stringify(msg));
    } catch (error) {
      console.error('Failed to send message:', error);
    }
  }

  // Disconnect and cleanup
  disconnect(): void {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }

    this.cleanup();
  }

  // Cleanup resources
  private cleanup(): void {
    if (this.localStream) {
      this.localStream.getTracks().forEach(track => track.stop());
      this.localStream = null;
    }

    if (this.publishPC) {
      this.publishPC.close();
      this.publishPC = null;
    }

    this.videoSender = null;

    if (this.subscribePC) {
      this.subscribePC.close();
      this.subscribePC = null;
    }

    this.myId = null;
    this.publisherId = null;
    this.subscriberId = null;
    this.pendingIce.clear();
    this.pendingOffers.clear();
  }

  // Replace the outgoing video track without renegotiation
  async replaceVideoTrack(newTrack: MediaStreamTrack): Promise<void> {
    if (!this.videoSender) return;
    try {
      await this.videoSender.replaceTrack(newTrack);
    } catch (err) {
      console.error('Failed to replace video track:', err);
    }
  }

  getLocalStream(): MediaStream | null {
    return this.localStream;
  }

  // Get current state
  getState() {
    return {
      myId: this.myId,
      publisherId: this.publisherId,
      subscriberId: this.subscriberId,
      isPublishing: !!this.publishPC,
      isSubscribing: !!this.subscribePC,
      hasLocalStream: !!this.localStream
    };
  }
}