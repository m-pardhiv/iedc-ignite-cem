import { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import igniteVideo from "@/assets/videos/ignite-loader.mp4";

interface LoadingIntroProps {
  /** The bulb is finished and only glows from here: the site can get ready underneath. */
  onReady: () => void;
  /** The screen has faded away and can be removed. */
  onGone: () => void;
}

const FADE = 500;

/** The IGNITE bulb drawing itself, on the same teal as the landing stage. */
const LoadingIntro = ({ onReady, onGone }: LoadingIntroProps) => {
  const video = useRef<HTMLVideoElement>(null);
  const reduced = useReducedMotion();
  const [leaving, setLeaving] = useState(false);
  const complete = useCallback(() => setLeaving(true), []);

  useEffect(() => {
    // Never keep anyone waiting on a video that cannot load or play.
    const stalled = window.setTimeout(() => {
      if (!video.current?.currentTime) complete();
    }, 2500);
    const limit = window.setTimeout(complete, reduced ? 1400 : 6000);
    return () => {
      window.clearTimeout(stalled);
      window.clearTimeout(limit);
    };
  }, [complete, reduced]);

  useEffect(() => {
    if (!leaving) return;
    onReady();
    const gone = window.setTimeout(onGone, FADE);
    return () => window.clearTimeout(gone);
  }, [leaving, onReady, onGone]);

  return (
    <div className="ignite-loader" data-leaving={leaving || undefined} style={{ transitionDuration: `${FADE}ms` }} role="status" aria-label="Loading">
      <video
        ref={video}
        src={igniteVideo}
        width={900}
        height={1172}
        autoPlay={!reduced}
        muted
        playsInline
        preload="auto"
        // With reduced motion, show the finished bulb instead of drawing it.
        onLoadedMetadata={(e) => { if (reduced) e.currentTarget.currentTime = e.currentTarget.duration - 0.05; }}
        onTimeUpdate={(e) => { if (e.currentTarget.currentTime > 3) onReady(); }}
        onEnded={complete}
        onError={complete}
      />
    </div>
  );
};

export default LoadingIntro;
