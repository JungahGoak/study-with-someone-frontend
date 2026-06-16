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
  const fallbackStreamRef = useRef<MediaStream | null>(null);

  // Initialize WebRTC service
  useEffect(() => {
    webrtcRef.current = new WebRTCService({
      onConnectionStateChange: () => {},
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
      webrtcRef.current?.disconnect();
    };
  }, []);

  const isPermissionError = (error: unknown): boolean =>
    error instanceof Error &&
    (error.name === "NotAllowedError" ||
      error.name === "PermissionDeniedError" ||
      error.message.includes("Permission"));

  const connectAndTransition = async () => {
    try {
      await webrtcRef.current?.connect(WS_URL);

      matchingTimeoutRef.current = window.setTimeout(() => {
        setAppState("connected");
      }, MATCHING_ANIMATION_DURATION);
    } catch (error) {
      if (isPermissionError(error)) {
        setShowPermissionDialog(true);
        setAppState("welcome");
      } else {
        // Fallback mode: request camera directly since WebSocket didn't trigger it
        toast.error(t.connectionError, { duration: 4000 });
        try {
          const stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
          fallbackStreamRef.current = stream;
          setLocalStream(stream);
        } catch (camError) {
          if (isPermissionError(camError)) {
            setShowPermissionDialog(true);
            setAppState("welcome");
            return;
          }
        }
        matchingTimeoutRef.current = window.setTimeout(() => {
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
    if (fallbackStreamRef.current) {
      fallbackStreamRef.current.getTracks().forEach(track => track.stop());
      fallbackStreamRef.current = null;
    }
    setLocalStream(null);
    setRemoteStream(null);
  };

  const handleStart = async () => {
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

  const handleFilteredTrack = async (track: MediaStreamTrack | null) => {
    if (track) {
      await webrtcRef.current?.replaceVideoTrack(track);
    } else {
      const original = webrtcRef.current?.getLocalStream()?.getVideoTracks()[0];
      if (original) {
        await webrtcRef.current?.replaceVideoTrack(original);
      }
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
          onFilteredTrack={handleFilteredTrack}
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