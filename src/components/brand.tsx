import { cn } from "@/lib/utils";

/** A torn receipt holding five blocks, with the sixth outside: the piece somebody else keeps. */
export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 146 132" aria-hidden="true" className={className}>
      <path d="M20 6h78v114l-13-10-13 10-13-10-13 10-13-10-13 10z" fill="none" stroke="currentColor" strokeWidth="10" strokeLinejoin="round" />
      <path fill="currentColor" d="M36 24h20v20H36zM36 50h20v20H36zM36 76h20v20H36zM62 50h20v20H62zM62 76h20v20H62zM116 2h24v24h-24z" />
    </svg>
  );
}

export function ArrowIcon({ className, external }: { className?: string; external?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
      aria-hidden="true" className={cn("size-[18px]", external && "-rotate-45", className)}
    >
      <path d="M4 12h15M14 6l6 6-6 6" />
    </svg>
  );
}

/** Lines that break exactly as designed on the desktop canvas and wrap freely below it. */
export function Lines({ text }: { text: readonly string[] }) {
  return text.map((line) => (
    <span key={line} className="desk:block desk:whitespace-nowrap">
      {line}{" "}
    </span>
  ));
}
