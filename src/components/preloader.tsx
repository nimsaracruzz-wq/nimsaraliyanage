import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";

const ease = [0.76, 0, 0.24, 1] as const;
const flipEase = [0.22, 1, 0.36, 1] as const;
const words = ["Entrepreneur", "Social media", "Growth", "Technopreneur"];
const last = words.length; // final frame = name
// Rapid Marvel-style flipbook cadence before landing on the hero name.
const wordDuration = 260;
const wordTransition = 0.13;

export function Preloader({ onDone }: { onDone?: () => void }) {
  const [i, setI] = useState(0);
  const [done, setDone] = useState(false);
  useEffect(() => {
    document.documentElement.style.overflow = "hidden";
    let n = 0;
    let completionTimeout: ReturnType<typeof setTimeout> | undefined;
    const t = setInterval(() => {
      n += 1;
      setI(n);
      if (n >= last) {
        clearInterval(t);
        completionTimeout = setTimeout(() => {
          setDone(true);
          onDone?.();
          document.documentElement.style.overflow = "";
        }, 650);
      }
    }, wordDuration);
    return () => {
      clearInterval(t);
      if (completionTimeout) clearTimeout(completionTimeout);
      document.documentElement.style.overflow = "";
    };
  }, []);
  const pct = Math.round(((i + 1) / (last + 1)) * 100);
  return (
    <>
      {/* Background layer and progress bar fade out when done */}
      <AnimatePresence>
        {!done && (
          <motion.div
            key="pre-bg"
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6, ease }}
            className="fixed inset-0 z-[80] bg-black pointer-events-none"
          >
            <div className="absolute inset-x-4 bottom-[calc(2rem+env(safe-area-inset-bottom))] flex items-center justify-end gap-4 text-[clamp(0.625rem,2.5vw,0.75rem)] uppercase tracking-[0.2em] text-secondary-foreground/60 sm:inset-x-10 sm:tracking-[0.3em]">
              <span className="tabular-nums">{pct}%</span>
            </div>
            <motion.div
              className="absolute bottom-0 left-0 h-1 bg-primary"
              animate={{ width: `${pct}%` }}
              transition={{ duration: 0.22, ease: "easeOut" }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Words and Name: unmounts instantly on done so layoutId can transfer seamlessly to Hero without ghosting */}
      {!done && (
        <div
          className="fixed inset-0 z-[100] flex min-w-0 flex-col items-center justify-center overflow-hidden px-4 pb-[env(safe-area-inset-bottom)] pointer-events-none sm:px-6"
          role="status"
          aria-live="polite"
        >
          <div className="relative flex w-full min-w-0 items-center justify-center text-secondary-foreground">
            <AnimatePresence mode="popLayout">
              {i < last ? (
                <motion.span
                  key={i}
                  initial={{ opacity: 0, y: 18, scale: 1.14, filter: "blur(6px)" }}
                  animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
                  exit={{ opacity: 0, y: -18, scale: 0.9, filter: "blur(5px)" }}
                  transition={{ duration: wordTransition, ease: flipEase }}
                  className="inline-block whitespace-nowrap px-2 py-2 text-center font-display text-[clamp(2rem,11vw,8rem)] leading-none will-change-transform"
                >
                  {words[i]}
                </motion.span>
              ) : (
                <motion.span
                  key="name"
                  layoutId="hero-name"
                  initial={{ opacity: 0, scale: 1.16, filter: "blur(6px)" }}
                  animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                  transition={{ duration: 0.28, ease: flipEase, layout: { duration: 0.85, ease } }}
                  className="inline-block whitespace-nowrap font-display text-[clamp(2.25rem,9vw,6.5rem)] italic leading-[0.92] font-[500] text-primary"
                >
                  Nimsara Liyanage
                </motion.span>
              )}
            </AnimatePresence>
          </div>
        </div>
      )}
    </>
  );
}
