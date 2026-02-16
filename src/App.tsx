import { useState, useEffect, useRef } from "react";
import { PixelBackground } from "./components/PixelBackground";
import { FaviconManager } from "./components/FaviconManager";
import { WelcomeScreen } from "./components/WelcomeScreen";
import { MatchingScreen } from "./components/MatchingScreen";
import { ConnectedScreen } from "./components/ConnectedScreen";
import { ResultScreen } from "./components/ResultScreen";
import { CameraPermissionDialog } from "./components/CameraPermissionDialog";
import { AvatarModeDialog } from "./components/AvatarModeDialog";
import { HelpButton } from "./components/HelpButton";
import {
  WebRTCService,
  ConnectionState,
} from "./services/webrtc";

type AppState = "welcome" | "matching" | "connected" | "result";

const SERVER_IP = "api.study-with-someone.com";
const WS_URL = `wss://${SERVER_IP}/signal`;
const MATCHING_ANIMATION_DURATION = 2000;

export default function App() {
  const [appState, setAppState] = useState<AppState>("welcome");
  const [sendingTo, setSendingTo] = useState("");
  const [receivingFrom, setReceivingFrom] = useState("");
  const [localStream, setLocalStream] =
    useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] =
    useState<MediaStream | null>(null);
  const [showPermissionDialog, setShowPermissionDialog] =
    useState(false);
  const [showAvatarDialog, setShowAvatarDialog] = useState(false);
  const [avatarModeEnabled, setAvatarModeEnabled] = useState(false);
  const [showMeAsAvatar, setShowMeAsAvatar] = useState(false);
  const [showOtherAsAvatar, setShowOtherAsAvatar] = useState(false);
  const [testElapsedTime, setTestElapsedTime] = useState(0);

  const webrtcRef = useRef<WebRTCService | null>(null);
  const matchingTimeoutRef = useRef<number | null>(null);

  // Initialize WebRTC service
  useEffect(() => {
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('🔧 [APP] Initializing WebRTC service (once on mount)');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    
    webrtcRef.current = new WebRTCService({
      onConnectionStateChange: () => {
        // Connection state changes are handled by other callbacks
      },
      onRoleAssigned: (role, targetId) => {
        const shortId = targetId.slice(0, 8);
        console.log('🎭 [APP] Role assigned:', role, 'Target:', shortId);
        if (role === "publisher") {
          setSendingTo(shortId);
        } else if (role === "subscriber") {
          setReceivingFrom(shortId);
        }
      },
      onRemoteStream: (stream) => {
        console.log('📺 [APP] Remote stream received');
        setRemoteStream(stream);
      },
      onLocalStream: (stream) => {
        console.log('📹 [APP] Local stream received');
        setLocalStream(stream);
      },
      onPeerLeft: () => {
        console.log('👋 [APP] Peer left, resetting remote stream');
        // Reset remote stream when peer disconnects, stay on ConnectedScreen
        setRemoteStream(null);
      },
      onMyIdReceived: (id) => {
        console.log('🆔 [APP] My ID received:', id);
      },
    });

    console.log('✅ [APP] WebRTC service initialized');

    return () => {
      console.log('🧹 [APP] Cleaning up WebRTC service (component unmount)');
      webrtcRef.current?.disconnect();
    };
  }, []); // Empty dependency array - only initialize once!

  const isPermissionError = (error: unknown): boolean =>
    error instanceof Error &&
    (error.name === "NotAllowedError" ||
      error.name === "PermissionDeniedError" ||
      error.message.includes("Permission"));

  const connectAndTransition = async () => {
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('🚀 [APP] Starting connection process...');
    console.log('🚀 [APP] Target URL:', WS_URL);
    console.log('━━━━━���━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    
    try {
      console.log('📞 [APP] Calling webrtc.connect()...');
      await webrtcRef.current?.connect(WS_URL);
      
      console.log('✅ [APP] WebSocket connection established!');
      console.log('⏱️ [APP] Transitioning to connected screen in', MATCHING_ANIMATION_DURATION, 'ms');

      matchingTimeoutRef.current = window.setTimeout(() => {
        console.log('✅ [APP] Transition to connected screen');
        setAppState("connected");
      }, MATCHING_ANIMATION_DURATION);
    } catch (error) {
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      console.error('❌ [APP] Connection failed');
      console.error('❌ [APP] Error:', error);
      console.error('❌ [APP] Error type:', (error as Error)?.name);
      console.error('❌ [APP] Error message:', (error as Error)?.message);
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      
      if (isPermissionError(error)) {
        console.log('🚫 [APP] Camera permission error detected');
        setShowPermissionDialog(true);
        setAppState("welcome");
      } else {
        console.log('⚠️ [APP] Server connection failed, continuing anyway...');
        // Fallback mode: request camera directly since WebSocket didn't trigger it
        try {
          const stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
          setLocalStream(stream);
          console.log('✅ [APP] Local stream acquired in fallback mode');
        } catch (camError) {
          if (isPermissionError(camError)) {
            setShowPermissionDialog(true);
            setAppState("welcome");
            return;
          }
          console.error('❌ [APP] Camera failed in fallback mode:', camError);
        }
        setTimeout(() => {
          console.log('⚠️ [APP] Transition to connected screen (fallback mode)');
          setAppState("connected");
        }, MATCHING_ANIMATION_DURATION);
      }
    }
  };

  const clearMatchingTimeout = () => {
    if (matchingTimeoutRef.current) {
      clearTimeout(matchingTimeoutRef.current);
      matchingTimeoutRef.current = null;
    }
  };

  const resetConnectionState = () => {
    setSendingTo("");
    setReceivingFrom("");
    setLocalStream(null);
    setRemoteStream(null);
  };

  const handleStart = async () => {
    // Show avatar mode dialog first
    setShowAvatarDialog(true);
  };

  const handleAvatarDialogConfirm = async (enableAvatarMode: boolean) => {
    setShowAvatarDialog(false);
    setAvatarModeEnabled(enableAvatarMode);
    
    // If avatar mode is enabled, turn on both toggles by default
    if (enableAvatarMode) {
      setShowMeAsAvatar(true);
      setShowOtherAsAvatar(true);
    }
    
    // Proceed with connection
    setAppState("matching");
    clearMatchingTimeout();
    await connectAndTransition();
  };

  const handlePermissionRetry = () => {
    setShowPermissionDialog(false);
    handleStart();
  };

  const handlePermissionCancel = () => {
    setShowPermissionDialog(false);
    setAppState("welcome");
  };

  const handleDisconnect = (elapsedTime: number) => {
    setTestElapsedTime(elapsedTime);
    webrtcRef.current?.disconnect();
    setAppState("result");
    resetConnectionState();
  };

  const handleResultGoHome = () => {
    webrtcRef.current?.disconnect();
    setAppState("welcome");
    resetConnectionState();
    setTestElapsedTime(0);
    setAvatarModeEnabled(false);
    setShowMeAsAvatar(false);
    setShowOtherAsAvatar(false);
  };

  const handleResultRetry = handleStart;

  return (
    <div className="relative min-h-screen bg-black overflow-hidden md:overflow-auto">
      <FaviconManager />

      {/* Background - zoom on matching and connected */}
      <PixelBackground
        zoom={
          appState === "matching" || appState === "connected"
        }
      />

      {/* Help Button */}
      <HelpButton />

      {/* Avatar Mode Dialog */}
      <AvatarModeDialog
        isOpen={showAvatarDialog}
        onConfirm={handleAvatarDialogConfirm}
      />

      {/* Camera Permission Dialog */}
      <CameraPermissionDialog
        isOpen={showPermissionDialog}
        onRetry={handlePermissionRetry}
        onCancel={handlePermissionCancel}
      />

      {appState === "welcome" && (
        <WelcomeScreen key="welcome" onStart={handleStart} />
      )}

      {appState === "matching" && (
        <MatchingScreen key="matching" />
      )}

      {appState === "connected" && (
        <ConnectedScreen
          key="connected"
          onDisconnect={handleDisconnect}
          sendingTo={sendingTo || "연결 중..."}
          receivingFrom={receivingFrom || "연결 중..."}
          localStream={localStream}
          remoteStream={remoteStream}
          showMeAsAvatar={avatarModeEnabled && showMeAsAvatar}
          showOtherAsAvatar={avatarModeEnabled && showOtherAsAvatar}
          onToggleMyAvatar={
            avatarModeEnabled
              ? () => setShowMeAsAvatar(!showMeAsAvatar)
              : undefined
          }
          onToggleOtherAvatar={
            avatarModeEnabled
              ? () => setShowOtherAsAvatar(!showOtherAsAvatar)
              : undefined
          }
        />
      )}

      {appState === "result" && (
        <ResultScreen
          key="result"
          elapsedTime={testElapsedTime}
          onGoHome={handleResultGoHome}
          onRetry={handleResultRetry}
        />
      )}
    </div>
  );
}