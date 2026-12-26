import { createContext, useContext, useEffect, useRef, useState } from "react";

const Progress = createContext(1);

// Share a single animation clock across all values in the visible group.
export function CountGroup({ children, className }) {
  const ref = useRef(null);
  const [progress, setProgress] = useState(1);
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (motion.matches) return;
    let frame;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      const start = performance.now();
      const tick = (now) => {
        const t = motion.matches
          ? 1
          : Math.min(1, Math.max(0, (now - start) / 700));
        setProgress(1 - (1 - t) ** 3);
        if (t < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    });
    observer.observe(ref.current);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);
  return (
    <div ref={ref} className={className}>
      <Progress.Provider value={progress}>{children}</Progress.Provider>
    </div>
  );
}

export function Count({ value, format, precision = 0 }) {
  const progress = useContext(Progress);
  if (value == null) return format(value);
  const shown =
    progress === 1 ? value : Number((value * progress).toFixed(precision));
  return (
    <>
      <span className="sr-only">{format(value)}</span>
      <span aria-hidden="true" data-count={value}>
        {format(shown)}
      </span>
    </>
  );
}
