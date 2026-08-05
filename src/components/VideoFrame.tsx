import { VideoOff } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { getTranslation } from '../utils/i18n';
import { FilteredVideo } from './FilteredVideo';
import type { FilterState } from './FilteredVideo';

interface VideoFrameProps {
  isActive: boolean;
  isLocal?: boolean;
  stream?: MediaStream | null;
  filters?: FilterState;
  onCanvasStream?: (stream: MediaStream | null) => void;
}

export function VideoFrame({
  isActive,
  isLocal = false,
  stream,
  filters,
  onCanvasStream,
}: VideoFrameProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const t = getTranslation();

  const filterActive = isLocal && !!stream && !!filters && filters.sunglasses;

  // Re-run when filterActive changes: when filter turns OFF, the <video> element
  // is freshly mounted but stream hasn't changed, so srcObject must be set here.
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.srcObject = stream ?? null;
    }
    return () => {
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
    };
  }, [stream, filterActive]);

  return (
    <div className="absolute inset-0">
      {isActive && stream ? (
        filterActive ? (
          <FilteredVideo
            stream={stream}
            filters={filters!}
            onCanvasStream={onCanvasStream}
          />
        ) : (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted={isLocal}
            className="w-full h-full object-cover"
          />
        )
      ) : isActive ? (
        <div className="w-full h-full bg-black flex flex-col items-center justify-center relative">
          {!isLocal && (
            <>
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

              <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 flex justify-center gap-2">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="w-3 h-3 bg-white border-2 border-white pixel-border animate-pulse"
                    style={{ animationDelay: `${i * 300}ms` }}
                  />
                ))}
              </div>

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
