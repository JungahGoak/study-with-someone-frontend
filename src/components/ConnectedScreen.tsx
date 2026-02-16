import { PhoneOff } from "lucide-react";
import { VideoFrame } from "./VideoFrame";
import { Button } from "./ui/button";
import { useState, useEffect } from "react";
import { useTranslation } from "../utils/i18n";

interface ConnectedScreenProps {
  onDisconnect: (elapsedTime: number) => void;
  sendingTo: string;
  receivingFrom: string;
  localStream?: MediaStream | null;
  remoteStream?: MediaStream | null;
  showMeAsAvatar?: boolean;
  showOtherAsAvatar?: boolean;
  onToggleMyAvatar?: () => void;
  onToggleOtherAvatar?: () => void;
}

export function ConnectedScreen({
  onDisconnect,
  sendingTo,
  receivingFrom,
  localStream,
  remoteStream,
  showMeAsAvatar = false,
  showOtherAsAvatar = false,
  onToggleMyAvatar,
  onToggleOtherAvatar,
}: ConnectedScreenProps) {
  const [elapsedTime, setElapsedTime] = useState(0);
  const [showTooltip, setShowTooltip] = useState(true);
  const t = useTranslation();

  // Timer effect
  useEffect(() => {
    const startTime = Date.now();
    const interval = setInterval(() => {
      setElapsedTime(
        Math.floor((Date.now() - startTime) / 1000),
      );
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  return (
    <div className="min-h-screen flex flex-col bg-black relative z-30 overflow-y-auto md:h-screen md:overflow-hidden animate-in fade-in duration-500">
      <div className="flex-1 flex flex-col md:flex-row items-center justify-center gap-6 md:gap-8 p-4 md:p-4 py-6 md:py-0">
        {/* Left Eye - My video */}
        <div className="flex flex-col items-center justify-center w-full max-w-[280px] md:max-w-xl">
          <div className="relative w-full aspect-square">
            {/* Pixel style circular frame */}
            <div className="absolute inset-0 rounded-full overflow-hidden border-4 md:border-8 border-white pixel-border shadow-[0_0_0_4px_rgba(0,0,0,1)]">
              <VideoFrame
                isActive={true}
                isLocal={true}
                stream={localStream}
                showAsAvatar={showMeAsAvatar}
              />
            </div>

            {/* Label inside circle */}
            <div className="absolute bottom-4 md:bottom-6 left-1/2 -translate-x-1/2 z-10">
              <div className="bg-black border-2 md:border-4 border-white rounded-md pixel-border px-3 md:px-4 py-1 md:py-2">
                <span className="pixel-font text-white text-[10px] md:text-xs">
                  Me
                </span>
              </div>
            </div>
          </div>
          
          {/* Avatar toggle for my video */}
          {onToggleMyAvatar && (
            <button
              onClick={onToggleMyAvatar}
              className={`mt-3 px-3 py-1.5 border-2 border-white pixel-border text-[9px] md:text-[10px] pixel-font transition-all duration-100 ${
                showMeAsAvatar
                  ? "bg-blue-600 hover:bg-blue-700 text-white shadow-[2px_2px_0px_0px_rgba(0,0,0,0.8)]"
                  : "bg-transparent hover:bg-white/10 text-white"
              }`}
            >
              ☐ {t.showMeAsAvatar}
            </button>
          )}
        </div>

        {/* Right Eye - Receiving video */}
        <div className="flex flex-col items-center justify-center w-full max-w-[280px] md:max-w-xl">
          <div className="relative w-full aspect-square">
            {/* Pixel style circular frame */}
            <div className="absolute inset-0 rounded-full overflow-hidden border-4 md:border-8 border-white pixel-border shadow-[0_0_0_4px_rgba(0,0,0,1)]">
              <VideoFrame
                isActive={true}
                isLocal={false}
                stream={remoteStream}
                showAsAvatar={showOtherAsAvatar}
              />
            </div>

            {/* Label inside circle */}
            <div className="absolute bottom-4 md:bottom-6 left-1/2 -translate-x-1/2 z-10">
              <div className="bg-black border-2 md:border-4 border-white rounded-md pixel-border px-3 md:px-4 py-1 md:py-2">
                <span className="pixel-font text-white text-[10px] md:text-xs">
                  Someone
                </span>
              </div>
            </div>

            {/* Info Button - positioned to the right outside - only show when remote stream is connected */}
            {remoteStream && !showTooltip && (
              <button
                onClick={() => setShowTooltip(true)}
                className="absolute top-1/2 -translate-y-1/2 -right-12 md:-right-16 bg-white hover:bg-gray-100 border-3 md:border-4 border-black pixel-border p-2 md:p-3 shadow-[4px_4px_0px_0px_rgba(0,0,0,0.8)] md:shadow-[6px_6px_0px_0px_rgba(0,0,0,0.8)] hover:shadow-[2px_2px_0px_0px_rgba(0,0,0,0.8)] md:hover:shadow-[3px_3px_0px_0px_rgba(0,0,0,0.8)] hover:translate-x-[2px] hover:translate-y-[2px] md:hover:translate-x-[3px] md:hover:translate-y-[3px] transition-all duration-100 z-30"
              >
                <span className="pixel-font text-black text-sm md:text-base">
                  !
                </span>
              </button>
            )}

            {/* Tooltip speech bubble - slides in from the right - only show when remote stream is connected */}
            {remoteStream && (
              <div
                className={`fixed top-1/2 -translate-y-1/2 right-0 w-64 md:w-80 z-40 transition-transform duration-300 ease-in-out ${
                  showTooltip
                    ? "translate-x-0"
                    : "translate-x-full"
                }`}
                style={{ maxWidth: "calc(100vw - 2rem)" }}
              >
                <div className="relative bg-white border-3 md:border-4 border-black pixel-border p-4 md:p-5 mr-4">
                  {/* Speech bubble arrow pointing left */}
                  <div className="absolute top-1/2 -translate-y-1/2 -left-3 w-0 h-0 border-t-[12px] border-t-transparent border-b-[12px] border-b-transparent border-r-[12px] border-r-black"></div>
                  <div className="absolute top-1/2 -translate-y-1/2 -left-2 w-0 h-0 border-t-[10px] border-t-transparent border-b-[10px] border-b-transparent border-r-[10px] border-r-white"></div>

                  {/* Close button - inside the speech bubble */}
                  <button
                    onClick={() => setShowTooltip(false)}
                    className="absolute top-2 right-2 bg-black border-2 border-white pixel-border w-6 h-6 flex items-center justify-center text-white pixel-font text-xs hover:bg-red-600 transition-colors"
                  >
                    ×
                  </button>

                  <p className="pixel-font text-black text-[9px] md:text-[11px] leading-relaxed pr-6">
                    I CANNOT SEE
                    <br />
                    YOUR VIDEO.
                    <br />
                    <br />
                    YOUR VIDEO IS
                    <br />
                    SENDING TO
                    <br />
                    ANOTHER PERSON.
                  </p>
                </div>
              </div>
            )}
          </div>
          
          {/* Avatar toggle for other's video */}
          {onToggleOtherAvatar && (
            <button
              onClick={onToggleOtherAvatar}
              className={`mt-3 px-3 py-1.5 border-2 border-white pixel-border text-[9px] md:text-[10px] pixel-font transition-all duration-100 ${
                showOtherAsAvatar
                  ? "bg-purple-600 hover:bg-purple-700 text-white shadow-[2px_2px_0px_0px_rgba(0,0,0,0.8)]"
                  : "bg-transparent hover:bg-white/10 text-white"
              }`}
            >
              ☐ {t.showOtherAsAvatar}
            </button>
          )}
        </div>
      </div>

      {/* Bottom control bar */}
      <div className="p-4 md:p-4 flex flex-col items-center gap-3 md:gap-3 shrink-0 pb-6 md:pb-4">
        {/* Timer */}
        <div className="bg-transparent border-3 md:border-4 border-white rounded-md pixel-border px-6 md:px-8 h-12 md:h-14 flex items-center shadow-[4px_4px_0px_0px_rgba(0,0,0,0.8)] md:shadow-[8px_8px_0px_0px_rgba(0,0,0,0.8)]">
          <span className="pixel-font text-white text-base md:text-lg">
            {formatTime(elapsedTime)}
          </span>
        </div>

        {/* Disconnect button */}
        <Button
          onClick={() => onDisconnect(elapsedTime)}
          size="lg"
          className="pixel-font text-xs md:text-xs bg-red-600 hover:bg-red-700 text-white border-3 md:border-4 border-white pixel-border px-6 md:px-8 h-10 md:h-10 shadow-[4px_4px_0px_0px_rgba(0,0,0,0.8)] md:shadow-[8px_8px_0px_0px_rgba(0,0,0,0.8)] hover:shadow-[2px_2px_0px_0px_rgba(0,0,0,0.8)] md:hover:shadow-[4px_4px_0px_0px_rgba(0,0,0,0.8)] hover:translate-x-[2px] hover:translate-y-[2px] md:hover:translate-x-[4px] md:hover:translate-y-[4px] transition-all duration-100"
        >
          <PhoneOff className="mr-2 h-4 w-4" />
          {t.end}
        </Button>
      </div>
    </div>
  );
}