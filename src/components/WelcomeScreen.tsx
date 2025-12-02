import { Video } from "lucide-react";
import { Button } from "./ui/button";
import logoImage from "figma:asset/f7beb9b41a30279993fbc18033c1f3ae4aac32e5.png";
import { useTranslation } from "../utils/i18n";

interface WelcomeScreenProps {
  onStart: () => void;
}

export function WelcomeScreen({ onStart }: WelcomeScreenProps) {
  const t = useTranslation();

  return (
    <div className="flex flex-col items-center justify-center min-h-screen px-4 py-8 z-20 overflow-y-auto relative">
      <div className="max-w-2xl w-full text-center space-y-6 md:space-y-8 my-auto relative z-10">
        {/* Logo */}
        <div className="flex justify-center mb-16 md:mb-24 -mt-16 md:-mt-20">
          <img
            src={logoImage}
            alt="Study With Someone"
            className="w-full max-w-md md:max-w-2xl pixel-image"
          />
        </div>

        {/* Buttons */}
        <div className="relative flex flex-col gap-3 md:gap-4">
          <Button
            onClick={onStart}
            size="lg"
            className="pixel-font text-xs sm:text-sm bg-red-600 hover:bg-red-700 text-white border-3 md:border-4 border-white pixel-border h-14 md:h-16 px-6 md:px-8 shadow-[4px_4px_0px_0px_rgba(0,0,0,0.8)] md:shadow-[8px_8px_0px_0px_rgba(0,0,0,0.8)] hover:shadow-[2px_2px_0px_0px_rgba(0,0,0,0.8)] md:hover:shadow-[4px_4px_0px_0px_rgba(0,0,0,0.8)] hover:translate-x-[2px] hover:translate-y-[2px] md:hover:translate-x-[4px] md:hover:translate-y-[4px] transition-all duration-100"
          >
            <Video className="mr-2 md:mr-3 h-4 w-4 md:h-5 md:w-5 pixel-image" />
            {t.findSomeone}
          </Button>
        </div>
      </div>
    </div>
  );
}