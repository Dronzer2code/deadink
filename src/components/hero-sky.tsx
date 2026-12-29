import { useEffect, useRef, useState } from "react";
import { place } from "@/routes/landing/place";
import { CloudShader } from "./ui/cloud-shader";

const at = place(0, 0);

function hasWebGl(): boolean {
  const gl = document.createElement("canvas").getContext("webgl");
  gl?.getExtension("WEBGL_lose_context")?.loseContext();
  return gl !== null;
}

/**
 * The reference sky in CSS, with the Cloud Shader drifting faintly over it.
 * The shader mounts after first paint, only while the hero is in view, and never
 * under reduced motion or without WebGL.
 */
export function HeroSky() {
  const root = useRef<HTMLDivElement>(null);
  const [clouds, setClouds] = useState(false);

  useEffect(() => {
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    if (still.matches || !hasWebGl()) return;
    let inView = false;
    const update = () => setClouds(inView && !still.matches);
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      update();
    }, { rootMargin: "200px" });
    observer.observe(root.current!);
    still.addEventListener("change", update);
    return () => {
      observer.disconnect();
      still.removeEventListener("change", update);
    };
  }, []);

  return (
    <div ref={root} aria-hidden="true" className="sky absolute inset-0 overflow-hidden">
      <div className="canvas h-full">
        <div className="sky-glow glow-left abs hidden desk:block" style={{ ...at(-199, -70, 528, 810), rotate: "-15deg" }} />
        <div className="sky-glow glow-top abs hidden desk:block" style={{ ...at(525, -294, 510, 798), rotate: "41deg" }} />
        <div className="sky-glow glow-right abs hidden desk:block" style={at(1174, 527, 378, 354)} />
      </div>
      {clouds && <Clouds />}
    </div>
  );
}

function Clouds() {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // The component does not give its WebGL context back, so do it here.
    const canvas = box.current?.querySelector("canvas");
    return () => canvas?.getContext("webgl")?.getExtension("WEBGL_lose_context")?.loseContext();
  }, []);
  return (
    <div className="absolute inset-0 opacity-30 [mask-image:linear-gradient(180deg,#000_0,#000_45%,transparent_92%)]">
      <div
        ref={box} className="absolute -top-12 -left-12 origin-top-left scale-[4] blur-[8px]"
        style={{ width: "calc((100% + 96px) / 4)", height: "calc((100% + 96px) / 4)" }}
      >
        <CloudShader className="h-full min-h-0" speed={1} count={3} skyTopColor="#0039a4" skyBottomColor="#8ca9e2" cloudColor="#edf0f9" />
      </div>
    </div>
  );
}
