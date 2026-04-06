import { Video, RefreshCw, Users } from "lucide-react";
import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Button } from "./ui/button";
import logoImage from "../assets/text_logo.webp";
import { getTranslation } from "../utils/i18n";

interface WelcomeScreenProps {
  onStart: () => void;
}

const MAX_VIEWERS = Number(import.meta.env.VITE_MAX_VIEWERS ?? 100);

export function WelcomeScreen({ onStart }: WelcomeScreenProps) {
  const t = getTranslation();
  const [viewerCount, setViewerCount] = useState<number | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showCapacityDialog, setShowCapacityDialog] = useState(false);

  const fetchViewerCount = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const apiBase = import.meta.env.VITE_API_BASE_URL as string;
      const res = await fetch(`${apiBase}/viewers`);
      const data = await res.json();
      setViewerCount(data.count);
    } catch {
      // silently fail
    }
    await new Promise(resolve => setTimeout(resolve, 300));
    setIsRefreshing(false);
  }, []);

  const handleStart = useCallback(async () => {
    setIsRefreshing(true);
    let count = viewerCount;
    try {
      const apiBase = import.meta.env.VITE_API_BASE_URL as string;
      const res = await fetch(`${apiBase}/viewers`);
      const data = await res.json();
      count = data.count;
      setViewerCount(data.count);
    } catch {
      // silently fail — proceed if API unreachable
    }
    setIsRefreshing(false);
    if (count !== null && count > MAX_VIEWERS) {
      setShowCapacityDialog(true);
    } else {
      onStart();
    }
  }, [viewerCount, onStart]);

  useEffect(() => {
    fetchViewerCount();
  }, [fetchViewerCount]);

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

        {/* User Count Display */}
        {viewerCount !== null && (
          <div className="flex items-center justify-center gap-2 mb-6">
            <div className="w-3 h-3 md:w-4 md:h-4 bg-green-400 rounded-full animate-pulse"></div>
            <span
              className={`pixel-font text-white text-xs md:text-sm transition-opacity duration-300 ${isRefreshing ? "opacity-30" : "opacity-100"}`}
            >
              {t.currentUsers} {viewerCount}{t.users}
            </span>
            <button
              onClick={fetchViewerCount}
              disabled={isRefreshing}
              className={`ml-1 transition-colors duration-150 ${isRefreshing ? "text-white" : "text-white/60 hover:text-white"}`}
              aria-label={t.refreshCount}
            >
              <RefreshCw className={`h-3 w-3 md:h-4 md:w-4 ${isRefreshing ? "animate-spin" : ""}`} />
            </button>
          </div>
        )}

        {/* Buttons */}
        <div className="relative flex flex-col gap-3 md:gap-4 items-center">
          <Button
            onClick={handleStart}
            disabled={isRefreshing}
            size="lg"
            className="pixel-font text-sm sm:text-base bg-red-600 hover:bg-red-700 text-white border-3 md:border-4 border-white pixel-border h-14 md:h-16 px-16 md:px-20 shadow-[4px_4px_0px_0px_rgba(0,0,0,0.8)] md:shadow-[8px_8px_0px_0px_rgba(0,0,0,0.8)] hover:shadow-[2px_2px_0px_0px_rgba(0,0,0,0.8)] md:hover:shadow-[4px_4px_0px_0px_rgba(0,0,0,0.8)] hover:translate-x-[2px] hover:translate-y-[2px] md:hover:translate-x-[4px] md:hover:translate-y-[4px] transition-all duration-100 disabled:opacity-60 disabled:cursor-not-allowed disabled:translate-x-0 disabled:translate-y-0 disabled:shadow-[4px_4px_0px_0px_rgba(0,0,0,0.8)]"
          >
            <Video className="mr-2 md:mr-3 h-4 w-4 md:h-5 md:w-5 pixel-image" />
            {t.findSomeone}
          </Button>
        </div>
      </div>

      {/* Capacity Exceeded Dialog */}
      <AnimatePresence>
        {showCapacityDialog && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
              onClick={() => setShowCapacityDialog(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none"
            >
              <div
                className="bg-black border-8 border-white pixel-border p-6 max-w-md w-full pointer-events-auto"
                onClick={(e) => e.stopPropagation()}
              >
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.2, type: "spring" }}
                  className="mx-auto w-16 h-16 bg-red-600 border-4 border-white pixel-border flex items-center justify-center mb-4"
                >
                  <Users className="w-8 h-8 text-white" />
                </motion.div>
                <div className="text-center space-y-4">
                  <h3 className="pixel-font text-white text-sm leading-relaxed">
                    {t.capacityExceededTitle}
                  </h3>
                  <p className="pixel-font text-white/70 text-[11px] leading-relaxed whitespace-pre-line">
                    {t.capacityExceededMessage.replace("{}", String(MAX_VIEWERS))}
                  </p>
                  <Button
                    onClick={() => setShowCapacityDialog(false)}
                    className="w-full pixel-font text-[11px] bg-black border-4 border-white pixel-border text-white hover:bg-white/10 h-12"
                  >
                    {t.capacityExceededClose}
                  </Button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}