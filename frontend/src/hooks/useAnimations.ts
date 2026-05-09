import { useEffect, useRef, useCallback } from "react";
import anime from "animejs";

export function useAnimeEntry(
  options: anime.AnimeParams = {},
  deps: unknown[] = [],
) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ref.current) return;
    anime({
      targets: ref.current,
      opacity: [0, 1],
      translateY: [20, 0],
      duration: 600,
      easing: "easeOutCubic",
      ...options,
    });
  }, deps);

  return ref;
}

export function useStaggeredGrid(items: unknown[], delayMs = 80) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const children = containerRef.current.children;
    anime({
      targets: children,
      opacity: [0, 1],
      translateY: [30, 0],
      scale: [0.95, 1],
      delay: anime.stagger(delayMs),
      duration: 500,
      easing: "easeOutCubic",
    });
  }, [items.length]);

  return containerRef;
}

export function usePulseAnimation(active: boolean) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ref.current || !active) return;
    const tl = anime.timeline({ loop: true });
    tl.add({
      targets: ref.current,
      scale: [1, 1.3],
      opacity: [0.6, 0],
      duration: 1500,
      easing: "easeOutExpo",
    });
  }, [active]);

  return ref;
}

export function useHoverAnimation() {
  const ref = useRef<HTMLDivElement>(null);

  const onEnter = useCallback(() => {
    anime({
      targets: ref.current,
      scale: 1.03,
      boxShadow: "0 20px 60px rgba(59, 130, 246, 0.3)",
      duration: 300,
      easing: "easeOutCubic",
    });
  }, []);

  const onLeave = useCallback(() => {
    anime({
      targets: ref.current,
      scale: 1,
      boxShadow: "0 4px 20px rgba(0, 0, 0, 0.3)",
      duration: 300,
      easing: "easeOutCubic",
    });
  }, []);

  return { ref, onEnter, onLeave };
}
