import { motion, AnimatePresence } from 'motion/react';
import { Camera, AlertCircle } from 'lucide-react';
import { Button } from './ui/button';
import { useTranslation } from '../utils/i18n';

interface CameraPermissionDialogProps {
  isOpen: boolean;
  onRetry: () => void;
  onCancel: () => void;
}

export function CameraPermissionDialog({ isOpen, onRetry, onCancel }: CameraPermissionDialogProps) {
  const t = useTranslation();

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
            onClick={onCancel}
          />

          {/* Dialog */}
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
              {/* Icon */}
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.2, type: "spring" }}
                className="mx-auto w-16 h-16 bg-red-600 border-4 border-white pixel-border flex items-center justify-center mb-4"
              >
                <Camera className="w-8 h-8 text-white" />
              </motion.div>

              {/* Content */}
              <div className="text-center space-y-4">
                <h3 className="pixel-font text-white text-sm leading-relaxed">
                  {t.cameraPermissionTitle}
                </h3>

                <div className="space-y-2 pixel-font text-white/70 text-[10px] leading-relaxed">
                  <p>{t.cameraPermissionMessage}</p>
                  <div className="flex items-start gap-2 bg-yellow-600/20 border-4 border-yellow-500/30 pixel-border p-3 text-left">
                    <AlertCircle className="w-4 h-4 text-yellow-400 flex-shrink-0 mt-0.5" />
                    <p className="text-yellow-300/90">
                      {t.cameraPermissionWarning.split('\n').map((line, i) => (
                        <span key={i}>
                          {line}
                          {i < t.cameraPermissionWarning.split('\n').length - 1 && <br />}
                        </span>
                      ))}
                    </p>
                  </div>
                </div>

                {/* Buttons */}
                <div className="flex gap-3 pt-2">
                  <Button
                    onClick={onCancel}
                    variant="outline"
                    className="flex-1 pixel-font text-[10px] bg-black border-4 border-white pixel-border text-white hover:bg-white/10 h-12"
                  >
                    {t.cancel}
                  </Button>
                  <Button
                    onClick={onRetry}
                    className="flex-1 pixel-font text-[10px] bg-green-600 hover:bg-green-700 text-white border-4 border-white pixel-border h-12 shadow-[4px_4px_0px_0px_rgba(0,0,0,0.8)]"
                  >
                    <Camera className="mr-2 h-4 w-4" />
                    {t.allowCamera}
                  </Button>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}