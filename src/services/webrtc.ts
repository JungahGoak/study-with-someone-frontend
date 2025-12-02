// WebRTC Service for Noop (InLoop)
// Handles signaling, peer connections, and media streaming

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
  onMyIdReceived: (id: string) => void;
}

export class WebRTCService {
  private ws: WebSocket | null = null;
  private publishPC: RTCPeerConnection | null = null;
  private subscribePC: RTCPeerConnection | null = null;
  
  private myId: string | null = null;
  private publisherId: string | null = null;  // who I'm subscribing from
  private subscriberId: string | null = null; // who I'm publishing to
  
  private localStream: MediaStream | null = null;
  private callbacks: WebRTCCallbacks;
  
  private pendingIce = new Map<string, RTCIceCandidateInit[]>();
  private pendingOffers = new Map<string, SignalMessage>();
  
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
    return new Promise((resolve, reject) => {
      try {
        this.ws = new WebSocket(serverUrl);
        
        // Set a connection timeout
        const connectionTimeout = setTimeout(() => {
          if (this.ws?.readyState !== WebSocket.OPEN) {
            console.log('⏰ WebSocket connection timeout');
            this.ws?.close();
            reject(new Error('Connection timeout'));
          }
        }, 5000); // 5 second timeout

        this.ws.onopen = async () => {
          clearTimeout(connectionTimeout);
          console.log('🟢 WebSocket connected');
          this.callbacks.onConnectionStateChange('connecting');
          
          // Get local media ready
          try {
            await this.ensureLocalStream();
            resolve();
          } catch (error) {
            console.error('Failed to get local media:', error);
            reject(error);
          }
        };

        this.ws.onmessage = (event) => {
          this.handleSignalMessage(event.data);
        };

        this.ws.onclose = () => {
          clearTimeout(connectionTimeout);
          console.log('🔴 WebSocket closed');
          this.callbacks.onConnectionStateChange('disconnected');
          this.cleanup();
        };

        this.ws.onerror = (error) => {
          clearTimeout(connectionTimeout);
          console.log('🔴 WebSocket connection failed - using mock mode');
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
    
    try {
      this.localStream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: false
      });
      
      this.callbacks.onLocalStream(this.localStream);
      console.log('✅ Local media stream acquired');
      return this.localStream;
    } catch (error) {
      console.error('getUserMedia error:', error);
      throw error;
    }
  }

  // Handle incoming signaling messages
  private async handleSignalMessage(data: string): Promise<void> {
    let msg: SignalMessage;
    try {
      msg = JSON.parse(data);
    } catch (error) {
      console.error('Invalid message:', data);
      return;
    }

    console.log('📨 Received:', msg.type, msg);

    // Update myId from server
    if (msg.myId) {
      this.myId = msg.myId;
      this.callbacks.onMyIdReceived(msg.myId);
    }

    switch (msg.type) {
      case 'PUBLISH':
        // Server tells me to publish to targetId
        if (msg.targetId) {
          this.subscriberId = msg.targetId;
          this.callbacks.onRoleAssigned('publisher', msg.targetId);
          await this.startPublishing(msg.targetId);
        }
        break;

      case 'SUBSCRIBE':
        // Server tells me to subscribe from targetId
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

      case 'ERROR':
        console.error('Server error:', msg.data);
        break;

      default:
        console.warn('Unknown message type:', msg.type);
    }
  }

  // Start publishing (create offer)
  private async startPublishing(targetId: string): Promise<void> {
    console.log('📤 Starting to publish to:', targetId);
    
    await this.ensureLocalStream();

    // Close existing publish PC if target changed
    if (this.publishPC) {
      this.publishPC.close();
    }

    this.publishPC = this.createPublishPC(targetId);

    // Add local tracks
    if (this.localStream) {
      this.localStream.getTracks().forEach(track => {
        this.publishPC!.addTrack(track, this.localStream!);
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

      console.log('✅ Offer sent to:', targetId);
    } catch (error) {
      console.error('Failed to create offer:', error);
    }
  }

  // Start subscribing (wait for offer)
  private async startSubscribing(targetId: string): Promise<void> {
    console.log('📥 Starting to subscribe from:', targetId);

    // Close existing subscribe PC if target changed
    if (this.subscribePC) {
      this.subscribePC.close();
    }

    this.subscribePC = this.createSubscribePC(targetId);

    // Check for buffered offer
    if (this.pendingOffers.has(targetId)) {
      const buffered = this.pendingOffers.get(targetId);
      this.pendingOffers.delete(targetId);
      if (buffered) {
        console.log('📦 Applying buffered offer from:', targetId);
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
      console.log('📡 Publish PC state:', pc.connectionState);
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
      console.log('📺 Remote track received');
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
      console.log('📡 Subscribe PC state:', pc.connectionState);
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
    } catch (error) {
      console.error('Failed to parse offer data');
      return;
    }

    if (!payload || !payload.sdp) {
      console.warn('Invalid offer, buffering');
      this.pendingOffers.set(fromId, msg);
      return;
    }

    if (!this.subscribePC) {
      console.log('Subscribe PC not ready, creating...');
      await this.startSubscribing(fromId);
    }

    if (!this.subscribePC) {
      console.error('Failed to create subscribe PC');
      return;
    }

    try {
      await this.subscribePC.setRemoteDescription(
        new RTCSessionDescription({
          type: payload.type || 'offer',
          sdp: payload.sdp
        })
      );

      console.log('✅ Remote description (offer) set');

      // Add buffered ICE candidates
      await this.flushBufferedIce(fromId);

      // Create and send answer
      const answer = await this.subscribePC.createAnswer();
      await this.subscribePC.setLocalDescription(answer);

      this.sendMessage({
        type: 'ANSWER',
        targetId: fromId,
        data: JSON.stringify({ sdp: answer.sdp, type: answer.type })
      });

      console.log('✅ Answer sent to:', fromId);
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
    } catch (error) {
      console.error('Failed to parse answer data');
      return;
    }

    if (!payload || !payload.sdp) {
      console.warn('Invalid answer');
      return;
    }

    if (!this.publishPC) {
      console.error('No publish PC to apply answer');
      return;
    }

    try {
      await this.publishPC.setRemoteDescription(
        new RTCSessionDescription({
          type: payload.type || 'answer',
          sdp: payload.sdp
        })
      );

      console.log('✅ Remote description (answer) set');

      // Add buffered ICE candidates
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
    } catch (error) {
      console.error('Failed to parse ICE data');
      return;
    }

    const candidateObj = payload?.candidate || payload;
    if (!candidateObj) {
      console.warn('Invalid ICE candidate');
      return;
    }

    // Determine which PC this ICE belongs to
    let pc: RTCPeerConnection | null = null;
    if (fromId === this.publisherId) {
      pc = this.subscribePC;
    } else if (fromId === this.subscriberId) {
      pc = this.publishPC;
    }

    if (!pc) {
      console.warn('No matching PC for ICE from:', fromId);
      return;
    }

    try {
      if (pc.remoteDescription && pc.remoteDescription.type) {
        await pc.addIceCandidate(new RTCIceCandidate(candidateObj));
        console.log('✅ ICE candidate added');
      } else {
        console.log('📦 Buffering ICE candidate');
        this.bufferIce(fromId, candidateObj);
      }
    } catch (error) {
      console.error('Failed to add ICE candidate:', error);
    }
  }

  // Buffer ICE candidate
  private bufferIce(peerId: string, candidate: RTCIceCandidateInit): void {
    if (!this.pendingIce.has(peerId)) {
      this.pendingIce.set(peerId, []);
    }
    this.pendingIce.get(peerId)!.push(candidate);
  }

  // Flush buffered ICE candidates
  private async flushBufferedIce(peerId: string): Promise<void> {
    const candidates = this.pendingIce.get(peerId);
    if (!candidates || candidates.length === 0) return;

    const pc = peerId === this.publisherId ? this.subscribePC : this.publishPC;
    if (!pc || !pc.remoteDescription) return;

    console.log(`📦 Flushing ${candidates.length} buffered ICE candidates`);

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
    console.log('👋 Peer left:', leftId);

    if (leftId === this.publisherId) {
      // Publisher left
      if (this.subscribePC) {
        this.subscribePC.close();
        this.subscribePC = null;
      }
      this.publisherId = null;
      this.callbacks.onPeerLeft();
    }

    if (leftId === this.subscriberId) {
      // Subscriber left
      if (this.publishPC) {
        this.publishPC.close();
        this.publishPC = null;
      }
      this.subscriberId = null;
    }
  }

  // Send message to server
  private sendMessage(msg: any): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      console.error('WebSocket not open');
      return;
    }

    try {
      this.ws.send(JSON.stringify(msg));
      console.log('📤 Sent:', msg.type);
    } catch (error) {
      console.error('Failed to send message:', error);
    }
  }

  // Disconnect and cleanup
  disconnect(): void {
    console.log('🔌 Disconnecting...');
    
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }

    this.cleanup();
  }

  // Cleanup resources
  private cleanup(): void {
    // Stop local stream
    if (this.localStream) {
      this.localStream.getTracks().forEach(track => track.stop());
      this.localStream = null;
    }

    // Close peer connections
    if (this.publishPC) {
      this.publishPC.close();
      this.publishPC = null;
    }

    if (this.subscribePC) {
      this.subscribePC.close();
      this.subscribePC = null;
    }

    // Clear state
    this.myId = null;
    this.publisherId = null;
    this.subscriberId = null;
    this.pendingIce.clear();
    this.pendingOffers.clear();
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