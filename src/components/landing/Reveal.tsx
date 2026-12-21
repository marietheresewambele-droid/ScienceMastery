"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Fades and lifts its children into view the first time they scroll onto
 * the screen. People who prefer reduced motion see the content straight away
 * (handled in globals.css).
 */
export function Reveal({ children, className = "", delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (typeof IntersectionObserver === "undefined") { node.classList.add("is-shown"); return; }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { node.classList.add("is-shown"); observer.disconnect(); }
    }, { threshold: 0.15, rootMargin: "0px 0px -40px 0px" });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return <div ref={ref} className={`sm-reveal ${className}`} style={{ transitionDelay: `${delay}ms` }}>{children}</div>;
}
