import { useEffect, useMemo, useRef, useState } from "react";
import { qrMatrix } from "@/qr/encode";

/**
 * Pure black on pure white with a four-module border, whatever the theme.
 * Each module is a whole number of device pixels, so edges stay sharp.
 */
export function QrCode({ link, label, printWidth }: { link: string; label: string; printWidth?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const { size, path } = useMemo(() => qrMatrix(link), [link]);

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, []);

  const ratio = devicePixelRatio || 1;
  const side = (Math.max(1, Math.floor((width * ratio) / size)) * size) / ratio;
  return (
    <div ref={box} className="receipt-qr grid aspect-square w-full place-items-center bg-white" style={{ "--print-width": printWidth } as React.CSSProperties}>
      {width > 0 && (
        <svg viewBox={`0 0 ${size} ${size}`} width={side} height={side} shapeRendering="crispEdges" role="img" aria-label={label}>
          <rect width={size} height={size} fill="#ffffff" />
          <path d={path} fill="#000000" />
        </svg>
      )}
    </div>
  );
}
