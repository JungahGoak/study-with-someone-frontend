import { useState, useEffect, useRef } from "react";
import { Toaster, toast } from "sonner";
import { PixelBackground } from "./components/PixelBackground";
import { FaviconManager } from "./components/FaviconManager";
import { WelcomeScreen } from "./components/WelcomeScreen";
import { MatchingScreen } from "./components/MatchingScreen";
import { ConnectedScreen } from "./components/ConnectedScreen";
import { ResultScreen } from "./components/ResultScreen";
import { CameraPermissionDialog } from "./components/CameraPermissionDialog";
import { HelpButton } from "./components/HelpButton";
import { WebRTCService } from "./services/webrtc";
import { getTranslation } from "./utils/i18n";

type AppState = "welcome" | "matching" | "connected" | "result";

const WS_URL = import.meta.env.VITE_WS_URL as string;
const MATCHING_ANIMATION_DURATION = 2000;

export default function App() {
  const t = getTranslation();
  const [appState, setAppState] = useState<AppState>("welcome");
  const [localStream, setLocalStream] =
    useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] =
    useState<MediaStream | null>(null);
  const [showPermissionDialog, setShowPermissionDialog] =
    useState(false);
  const [elapsedTime, setTestElapsedTime] = useState(0);

  const webrtcRef = useRef<WebRTCService | null>(null);
  const matchingTimeoutRef = useRef<number | null>(null);
  const attempt = useRef(0);

  // Initialize WebRTC service
  useEffect(() => {
    webrtcRef.current = new WebRTCService({
      onConnectionStateChange: (state) => {
        if (state === "disconnected") handleFailure();
      },
      onRoleAssigned: () => {},
      onRemoteStream: (stream) => {
        setRemoteStream(stream);
      },
      onLocalStream: (stream) => {
        setLocalStream(stream);
      },
      onPeerLeft: () => {
        setRemoteStream(null);
      },
    });

    return () => {
      attempt.current++;
      clearMatchingTimeout();
      webrtcRef.current?.disconnect();
      webrtcRef.current = null;
    };
  }, []);

  const isPermissionError = (error: unknown): boolean =>
    error instanceof Error &&
    (error.name === "NotAllowedError" ||
      error.name === "PermissionDeniedError" ||
      error.message.includes("Permission"));

  const clearMatchingTimeout = () => {
    if (matchingTimeoutRef.current) {
      clearTimeout(matchingTimeoutRef.current);
      matchingTimeoutRef.current = null;
    }
  };

  const resetConnectionState = () => {
    attempt.current++;
    clearMatchingTimeout();
    setLocalStream(null);
    setRemoteStream(null);
  };

  const handleFailure = (error?: unknown) => {
    resetConnectionState();
    setAppState("welcome");
    if (isPermissionError(error)) {
      setShowPermissionDialog(true);
    } else {
      toast.error(t.connectionError, { duration: 4000 });
    }
  };

  const handleStart = async () => {
    const id = ++attempt.current;
    setAppState("matching");
    clearMatchingTimeout();
    try {
      await webrtcRef.current?.connect(WS_URL);
      if (id !== attempt.current) return;
      matchingTimeoutRef.current = window.setTimeout(() => {
        if (id === attempt.current) setAppState("connected");
      }, MATCHING_ANIMATION_DURATION);
    } catch (error) {
      if (id === attempt.current) handleFailure(error);
    }
  };

  const handlePermissionRetry = () => {
    setShowPermissionDialog(false);
    handleStart();
  };

  const handlePermissionCancel = () => {
    setShowPermissionDialog(false);
    setAppState("welcome");
  };

  const sendTrack = async (track: MediaStreamTrack | null) => {
    const id = attempt.current;
    try {
      await webrtcRef.current?.replaceVideoTrack(track);
    } catch (error) {
      if (id === attempt.current) handleFailure(error);
    }
  };

  const handleDisconnect = (elapsedTime: number) => {
    setTestElapsedTime(elapsedTime);
    webrtcRef.current?.disconnect();
    setAppState("result");
    resetConnectionState();
  };

  const handleResultGoHome = () => {
    setAppState("welcome");
    resetConnectionState();
    setTestElapsedTime(0);
  };

  const handleResultRetry = handleStart;

  return (
    <div className="relative min-h-screen bg-black overflow-hidden md:overflow-auto">
      <Toaster position="top-center" theme="dark" />
      <FaviconManager />

      {/* Background - zoom on matching and connected */}
      <PixelBackground
        zoom={
          appState === "matching" || appState === "connected"
        }
      />

      {/* Help Button */}
      <HelpButton />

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
          localStream={localStream}
          remoteStream={remoteStream}
          onPauseVideo={() => sendTrack(null)}
          onFilteredTrack={sendTrack}
          onRestoreVideo={() => sendTrack(localStream?.getVideoTracks()[0] ?? null)}
        />
      )}

      {appState === "result" && (
        <ResultScreen
          key="result"
          elapsedTime={elapsedTime}
          onGoHome={handleResultGoHome}
        />
      )}
    </div>
  );
}