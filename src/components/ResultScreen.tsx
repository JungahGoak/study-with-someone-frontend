import { Home } from "lucide-react";
import { Button } from "./ui/button";
import { getTranslation } from "../utils/i18n";
import { formatTime } from "../utils/time";
import logoImage from "../assets/text_logo.webp";

interface ResultScreenProps {
  elapsedTime: number;
  onGoHome: () => void;
}

export function ResultScreen({
  elapsedTime,
  onGoHome,
}: ResultScreenProps) {
  const t = getTranslation();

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
        <div className="flex justify-center">
          <Button
            onClick={onGoHome}
            size="lg"
            className="pixel-font text-sm sm:text-base bg-red-600 hover:bg-red-700 text-white border-3 md:border-4 border-white pixel-border h-14 md:h-16 px-16 md:px-20 shadow-[4px_4px_0px_0px_rgba(0,0,0,0.8)] md:shadow-[8px_8px_0px_0px_rgba(0,0,0,0.8)] hover:shadow-[2px_2px_0px_0px_rgba(0,0,0,0.8)] md:hover:shadow-[4px_4px_0px_0px_rgba(0,0,0,0.8)] hover:translate-x-[2px] hover:translate-y-[2px] md:hover:translate-x-[4px] md:hover:translate-y-[4px] transition-all duration-100"
          >
            <Home className="mr-2 h-4 w-4 md:h-5 md:w-5" />
            {t.goHome}
          </Button>
        </div>
      </div>
    </div>
  );
}