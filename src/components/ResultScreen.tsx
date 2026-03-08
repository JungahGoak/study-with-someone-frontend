import { Home, RefreshCw } from "lucide-react";
import { Button } from "./ui/button";
import { useTranslation } from "../utils/i18n";
import logoImage from "../assets/text_logo.webp";

interface ResultScreenProps {
  elapsedTime: number;
  onGoHome: () => void;
  onRetry: () => void;
}

export function ResultScreen({
  elapsedTime,
  onGoHome,
  onRetry,
}: ResultScreenProps) {
  const t = useTranslation();

  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center p-4 md:p-8 z-20 overflow-y-auto">
      <div className="flex flex-col items-center gap-6 md:gap-8 max-w-2xl w-full my-auto">
        {/* Time Display */}
        <div className="text-center">
          <p className="pixel-font text-white text-5xl sm:text-6xl md:text-8xl tracking-wider drop-shadow-[4px_4px_0px_rgba(0,0,0,1)] md:drop-shadow-[8px_8px_0px_rgba(0,0,0,1)]">
            {formatTime(elapsedTime)}
          </p>
        </div>

        {/* Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 md:gap-4 w-full max-w-md">
          <Button
            onClick={onGoHome}
            size="lg"
            className="flex-1 pixel-font text-xs bg-white hover:bg-gray-200 text-black border-3 md:border-4 border-white pixel-border px-6 md:px-8 py-4 md:py-6 shadow-[4px_4px_0px_0px_rgba(0,0,0,0.8)] md:shadow-[8px_8px_0px_0px_rgba(0,0,0,0.8)] hover:shadow-[2px_2px_0px_0px_rgba(0,0,0,0.8)] md:hover:shadow-[4px_4px_0px_0px_rgba(0,0,0,0.8)] hover:translate-x-[2px] hover:translate-y-[2px] md:hover:translate-x-[4px] md:hover:translate-y-[4px] transition-all duration-100"
          >
            <Home className="mr-2 h-4 w-4" />
            {t.goHome}
          </Button>

          <Button
            onClick={onRetry}
            size="lg"
            className="flex-1 pixel-font text-xs bg-red-600 hover:bg-red-700 text-white border-3 md:border-4 border-white pixel-border px-6 md:px-8 py-4 md:py-6 shadow-[4px_4px_0px_0px_rgba(0,0,0,0.8)] md:shadow-[8px_8px_0px_0px_rgba(0,0,0,0.8)] hover:shadow-[2px_2px_0px_0px_rgba(0,0,0,0.8)] md:hover:shadow-[4px_4px_0px_0px_rgba(0,0,0,0.8)] hover:translate-x-[2px] hover:translate-y-[2px] md:hover:translate-x-[4px] md:hover:translate-y-[4px] transition-all duration-100"
          >
            <RefreshCw className="mr-2 h-4 w-4" />
            {t.retry}
          </Button>
        </div>
      </div>
    </div>
  );
}