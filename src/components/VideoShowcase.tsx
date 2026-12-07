import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Film, Volume2, VolumeX } from "lucide-react";

const ease = [0.16, 1, 0.3, 1] as const;

export const VIDEO_SOURCE_PATH = "/videos/intro.mp4";

export default function VideoShowcase() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Sound is ON by default as requested
  const [isMuted, setIsMuted] = useState(false);
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [videoMissing, setVideoMissing] = useState(false);
  const userToggledSoundRef = useRef(false);

  const playVideoWithCurrentSound = async (preferUnmuted: boolean) => {
    const video = videoRef.current;
    if (!video || videoMissing) return;

    video.muted = !preferUnmuted;

    try {
      await video.play();
      setAudioBlocked(false);
    } catch {
      // Browser autoplay policy blocked unmuted playback before user gesture.
      // Fallback to muted playback so the video continues playing seamlessly,
      // and automatically unlock audio on first user interaction.
      if (preferUnmuted) {
        video.muted = true;
        setAudioBlocked(true);
        try {
          await video.play();
        } catch {
          // Ignore secondary play errors if element is not yet ready
        }
      }
    }
  };

  // Sync muted state with the underlying <video> element
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = isMuted;
  }, [isMuted]);

  // Play when visible in viewport, pause when scrolled out so sound stays scoped to this section
  useEffect(() => {
    const section = sectionRef.current;
    const video = videoRef.current;
    if (!section || !video) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting) {
          void playVideoWithCurrentSound(!isMuted);
        } else {
          video.pause();
        }
      },
      { threshold: 0.2 }
    );

    observer.observe(section);
    return () => observer.disconnect();
  }, [isMuted, videoMissing]);

  // Unlock sound automatically on first page interaction if browser initially blocked unmuted autoplay
  useEffect(() => {
    if (!audioBlocked || isMuted) return;

    const unlockAudio = () => {
      const video = videoRef.current;
      if (!video || userToggledSoundRef.current) return;
      video.muted = false;
      setAudioBlocked(false);
      if (video.paused) {
        void video.play().catch(() => {});
      }
    };

    window.addEventListener("pointerdown", unlockAudio, { once: true });
    window.addEventListener("keydown", unlockAudio, { once: true });

    return () => {
      window.removeEventListener("pointerdown", unlockAudio);
      window.removeEventListener("keydown", unlockAudio);
    };
  }, [audioBlocked, isMuted]);

  const handleToggleSound = () => {
    const video = videoRef.current;
    userToggledSoundRef.current = true;

    // If browser blocked initial unmuted autoplay, first click unlocks Sound ON
    if (!isMuted && audioBlocked && video) {
      video.muted = false;
      setAudioBlocked(false);
      if (video.paused) {
        void video.play().catch(() => {});
      }
      return;
    }

    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    setAudioBlocked(false);

    if (video) {
      video.muted = nextMuted;
      if (video.paused) {
        void video.play().catch(() => {});
      }
    }
  };

  const soundActive = !isMuted && !audioBlocked;

  return (
    <section
      ref={sectionRef}
      id="video-showcase"
      className="py-12 md:py-16 bg-white border-b border-zinc-200"
    >
      <div className="container px-4 sm:px-6 mx-auto max-w-6xl">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.5, ease }}
          className="relative w-full max-w-4xl mx-auto aspect-video rounded-2xl overflow-hidden border border-zinc-200 bg-zinc-950"
        >
          {!videoMissing ? (
            <video
              ref={videoRef}
              src={VIDEO_SOURCE_PATH}
              autoPlay
              loop
              playsInline
              preload="metadata"
              onLoadedData={() => {
                setVideoMissing(false);
                void playVideoWithCurrentSound(!isMuted);
              }}
              onError={() => setVideoMissing(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-zinc-50 flex flex-col items-center justify-center p-6 text-center">
              <div className="w-12 h-12 rounded-xl bg-white border border-zinc-200 flex items-center justify-center text-zinc-700 mb-3">
                <Film size={22} />
              </div>
              <p className="text-sm font-semibold text-zinc-900">
                MP4 Video Ready Slot (16:9)
              </p>
              <p className="text-xs text-zinc-500 mt-1 font-mono">
                public{VIDEO_SOURCE_PATH}
              </p>
            </div>
          )}

          {/* Sound On / Off Control */}
          <button
            type="button"
            onClick={handleToggleSound}
            aria-label={soundActive ? "Mute video sound" : "Unmute video sound"}
            aria-pressed={soundActive}
            className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 z-10 inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/95 hover:bg-white text-zinc-950 border border-zinc-200 shadow-sm text-xs font-semibold transition-colors cursor-pointer"
          >
            {soundActive ? (
              <>
                <Volume2 size={15} className="text-blue-600" />
                <span>Sound On</span>
              </>
            ) : (
              <>
                <VolumeX size={15} className="text-zinc-500" />
                <span>{audioBlocked && !isMuted ? "Tap for Sound" : "Sound Off"}</span>
              </>
            )}
          </button>
        </motion.div>
      </div>
    </section>
  );
}
