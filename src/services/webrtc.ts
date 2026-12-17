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
  private cameraRequest: Promise<MediaStream> | null = null;
  // undefined uses the camera, null pauses output while the filter starts.
  private outgoingTrack: MediaStreamTrack | null | undefined;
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
    this.disconnect();
    const socket = new WebSocket(serverUrl);
    this.ws = socket;

    return new Promise((resolve, reject) => {
      const fail = (error: unknown) => {
        clearTimeout(connectionTimeout);
        reject(error);
        if (this.ws === socket) this.disconnect();
      };
      const connectionTimeout = setTimeout(() => fail(new Error('Connection timeout')), 5000);

      socket.onopen = async () => {
        if (this.ws !== socket) return;
        clearTimeout(connectionTimeout);
        this.callbacks.onConnectionStateChange('connecting');
        try {
          await this.ensureLocalStream();
          if (this.ws === socket) resolve();
        } catch (error) {
          fail(error);
        }
      };

      socket.onmessage = (event) => {
        if (this.ws === socket) void this.handleSignalMessage(event.data);
      };

      socket.onclose = () => {
        clearTimeout(connectionTimeout);
        reject(new Error('Connection closed'));
        if (this.ws !== socket) return;
        this.ws = null;
        this.cleanup();
        this.callbacks.onConnectionStateChange('disconnected');
      };

      socket.onerror = () => {
        if (this.ws !== socket) return;
        fail(new Error('WebSocket connection failed'));
        this.callbacks.onConnectionStateChange('disconnected');
      };
    });
  }

  private ensureLocalStream(): Promise<MediaStream> {
    if (this.cameraRequest) return this.cameraRequest;
    const socket = this.ws;
    this.cameraRequest = navigator.mediaDevices.getUserMedia({
      video: true,
      audio: false
    }).then(stream => {
      if (!socket || this.ws !== socket || socket.readyState !== WebSocket.OPEN) {
        stream.getTracks().forEach(track => track.stop());
        throw new DOMException('Camera request cancelled', 'AbortError');
      }
      this.localStream = stream;
      this.callbacks.onLocalStream(stream);
      return stream;
    });
    return this.cameraRequest;
  }

  // Handle incoming signaling messages
  private async handleSignalMessage(data: string): Promise<void> {
    let msg: SignalMessage;
    try {
      msg = JSON.parse(data);
    } catch {
      return;
    }

    if (!msg || typeof msg.type !== 'string') return;
    if (msg.targetId != null && typeof msg.targetId !== 'string') return;
    if (msg.myId != null && typeof msg.myId !== 'string') return;
    if (msg.data != null && typeof msg.data !== 'string') return;

    if (msg.myId && (msg.type === 'PUBLISH' || msg.type === 'SUBSCRIBE')) {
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
    const socket = this.ws;
    const stream = await this.ensureLocalStream().catch(() => null);
    if (!stream || socket !== this.ws || this.subscriberId !== targetId) return;

    this.publishPC?.close();
    const pc = this.createPublishPC(targetId);
    this.publishPC = pc;
    const track = this.outgoingTrack === undefined ? stream.getVideoTracks()[0] : this.outgoingTrack;
    this.videoSender = track
      ? pc.addTrack(track, stream)
      : pc.addTransceiver('video', { direction: 'sendonly', streams: [stream] }).sender;

    try {
      const offer = await pc.createOffer();
      if (pc !== this.publishPC) return;
      await pc.setLocalDescription(offer);
      if (pc !== this.publishPC) return;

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
      if (pc === this.publishPC && event.candidate) {
        this.sendMessage({
          type: 'ICE',
          targetId,
          data: JSON.stringify({ candidate: event.candidate })
        });
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc === this.publishPC && pc.connectionState === 'connected') {
        this.callbacks.onConnectionStateChange('connected');
      }
    };

    return pc;
  }

  // Create subscribe peer connection
  private createSubscribePC(targetId: string): RTCPeerConnection {
    const pc = new RTCPeerConnection(this.config);

    pc.ontrack = (event) => {
      if (this.subscribePC !== pc) return;
      if (event.streams && event.streams[0]) {
        this.callbacks.onRemoteStream(event.streams[0]);
      } else {
        const stream = new MediaStream([event.track]);
        this.callbacks.onRemoteStream(stream);
      }
    };

    pc.onicecandidate = (event) => {
      if (pc === this.subscribePC && event.candidate) {
        this.sendMessage({
          type: 'ICE',
          targetId,
          data: JSON.stringify({ candidate: event.candidate })
        });
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc === this.subscribePC && pc.connectionState === 'connected') {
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

    if (typeof payload?.sdp !== 'string' || !payload.sdp) return;
    if (fromId !== this.publisherId || !this.subscribePC) {
      if (this.pendingOffers.size < this.MAX_PENDING_PEERS) {
        this.pendingOffers.set(fromId, msg);
      }
      return;
    }

    const pc = this.subscribePC;
    try {
      await pc.setRemoteDescription(
        new RTCSessionDescription({
          type: 'offer',
          sdp: payload.sdp
        })
      );

      await this.flushBufferedIce(fromId);

      if (pc !== this.subscribePC) return;
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      if (pc !== this.subscribePC) return;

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

    if (fromId !== this.subscriberId || typeof payload?.sdp !== 'string' || !payload.sdp) return;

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
    if (!leftId) return;
    this.pendingOffers.delete(leftId);
    this.pendingIce.delete(leftId);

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
      const socket = this.ws;
      this.ws = null;
      socket.close();
    }

    this.cleanup();
  }

  // Cleanup resources
  private cleanup(): void {
    this.cameraRequest = null;
    this.outgoingTrack = undefined;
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
  async replaceVideoTrack(newTrack: MediaStreamTrack | null): Promise<void> {
    this.outgoingTrack = newTrack;
    const sender = this.videoSender;
    if (!sender) return;
    try {
      await sender.replaceTrack(newTrack);
    } catch (error) {
      if (sender !== this.videoSender) return;
      this.disconnect();
      throw error;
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