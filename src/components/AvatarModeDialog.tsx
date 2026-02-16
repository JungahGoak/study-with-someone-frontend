import { Dialog, DialogContent } from "./ui/dialog";
import { Button } from "./ui/button";
import { useTranslation } from "../utils/i18n";
import { useState } from "react";

interface AvatarModeDialogProps {
  isOpen: boolean;
  onConfirm: (enableAvatarMode: boolean) => void;
}

export function AvatarModeDialog({
  isOpen,
  onConfirm,
}: AvatarModeDialogProps) {
  const [enableAvatarMode, setEnableAvatarMode] = useState(false);
  const t = useTranslation();

  return (
    <Dialog open={isOpen}>
      <DialogContent 
        className="bg-black border-4 border-white pixel-border max-w-[90vw] md:max-w-md p-6 md:p-8"
        onPointerDownOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
      >
        <div className="space-y-6">
          {/* Title */}
          <div className="text-center space-y-2">
            <h2 className="pixel-font text-white text-sm md:text-base">
              {t.avatarModeTitle}
            </h2>
            <p className="pixel-font text-white/70 text-[10px] md:text-xs leading-relaxed">
              {t.avatarModeDescription}
            </p>
          </div>

          {/* Preview */}
          <div className="bg-white/10 border-2 border-white/30 pixel-border p-4 rounded">
            <div className="flex items-center justify-center gap-4">
              {/* Video icon */}
              <div className="w-16 h-16 bg-gray-800 border-2 border-white pixel-border flex items-center justify-center">
                <div className="w-8 h-8 bg-white/20" />
              </div>
              
              {/* Arrow */}
              <div className="pixel-font text-white text-lg">→</div>
              
              {/* Avatar icon */}
              <div className="w-16 h-16 bg-blue-600 border-2 border-white pixel-border flex items-center justify-center">
                {/* Pixel face */}
                <div className="relative w-10 h-10">
                  <div className="absolute top-2 left-1 w-2 h-2 bg-white" />
                  <div className="absolute top-2 right-1 w-2 h-2 bg-white" />
                  <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-4 h-1 bg-white" />
                </div>
              </div>
            </div>
          </div>

          {/* Toggle */}
          <button
            onClick={() => setEnableAvatarMode(!enableAvatarMode)}
            className={`w-full flex items-center justify-between px-4 py-3 border-3 border-white pixel-border transition-all duration-100 ${
              enableAvatarMode
                ? "bg-blue-600 hover:bg-blue-700"
                : "bg-gray-700 hover:bg-gray-600"
            }`}
          >
            <span className="pixel-font text-white text-[10px] md:text-xs">
              {t.useAvatarMode}
            </span>
            <div className={`w-10 h-6 border-2 border-white pixel-border relative ${
              enableAvatarMode ? "bg-white" : "bg-black"
            }`}>
              <div className={`absolute top-0.5 w-4 h-4 bg-${enableAvatarMode ? "blue-600" : "white"} border-2 border-white transition-all ${
                enableAvatarMode ? "right-0.5" : "left-0.5"
              }`} />
            </div>
          </button>

          {/* Buttons */}
          <div className="flex gap-3">
            <Button
              onClick={() => onConfirm(false)}
              variant="outline"
              className="flex-1 pixel-font text-[10px] md:text-xs bg-transparent hover:bg-white/10 text-white border-3 border-white pixel-border h-10 md:h-12"
            >
              {t.cancel}
            </Button>
            <Button
              onClick={() => onConfirm(enableAvatarMode)}
              className="flex-1 pixel-font text-[10px] md:text-xs bg-white hover:bg-gray-200 text-black border-3 border-white pixel-border h-10 md:h-12 shadow-[4px_4px_0px_0px_rgba(0,0,0,0.8)] hover:shadow-[2px_2px_0px_0px_rgba(0,0,0,0.8)] hover:translate-x-[2px] hover:translate-y-[2px] transition-all duration-100"
            >
              {t.startCall}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
