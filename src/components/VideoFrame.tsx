import { VideoOff } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useTranslation } from '../utils/i18n';
import { useAvatarRenderer } from '../hooks/useAvatarRenderer';

interface VideoFrameProps {
  isActive: boolean;
  isLocal?: boolean;
  stream?: MediaStream | null;
  showAsAvatar?: boolean;
}

export function VideoFrame({ 
  isActive, 
  isLocal = false, 
  stream,
  showAsAvatar = false
}: VideoFrameProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const t = useTranslation();
  
  // Avatar renderer hook
  const avatarCanvasRef = useAvatarRenderer({
    stream,
    enabled: showAsAvatar && !!stream,
    isLocal,
  });

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  // Binocular circular view with pixel style
  return (
    <div className="w-full h-full relative">
      {isActive && stream ? (
        <>
          {showAsAvatar ? (
            // Show avatar canvas
            <canvas
              ref={avatarCanvasRef}
              className="w-full h-full object-cover"
              style={{ imageRendering: 'pixelated' }}
            />
          ) : (
            // Show regular video
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted={isLocal}
              className="w-full h-full object-cover"
              style={{ imageRendering: 'pixelated' }}
            />
          )}
        </>
      ) : isActive ? (
        <div className="w-full h-full bg-black flex flex-col items-center justify-center relative">
          {/* Share message - only show for remote (not local) */}
          {!isLocal && (
            <>
              {/* Text above dots */}
              <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 -mt-16 md:-mt-20">
                <p className="pixel-font text-white text-xs md:text-sm leading-relaxed text-center">
                  {t.waitingForSomeone.split('\n').map((line, i) => (
                    <span key={i}>
                      {line}
                      {i < t.waitingForSomeone.split('\n').length - 1 && <br />}
                    </span>
                  ))}
                </p>
              </div>
              
              {/* Loading dots in center */}
              <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 flex justify-center gap-2">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="w-3 h-3 bg-white border-2 border-white pixel-border animate-pulse"
                    style={{ animationDelay: `${i * 300}ms` }}
                  />
                ))}
              </div>
              
              {/* Text below dots */}
              <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 mt-12 md:mt-16 text-center">
                <p className="pixel-font text-white/90 text-[10px] md:text-xs leading-relaxed max-w-[200px] md:max-w-[280px]">
                  {t.shareLink.split('\n').map((line, i) => (
                    <span key={i}>
                      {line}
                      {i < t.shareLink.split('\n').length - 1 && <br />}
                    </span>
                  ))}
                </p>
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-black">
          <VideoOff className="w-16 h-16 text-white/30 pixel-image" />
        </div>
      )}
    </div>
  );
}