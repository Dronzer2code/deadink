import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Marks itself once when it scrolls into view. The movement itself is in index.css. */
export function Reveal({ children, className, rise = true, wait = 0, style }: {
  children?: ReactNode; className?: string; rise?: boolean; wait?: number; style?: CSSProperties;
}) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = box.current!;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      element.dataset.seen = "";
      observer.disconnect();
    }, { threshold: 0.15 });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={box} className={cn(rise && "rise", className)} style={{ ...style, "--wait": `${wait}ms` } as CSSProperties}>
      {children}
    </div>
  );
}
